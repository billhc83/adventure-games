// Game loop, scene stack, pointer input and the zoom transitions between scenes.
import { W, H } from './proj.js';
import { clamp, easeIn, easeOut, makeCanvas } from './util.js';
import { Voice } from './voice.js';
import { Sound } from './sound.js';
import { touch, turned } from './screen.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stack = [];
    this.trans = null;
    this.snap = makeCanvas(W, H);
    // Everything that has happened, as plain data, so it can be saved. Each module owns one section.
    this.state = { flags: {}, modules: {} };
    this.mod = {};             // the modules this game uses, by id
    this.lines = {};           // every spoken line, by id
    this.voice = new Voice();
    this.sound = new Sound();
    this.loading = false;      // waiting for the next room's pictures: nothing moves or can be clicked
    this.held = null;          // { type: module id, id } currently selected from the bar
    this.time = 0;             // seconds of play
    this.slop = touch ? 16 : 0; // how far outside a small button a finger still counts
    this.mouse = { x: -1, y: -1 };
    this._bindInput();
  }
  get flags() { return this.state.flags; }           // story state shared by rooms and close-ups

  // Forget everything that has happened: each module starts again with empty data.
  reset() {
    this.state = { flags: {}, modules: {} };
    for (const m of Object.values(this.mod)) if (m.state) this.state.modules[m.id] = m.state();
    this.held = null;
  }
  // Replace every scene at once, fading from what was on screen.
  show(scenes, { fade = true } = {}) {
    if (fade) this._snapshot();
    this.voice.stop();
    this.sound.loop('steps');
    this.stack = scenes;
    for (const s of scenes) s.game = this;
    const top = this.top;
    if (top.onShow) top.onShow();
    this.trans = fade ? { type: 'fade', t: 0, dur: 0.6, focus: { x: W / 2, y: H / 2 } } : null;
  }
  // Cross-fade from what is on screen to whatever the next frame draws.
  fade(dur = .5) {
    this._snapshot();
    this.trans = { type: 'fade', t: 0, dur, focus: { x: W / 2, y: H / 2 } };
  }
  mute(on) { this.voice.muted = on; this.sound.mute(on); }
  use(module) {
    for (const r of module.requires || []) if (!this.mod[r]) throw new Error(`module "${module.id}" needs "${r}" listed before it`);
    module.game = this;
    this.mod[module.id] = module;
    if (module.state) this.state.modules[module.id] = module.state();
  }
  line(id, vars = {}) {
    const text = this.lines[id];
    if (text === undefined) throw new Error(`no line "${id}"`);
    // a line in more than one voice is a list of [speaker, text]
    const whole = Array.isArray(text) ? text.map(([, t]) => t).join(' ') : text;
    return whole.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
  }
  get top() { return this.stack[this.stack.length - 1]; }

  _pos(e) {
    const r = this.canvas.getBoundingClientRect();
    if (turned()) return { x: (e.clientY - r.top) * W / r.height, y: (r.right - e.clientX) * H / r.width };
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  _bindInput() {
    const c = this.canvas;
    c.addEventListener('pointermove', e => { const p = this._pos(e); this.mouse = p; if (!this.busy) this.top?.onPointerMove?.(p.x, p.y); });
    c.addEventListener('pointerdown', e => { const p = this._pos(e); this.mouse = p; if (!this.busy) { if (e.button === 2) this.top?.onRightClick?.(); else this.top?.onPointerDown?.(p.x, p.y); } });
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('pointerup', e => { const p = this._pos(e); if (!this.busy) this.top?.onPointerUp?.(p.x, p.y); });
    addEventListener('keydown', e => { if (!this.busy) this.top?.onKey?.(e.key); });
  }

  get busy() { return !!this.trans || this.loading; }

  _snapshot() { const s = this.snap.getContext('2d'); s.clearRect(0, 0, W, H); s.drawImage(this.canvas, 0, 0); }

  // Zoom into `focus` (screen point) and show a new scene.
  push(scene, focus = { x: W / 2, y: H / 2 }) {
    if (focus.world) focus = this.top?.toView?.(focus) ?? focus;     // a thing in a scrolled room: where it is on screen
    this._snapshot();
    this.voice.stop();
    scene.game = this;
    scene.focus = focus;
    this.stack.push(scene);
    scene.onEnter?.();
    this.trans = { type: 'in', t: 0, dur: 0.6, focus };
  }
  // Close the top scene, zooming back out to where it came from.
  pop(result, { fade = false } = {}) {
    const closing = this.top;
    this._snapshot();
    this.voice.stop();
    this.stack.pop();
    this.trans = { type: fade ? 'fade' : 'out', t: 0, dur: 0.45, focus: closing.focus || { x: W / 2, y: H / 2 } };
    this.top?.onResume?.(result);
  }

  start() {
    let last = performance.now();
    const frame = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      this.time += dt;
      if (!this.loading) {                 // the last picture stays up, darkening, until the next room's art is in
        this.top?.update?.(dt);
        this.afterUpdate?.(dt);
        this.draw(dt);
      } else {
        this.ctx.fillStyle = 'rgba(7,6,13,.12)'; this.ctx.fillRect(0, 0, W, H);
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  draw(dt) {
    const ctx = this.ctx, tr = this.trans;
    ctx.globalAlpha = 1;
    this.top?.draw(ctx);
    if (!tr) return;
    tr.t += dt;
    const p = clamp(tr.t / tr.dur, 0, 1), f = tr.focus;
    ctx.save();
    ctx.translate(f.x, f.y);
    if (tr.type === 'in') {
      // old view rushes toward the camera and dissolves into the close-up
      const s = 1 + easeIn(p) * 5;
      ctx.scale(s, s);
      ctx.globalAlpha = 1 - clamp((p - 0.3) / 0.7, 0, 1);
    } else if (tr.type === 'fade') {
      ctx.globalAlpha = 1 - p;
    } else {
      // close-up shrinks back to the object it came from
      const s = 1 - easeOut(p) * 0.85;
      ctx.scale(s, s);
      ctx.globalAlpha = 1 - clamp((p - 0.2) / 0.8, 0, 1);
    }
    ctx.translate(-f.x, -f.y);
    ctx.drawImage(this.snap, 0, 0);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (p >= 1) this.trans = null;
  }
}
