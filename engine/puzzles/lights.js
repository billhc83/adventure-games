// Puzzle: a ring of lights. Touching one lights it or puts it out, and its two neighbours with it. Light them all.
// There may be several rings, one after another. Every touch can be undone by touching the same light again, and
// every ring can be solved, because it starts out spoiled by the very touches that mend it. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { stamp } from '../core/props.js';

const CX = W / 2, CY = 378, RING = 232, REACH = 64;
// Where light `i` of a ring of `n` is on screen.
export const lightSpot = (i, n) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return { x: CX + Math.cos(a) * RING * 1.25, y: CY + Math.sin(a) * RING }; };
const toggle = (lit, i) => { for (const d of [-1, 0, 1]) { const j = (i + d + lit.length) % lit.length; lit[j] = !lit[j]; } };

// One candle. `hot` is under the pointer, `t` is seconds since the puzzle opened.
function candle(ctx, { x, y, on, hot, t, i }) {
  if (on) {
    const g = ctx.createRadialGradient(x, y - 34, 4, x, y - 34, 92);
    g.addColorStop(0, 'rgba(255,200,90,.55)'); g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 92, y - 126, 184, 184);
  }
  ctx.fillStyle = '#b9892f'; ctx.beginPath(); ctx.ellipse(x, y + 34, 40, 14, 0, 0, 7); ctx.fill();   // the saucer
  ctx.fillStyle = hot ? '#fff3d6' : '#e8d6a8'; ctx.fillRect(x - 15, y - 16, 30, 50);
  ctx.beginPath(); ctx.ellipse(x, y - 16, 15, 6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x, y - 28); ctx.stroke();
  if (!on) return;
  const flick = Math.sin(t * 9 + i * 2) * 2.5;
  for (const [w, h, col] of [[12, 30, '#ff8a2a'], [6, 17, '#fff0a8']]) {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(x + flick, y - 26 - h * 1.35);
    ctx.quadraticCurveTo(x + w * 1.4, y - 30, x, y - 26);
    ctx.quadraticCurveTo(x - w * 1.4, y - 30, x + flick, y - 26 - h * 1.35);
    ctx.fill();
  }
}

export class LightsScene extends CloseUp {
  // rings   [{ count, touch: [indexes that solve it] }]
  // lines   line ids: hint, more (a ring is done, another follows), done (all are), lesson (optional, read on opening)
  // onSolve(game) runs when the last ring is lit; `result` is then handed to the scene underneath.
  // centre  a sprite to stand in the middle. light(ctx, state) draws one light, a candle unless given.
  constructor({ rings, lines, onSolve, result = { solved: true }, centre = null, light = candle,
    sounds = {}, colors = {} }) {
    super();
    Object.assign(this, { rings, words: lines, onSolve, result, centre, light });
    this.sounds = { touch: 'select', ring: 'select', solved: 'learn', ...sounds };
    this.colors = { cloth: 'rgba(26,8,10,.72)', thread: 'rgba(214,176,90,.45)', spark: '255,190,110', ...colors };
    this.ring = 0; this.done = false; this.sparks = [];
    this.lay();
  }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    if (this.words.lesson) this.game.voice.play(this.words.lesson);
  }

  // Set out this ring: all alight, then spoiled by the very touches that will mend it.
  lay() {
    const { count, touch } = this.rings[this.ring];
    this.lit = Array(count).fill(true);
    for (const i of touch) toggle(this.lit, i);
    this.pause = 0;
  }
  get allLit() { return this.lit.every(Boolean); }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    if (this.allLit) return;
    const i = this.lit.findIndex((_, i) => { const c = lightSpot(i, this.lit.length); return Math.hypot(x - c.x, y - c.y) < REACH; });
    if (i < 0) return;
    toggle(this.lit, i);
    this.game.sound.play(this.sounds.touch);
    if (!this.allLit) return;
    this.game.sound.play(this.sounds.ring);
    this.burst(CX, CY, 60);
    this.pause = 1.6;
    if (this.ring < this.rings.length - 1) return;
    this.done = true; this.pause = 2.6;
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
    this.burst(CX, CY, 90);
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }

  burst(x, y, n) {
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, s = 50 + Math.random() * 190; this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .8 + Math.random() }); }
  }
  update(dt) {
    this.t += dt;
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .97; s.vy *= .97; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (!this.allLit || (this.pause -= dt) > 0) return;
    if (this.done) return this.game.pop(this.result);
    this.ring++; this.lay();
  }

  draw(ctx) {
    const n = this.lit.length;
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = this.colors.cloth; ctx.beginPath(); ctx.ellipse(CX, CY, RING * 1.25 + 92, RING + 66, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = this.colors.thread; ctx.lineWidth = 3;          // the thread from each light to the next
    ctx.beginPath(); ctx.ellipse(CX, CY, RING * 1.25, RING, 0, 0, 7); ctx.stroke();
    if (this.centre) stamp(ctx, this.centre, CX, CY + 6, { scale: 1.9, shadow: .4 });
    this.lit.forEach((on, i) => {
      const { x, y } = lightSpot(i, n);
      const hot = !this.done && this.mx != null && Math.hypot(this.mx - x, this.my - y) < REACH;
      this.light(ctx, { x, y, on, hot, i, t: this.t });
    });
    for (const s of this.sparks) { ctx.fillStyle = `rgba(${this.colors.spark},${1 - s.t / s.life})`; ctx.fillRect(s.x, s.y, 4, 4); }
    ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0';
    const { hint, more, done } = this.words;
    ctx.fillText(this.game.line(this.done ? done : this.allLit ? more : hint), W / 2, 692);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
