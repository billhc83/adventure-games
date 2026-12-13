// A walkable room: Diablo-style click-to-move, walk-up-then-interact.
import { W, H, PPU, SIN, COS, toScreen, toGround, frameRoom } from './proj.js';
import { Grid } from './path.js';
import { makeCanvas, roundRect, wrapText, rng } from './util.js';
import { drawWallDecor } from './walldecor.js';
import { drawHud, hudPick } from './hud.js';
import { bakeFloor, bakeBackWall, bakeFlaredBackWall, bakeSideWalls } from './textures.js';

const PLAYER_R = 0.25, SPEED = 3.2;
const MENU = { x: W - 130, y: 20, w: 108, h: 42 };

// Which of the 8 rendered directions (0 = facing the camera, then counter-clockwise on the floor) matches a heading.
const dirOf = (vx, vy) => (((Math.round((Math.atan2(vy, vx) * 180 / Math.PI + 90) / 45)) % 8) + 8) % 8;

// Build a room from its size and a function that places its props.
export function makeRoom(def, build) {
  frameRoom(def.w);                                  // before any prop works out its screen position
  return new RoomScene(def, build(def));
}

export class RoomScene {
  constructor(def, props) {
    this.def = def; this.props = props;
    this.t = 0;
    this.player = { x: def.spawn.x, y: def.spawn.y, path: [], pending: null, face: 1, walk: 0, dir: 0 };
    this.say = null; this.ripple = null; this.fx = [];
    this.motes = Array.from({ length: 26 }, (_, i) => { const r = rng(i + 1); return { x: r() * def.w, y: r() * def.d, z: .3 + r() * 1.8, s: .2 + r() * .4, p: r() * 7 }; });
  }

  onEnter() {
    const d = this.def;
    this.backdrop = makeCanvas(W, H);                   // sky and whatever is far off, for a room without a full back wall
    d.backdrop?.(this.backdrop.getContext('2d'));
    this.floor = bakeFloor(d.w, d.d, d.floorLook);
    this.wall = bakeFlaredBackWall(bakeBackWall(d.w, d.wallH, d.wallLook), d.w, d.d, d.wallH);
    this.sides = bakeSideWalls(d.w, d.d, d.wallH, d.wallLook);
    this.decor = makeCanvas(W, H);                      // door, window and other things hung on the back wall
    for (const w of d.decor || []) drawWallDecor(this.decor.getContext('2d'), w, d.w, d.d, d.wallH);
    this.grid = new Grid(d.w, d.d, 0.2);
    this.grid.blockOutside(0.3);
    for (const p of this.props) if (p.solid) this.grid.blockRect(p.x - p.w / 2 - PLAYER_R, p.y - p.d / 2 - PLAYER_R, p.x + p.w / 2 + PLAYER_R, p.y + p.d / 2 + PLAYER_R);
    this.light = makeCanvas(W, H);
  }

  // Coming through a door: stand where `def.entries` says for that room, and bring any pet along.
  enterFrom(from) {
    Object.assign(this.player, this.def.entries?.[from]);
    for (const p of this.props) p.follow?.(this);
  }

  onResume(result) { this.pendingResult = result; this.resumed = true; }

  inMenuButton(x, y) { const b = MENU; return !!this.openMenu && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }

  speak(id, vars) { this.next = []; this.say = { text: this.game.line(id, vars), shown: 0 }; this.game.voice.play(id); }
  speakAll(id, ...rest) { this.speak(id); this.next = rest; }      // one line after another, a click between each; a function may end the list

  // ---- input
  pick(x, y) {
    const hits = this.props.filter(p => p.interactive && p.hit(x, y));
    hits.sort((a, b) => a.sortY - b.sortY);       // nearest to the camera wins
    return hits[0] || null;
  }
  onPointerMove(x, y) { this.mx = x; this.my = y; }      // only the held thing follows the pointer
  onPointerDown(x, y) {
    if (this.inMenuButton(x, y)) return this.openMenu({ x: MENU.x + MENU.w / 2, y: MENU.y + MENU.h / 2 });
    if (this.say) {
      if (this.say.shown < this.say.text.length) this.say.shown = this.say.text.length;
      else { this.say = null; this.game.voice.stop(); if (typeof this.next[0] === 'function') this.next.shift()(this); else if (this.next.length) this.speakAll(...this.next); }
      return;
    }
    const slot = hudPick(this.game, x, y);                        // undefined = not on the bar
    if (slot !== undefined) {
      if (slot?.open) { this.game.held = null; slot.open(slot.center); return; }
      const h = this.game.held, next = slot?.hold;
      this.game.held = next && !(h && h.type === next.type && h.id === next.id) ? next : null;   // click again to put it away
      if (this.game.held) this.game.sound.play('select');
      return;
    }
    const p = this.pick(x, y);
    if (p) { this.walkTo(p.use.x, p.use.y, p); return; }
    const g = toGround(x, y);
    if (g.x < 0 || g.x > this.def.w || g.y < 0 || g.y > this.def.d) return;
    this.walkTo(g.x, g.y, null);
    this.ripple = { x: g.x, y: g.y, t: 0 };
  }
  onRightClick() { this.game.held = null; }
  onKey(k) {                                  // Escape puts a held thing away, or else opens the menu
    if (k !== 'Escape') return;
    if (this.game.held) this.game.held = null; else this.openMenu?.();
  }
  walkTo(x, y, target) {
    const pl = this.player;
    pl.pending = target;
    pl.path = this.grid.findPath(pl, { x, y });
    if (!pl.path.length && target) this.arrive();
  }

  arrive() {
    const pl = this.player, p = pl.pending;
    pl.pending = null;
    if (!p) return;
    pl.face = Math.sign(p.x - pl.x) || pl.face;
    pl.dir = dirOf(p.x - pl.x, (p.y ?? this.def.d) - pl.y);   // wall spots have no y: face the back wall
    const h = this.game.held;
    if (h) {
      this.game.held = null;
      const done = p.onItem?.(this, h, p);
      if (!done) { this.game.sound.play(`${h.type}-miss`); this.speak(...this.game.mod[h.type].miss(h.id, p.name.toLowerCase())); }
      return;
    }
    p.onUse?.(this, p);
  }

  update(dt) {
    this.t += dt;
    if (this.resumed) { this.resumed = false; this.def.onResume?.(this, this.pendingResult); }
    const pl = this.player;
    pl.moving = false;
    if (!this.say && pl.path.length) {
      const n = pl.path[0], dx = n.x - pl.x, dy = n.y - pl.y, dist = Math.hypot(dx, dy), step = SPEED * dt;
      if (dist <= step) { pl.x = n.x; pl.y = n.y; pl.path.shift(); if (!pl.path.length) this.arrive(); }
      else { pl.x += dx / dist * step; pl.y += dy / dist * step; if (Math.abs(dx) > .01) pl.face = Math.sign(dx); pl.dir = dirOf(dx, dy); }
      pl.moving = true; pl.walk += dt * 9;
    }
    this.game.sound.loop('steps', pl.moving && pl.path.length ? 'step' : null);
    this.game.sound.loop('ambient', this.def.ambient ?? null);
    if (this.say && this.say.shown < this.say.text.length) this.say.shown = Math.min(this.say.text.length, this.say.shown + dt * 55);
    if (this.ripple) { this.ripple.t += dt; if (this.ripple.t > .6) this.ripple = null; }
    for (const f of this.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 60 * dt; }
    this.fx = this.fx.filter(f => f.t < f.life);
    for (const p of this.props) p.update?.(dt, this);
  }

  burst(x, y, n = 36, col = '255,225,120') {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 160; this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, t: 0, life: .8 + Math.random() * .8, col }); }
  }

  // ---- drawing
  draw(ctx) {
    const d = this.def;
    ctx.fillStyle = '#0b0914'; ctx.fillRect(0, 0, W, H);
    const wallTop = toScreen(0, d.d, d.wallH), flrTop = toScreen(0, d.d, 0), flrBot = toScreen(0, 0, 0);
    ctx.drawImage(this.backdrop, 0, 0);
    ctx.drawImage(this.wall, 0, 0);
    ctx.drawImage(this.sides, 0, 0);
    ctx.drawImage(this.floor, flrTop.x, flrTop.y);
    ctx.drawImage(this.decor, 0, 0);
    for (const g of d.glows || []) {                    // warm halo around flames (sconces, candles)
      const a = toScreen(g.x, g.y, g.z), r = g.r * (1 + Math.sin(this.t * 9 + g.x) * .04 + Math.sin(this.t * 23 + g.x) * .03);
      const gr = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, r);
      gr.addColorStop(0, 'rgba(255,190,90,.55)'); gr.addColorStop(.35, 'rgba(255,150,60,.18)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(a.x - r, a.y - r, r * 2, r * 2); ctx.restore();
    }
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(flrTop.x, flrBot.y, d.w * PPU, 6);        // front edge of the floor slab
    ctx.fillStyle = '#1a1020'; ctx.fillRect(flrTop.x, flrBot.y + 6, d.w * PPU, 8);

    // rug and other flat things first, then everything standing up, far to near
    for (const p of this.props) if (p.flat) p.draw(ctx, this);
    const stand = this.props.filter(p => !p.flat).map(p => ({ y: p.sortY, draw: () => p.draw(ctx, this) }));
    stand.push({ y: this.player.y - 0.05, draw: () => this.drawPlayer(ctx) });
    stand.sort((a, b) => b.y - a.y).forEach(s => s.draw());

    if (this.ripple) {
      const r = this.ripple, a = toScreen(r.x, r.y), k = r.t / .6;
      ctx.strokeStyle = `rgba(255,230,150,${1 - k})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(a.x, a.y, 8 + k * 22, (8 + k * 22) * SIN, 0, 0, 7); ctx.stroke();
    }
    for (const f of this.fx) { ctx.fillStyle = `rgba(${f.col},${1 - f.t / f.life})`; ctx.fillRect(f.x, f.y, 3, 3); }

    this.drawLighting(ctx);
    this.drawUI(ctx);
  }

  drawPlayer(ctx) {
    const pl = this.player, s = toScreen(pl.x, pl.y), sh = this.def.player;
    if (sh) {                                   // animated Blender render: row = direction, column = frame
      const m = sh.meta, k = PPU / m.ppu, dx = s.x - m.anchorX * k, dy = s.y - m.anchorY * k, row = pl.dir * m.size;
      const cell = (clip, f) => ctx.drawImage(sh.imgs[clip], f * m.size, row, m.size, m.size, dx, dy, m.size * k, m.size * k);
      if (pl.moving) {
        const c = m.clips.walk;
        cell('walk', Math.floor(pl.walk / 9 * c.fps) % c.frames);
      } else {                                  // idle: one crisp frame, with a faint breath applied in code
        ctx.save();
        ctx.translate(s.x, s.y); ctx.scale(1, 1 + 0.008 * Math.sin(this.t * 2)); ctx.translate(-s.x, -s.y);
        cell('idle', 0);
        ctx.restore();
      }
      return;
    }
    ctx.fillStyle = '#8a8f9c';                  // placeholder figure for a game without a character sheet yet
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 30, 14, 30, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x, s.y - 70, 12, 0, 7); ctx.fill();
  }

  drawLighting(ctx) {
    const d = this.def, L = this.light.getContext('2d');
    L.globalCompositeOperation = 'source-over';
    L.clearRect(0, 0, W, H);
    L.fillStyle = 'rgba(8,6,28,.4)'; L.fillRect(0, 0, W, H);
    L.globalCompositeOperation = 'destination-out';
    const pool = (x, y, rx, ry, a) => {
      L.save(); L.translate(x, y); L.scale(1, ry / rx);
      const g = L.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      L.fillStyle = g; L.beginPath(); L.arc(0, 0, rx, 0, 7); L.fill(); L.restore();
    };
    if (d.window) { const a = toScreen(d.window.x, d.d - 1.2, 0); pool(a.x, a.y, 330, 190, .5); }         // moonlight on the floor
    const flick = 1 + Math.sin(this.t * 9) * .03 + Math.sin(this.t * 23) * .02;
    for (const l of d.lights || []) { const a = toScreen(l.x, l.y, l.z || 0); pool(a.x, a.y, l.r * flick, l.r * flick * .8, .75); }
    const pp = toScreen(this.player.x, this.player.y, 0.8);
    pool(pp.x, pp.y, 150, 130, .35);
    ctx.drawImage(this.light, 0, 0);
    // moonlight tint + warm lamp tint
    ctx.globalCompositeOperation = 'lighter';
    for (const l of d.lights || []) { const a = toScreen(l.x, l.y, l.z || 0), g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, l.r * flick); g.addColorStop(0, 'rgba(255,170,70,.16)'); g.addColorStop(1, 'rgba(255,170,70,0)'); ctx.fillStyle = g; ctx.fillRect(a.x - l.r, a.y - l.r, l.r * 2, l.r * 2); }
    ctx.fillStyle = 'rgba(190,210,255,.9)';
    for (const m of this.motes) {           // drifting dust in the moonlight
      const x = (m.x + Math.sin(this.t * m.s + m.p) * .3), y = m.y, a = toScreen(x, y, m.z + Math.sin(this.t * m.s * 2 + m.p) * .1);
      ctx.globalAlpha = .12 + .1 * Math.sin(this.t + m.p); ctx.fillRect(a.x, a.y, 2, 2);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const v = ctx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * .95);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  drawUI(ctx) {
    drawHud(ctx, this.game, this.t, this.mx ?? -1, this.my ?? -1);
    if (this.openMenu) {
      ctx.fillStyle = 'rgba(20,12,36,.85)'; roundRect(ctx, MENU.x, MENU.y, MENU.w, MENU.h, 10); ctx.fill();
      ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.font = '20px Georgia, serif'; ctx.fillStyle = '#f3e3b0'; ctx.fillText('Menu', MENU.x + 30, MENU.y + 28);
    }
    if (this.say) {
      const bx = 140, bw = W - 280;
      ctx.font = '26px Georgia, serif';
      // wrap the whole line, not just what has been typed, so the box keeps one size and no word jumps down
      const lines = wrapText(ctx, this.say.text, bw - 80);
      const bh = Math.max(100, 32 + lines.length * 34), by = 696 - bh;   // the foot stays put; a long line grows upward
      ctx.fillStyle = 'rgba(14,9,28,.94)'; roundRect(ctx, bx, by, bw, bh, 14); ctx.fill();
      ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = '26px Georgia, serif'; ctx.fillStyle = '#f6ead0';
      let left = Math.floor(this.say.shown);
      lines.forEach((l, i) => { if (left > 0) ctx.fillText(l.slice(0, left), bx + 30, by + 42 + i * 34); left -= l.length + 1; });
      if (this.say.shown >= this.say.text.length && Math.sin(this.t * 6) > 0) { ctx.fillStyle = '#b79a4a'; ctx.fillText('▾', bx + bw - 36, by + bh - 18); }
    }
  }
}
