// Puzzle: light sources that each light some cells of a row. Touch a source to light it, touch a lit one to snuff it. A cell
// shows its glyph while a lit source lights it. The cells lit, taken together, are judged: exactly the target = solved.
// A wrong set does nothing. See also lights.js and order.js, and docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { roundRect } from '../core/util.js';

const CELL_Y = 250, CELL_HALF = 54, SRC_Y = 520, REACH = 56, SPAN = 1080;
const step = n => Math.min(130, SPAN / Math.max(1, n));
// Where cell `i` of a row of `n` is, and where a source standing at cell position `x` is (it may sit between cells).
export const cellSpot = (i, n) => ({ x: W / 2 + (i - (n - 1) / 2) * step(n), y: CELL_Y });
export const sourceSpot = (x, n) => ({ x: W / 2 + (x - (n - 1) / 2) * step(n), y: SRC_Y });

// The cells a set of sources lights, in the order of `cells`.
export const litCells = (cells, sources, litIds) => {
  const on = new Set(sources.filter(s => litIds.includes(s.id)).flatMap(s => s.lights));
  return cells.filter(c => on.has(c));
};
// True when exactly the target is lit.
export const matches = (lit, target) => lit.length === target.length && target.every(c => lit.includes(c));

function bowl(ctx, { x, y, on, hot, t, i }) {
  if (on) {
    const g = ctx.createRadialGradient(x, y - 30, 4, x, y - 30, 90);
    g.addColorStop(0, 'rgba(255,190,80,.5)'); g.addColorStop(1, 'rgba(255,140,50,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 90, y - 120, 180, 180);
  }
  ctx.fillStyle = hot ? '#8a6a3a' : '#5a432a';
  ctx.beginPath(); ctx.moveTo(x - 40, y - 10); ctx.lineTo(x + 40, y - 10); ctx.lineTo(x + 24, y + 30); ctx.lineTo(x - 24, y + 30); ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 8, y + 30, 16, 28); ctx.fillRect(x - 28, y + 56, 56, 8);
  if (!on) return;
  const flick = Math.sin(t * 9 + i * 2) * 3;
  for (const [w, h, col] of [[16, 44, '#ff8a2a'], [8, 24, '#fff0a8']]) {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(x + flick, y - 12 - h);
    ctx.quadraticCurveTo(x + w * 1.4, y - 14, x, y - 10);
    ctx.quadraticCurveTo(x - w * 1.4, y - 14, x + flick, y - 12 - h);
    ctx.fill();
  }
}

export class BraziersScene extends CloseUp {
  // cells    ids of the wall cells, left to right
  // sources  [{ id, lights: [cell ids], x, lit? }]  x is a position along the row of cells (0 = the first cell); lit starts it alight
  // target   the cell ids that must be lit, and no others
  // lit      optional ids of the sources alight on opening (the game's saved arrangement; beats `lit` on the sources)
  // glyph(ctx, id, cx, cy, size) paints a cell's glyph (the id, as text, unless given); source(ctx, { x, y, on, hot, t, i, id }) a source
  // dark     true: a cell shows its glyph only while lit; false: always
  // peek     true: once a source has been lit, a hovered source outlines its cells
  // lines    line ids: hint, done, lesson (optional, read on opening)
  // onChange(game, litSources) after every touch; onSolve(game) once; `result` goes to the scene underneath.
  constructor({ cells, sources, target, lit = null, glyph = null, source = bowl, dark = true, peek = true, lines,
    onChange, onSolve, result = { solved: true }, sounds = {}, colors = {} }) {
    super();
    Object.assign(this, { cells, sources, target, source, dark, peek, words: lines, onChange, onSolve, result });
    this.glyph = glyph || ((ctx, id, cx, cy, size) => { ctx.font = `${Math.round(size / 2)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.fillText(id, cx, cy + size / 6); ctx.textAlign = 'left'; });
    this.sounds = { light: 'select', snuff: 'select', solved: 'learn', ...sounds };
    this.colors = { wall: 'rgba(24,12,10,.82)', glow: '255,190,100', glyph: '#f6ead0', ...colors };
    this.on = lit ? sources.filter(s => lit.includes(s.id)).map(s => s.id) : sources.filter(s => s.lit).map(s => s.id);
    this.seen = this.on.length > 0;                    // has any source been lit yet (so the player may peek)
    this.done = false; this.pause = 0; this.sparks = [];
  }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    if (this.words.lesson) this.game.voice.play(this.words.lesson);
  }
  get lit() { return litCells(this.cells, this.sources, this.on); }
  get right() { return matches(this.lit, this.target); }
  at(x, y) { return this.sources.find(s => { const p = sourceSpot(s.x, this.cells.length); return Math.hypot(x - p.x, y - p.y) < REACH; }); }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    const s = this.at(x, y);
    if (!s) return;
    const was = this.on.includes(s.id);
    this.on = was ? this.on.filter(id => id !== s.id) : [...this.on, s.id];
    this.seen = true;
    this.game.sound.play(was ? this.sounds.snuff : this.sounds.light);
    this.onChange?.(this.game, [...this.on]);
    if (!this.right) return;
    this.done = true; this.pause = 2.2;
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
    for (const c of this.target) { const p = cellSpot(this.cells.indexOf(c), this.cells.length); for (let k = 0; k < 24; k++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 150; this.sparks.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: .8 + Math.random() }); } }
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }

  update(dt) {
    this.t += dt;
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (this.done && (this.pause -= dt) <= 0) this.game.pop(this.result);
  }

  draw(ctx) {
    const n = this.cells.length, lit = this.lit, hov = !this.done && this.mx != null ? this.at(this.mx, this.my) : null;
    const peeked = this.peek && this.seen && hov ? hov.lights : [];
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = this.colors.wall; roundRect(ctx, W / 2 - SPAN / 2 - 20, CELL_Y - CELL_HALF - 40, SPAN + 40, CELL_HALF * 2 + 80, 20); ctx.fill();
    this.cells.forEach((id, i) => {
      const { x, y } = cellSpot(i, n), on = lit.includes(id);
      if (on) { const g = ctx.createRadialGradient(x, y, 6, x, y, 90); g.addColorStop(0, `rgba(${this.colors.glow},.55)`); g.addColorStop(1, `rgba(${this.colors.glow},0)`); ctx.fillStyle = g; ctx.fillRect(x - 90, y - 90, 180, 180); }
      ctx.fillStyle = on ? 'rgba(80,50,30,.9)' : 'rgba(40,28,24,.9)'; roundRect(ctx, x - CELL_HALF, y - CELL_HALF, CELL_HALF * 2, CELL_HALF * 2, 10); ctx.fill();
      ctx.strokeStyle = peeked.includes(id) ? '#ffe9a8' : on ? `rgba(${this.colors.glow},.9)` : 'rgba(150,120,90,.5)';
      ctx.lineWidth = peeked.includes(id) ? 4 : 2; ctx.setLineDash(peeked.includes(id) && !on ? [8, 6] : []); ctx.stroke(); ctx.setLineDash([]);
      if (on || !this.dark) { ctx.fillStyle = this.colors.glyph; this.glyph(ctx, id, x, y, CELL_HALF * 2 - 20); }
    });
    this.sources.forEach((s, i) => {
      const { x, y } = sourceSpot(s.x, n);
      this.source(ctx, { x, y, on: this.on.includes(s.id), hot: hov === s, t: this.t, i, id: s.id });
    });
    for (const s of this.sparks) { ctx.fillStyle = `rgba(${this.colors.glow},${1 - s.t / s.life})`; ctx.fillRect(s.x, s.y, 4, 4); }
    ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.game.line(this.done ? this.words.done : this.words.hint), W / 2, 670);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
