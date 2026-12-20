// Puzzle: turn mirrors on a grid until a beam of light leaves the grid where it must. Each mirror has two settings, `/` (set 0)
// and `\` (set 1); touching one turns it to the other. There is no wrong move. See docs/toolbox.md.
// `traceBeam` is pure (no drawing, no game), so a tool or a check can try any arrangement: tools/check-beam.mjs does.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { roundRect } from '../core/util.js';

const VEC = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const SLASH = { E: 'N', N: 'E', W: 'S', S: 'W' }, BACK = { E: 'S', S: 'E', W: 'N', N: 'W' };
// The way a beam heading `dir` goes on after a mirror at `set` (0 is `/`, 1 is `\`).
export const bend = (dir, set) => (set ? BACK : SLASH)[dir];

// Follow the beam. It enters source.{x,y} travelling source.dir; mirrors are [{ id, x, y, set, have? }] (one with have === false
// is a bare socket and counts as empty); blocks are [{ x, y }] that stop it. Returns
//   cells  [{ x, y, dir, out }] every cell it crosses, with the way it came in and the way it went on
//   exit   { x, y, dir } the last cell and the way it leaves the grid, or null if it stops at a block or goes round in a loop
//   hits   ids of the mirrors it touches, in order
export function traceBeam({ w, h, source, mirrors = [], blocks = [] }) {
  const mirrorAt = new Map(mirrors.filter(m => m.have !== false).map(m => [`${m.x},${m.y}`, m]));
  const solid = new Set(blocks.map(b => `${b.x},${b.y}`)), seen = new Set(), cells = [], hits = [];
  let { x, y, dir } = source;
  const result = exit => ({ cells, exit, hits });
  while (x >= 0 && y >= 0 && x < w && y < h) {
    if (solid.has(`${x},${y}`)) return result(null);
    const key = `${x},${y},${dir}`;
    if (seen.has(key)) return result(null);
    seen.add(key);
    const m = mirrorAt.get(`${x},${y}`), came = dir;
    if (m) { dir = bend(dir, m.set); hits.push(m.id); }
    cells.push({ x, y, dir: came, out: dir });
    const [dx, dy] = VEC[dir], nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) return result({ x, y, dir });
    x = nx; y = ny;
  }
  return result(null);
}
export const reaches = (exit, target) => !!exit && exit.x === target.x && exit.y === target.y && exit.dir === target.dir;

export class BeamScene extends CloseUp {
  // w, h        the grid
  // source      { x, y, dir }: the cell the beam enters and the way it travels (N E S W)
  // on(game)    whether it is shining at all (default: always); off draws no beam
  // mirrors     [{ id, x, y, set: 0 or 1, have?(game) }]  have false: no mirror there yet, only a socket
  // blocks      [{ x, y }] cells that stop the beam;  edges  [{ x, y }] cells that are only floor (drawn dark, the beam crosses them)
  // target      { x, y, dir }: the cell and the way the beam must leave the grid
  // onChange(game, settings)  after each turn, settings being { [mirror id]: 0 or 1 }, for the game to keep
  // paint       optional art: { cell(ctx, x, y, size, kind), mirror(ctx, x, y, size, set, m) } drawn instead of the plain ones
  // lines       line ids: hint, done, lesson (optional, read on opening)
  constructor({ w, h, source, on = () => true, mirrors, blocks = [], edges = [], target, onChange, paint = {}, lines, onSolve, result = { solved: true }, sounds = {} }) {
    super();
    Object.assign(this, { w, h, source, on, mirrors, blocks, edges, target, onChange, paint, words: lines, onSolve, result });
    this.sounds = { turn: 'lock-turn', solved: 'learn', ...sounds };
    this.size = Math.min(110, Math.floor(540 / h), Math.floor(1000 / w));
    this.x0 = Math.round((W - w * this.size) / 2); this.y0 = 96 + Math.round((540 - h * this.size) / 2);
    this.set = Object.fromEntries(mirrors.map(m => [m.id, m.set ? 1 : 0]));
    this.shown = Object.fromEntries(mirrors.map(m => [m.id, this.set[m.id]]));     // what is drawn: it catches up with a turn
    this.done = false; this.pause = 0; this.sparks = [];
  }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    if (this.words.lesson) this.game.voice.play(this.words.lesson);
  }

  spot(x, y) { return { x: this.x0 + (x + .5) * this.size, y: this.y0 + (y + .5) * this.size }; }
  has(m) { return m.have ? !!m.have(this.game) : true; }
  // The mirrors as they stand now, for the tracer.
  now() { return this.mirrors.map(m => ({ id: m.id, x: m.x, y: m.y, set: this.set[m.id], have: this.has(m) })); }
  // The beam as it runs now, or null while it is not shining.
  beam() {
    if (!this.on(this.game)) return null;
    return traceBeam({ w: this.w, h: this.h, source: this.source, mirrors: this.now(), blocks: this.blocks });
  }
  get lit() { return reaches(this.beam()?.exit, this.target); }

  mirrorAt(px, py) {
    const s = this.size;
    return this.mirrors.find(m => { const c = this.spot(m.x, m.y); return this.has(m) && Math.abs(px - c.x) < s / 2 && Math.abs(py - c.y) < s / 2; });
  }
  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    const m = this.mirrorAt(x, y);
    if (!m) return;
    this.set[m.id] ^= 1;
    this.game.sound.play(this.sounds.turn);
    this.onChange?.(this.game, { ...this.set });
    if (!this.lit) return;
    this.done = true; this.pause = 2.4;
    const c = this.exitPoint(); for (let k = 0; k < 50; k++) this.spark(c.x, c.y);
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }
  spark(x, y) { const a = Math.random() * 6.28, s = 50 + Math.random() * 170; this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .8 + Math.random() }); }
  exitPoint() { const c = this.spot(this.target.x, this.target.y), [dx, dy] = VEC[this.target.dir]; return { x: c.x + dx * this.size / 2, y: c.y + dy * this.size / 2 }; }

  update(dt) {
    this.t += dt;
    for (const id in this.shown) this.shown[id] += (this.set[id] - this.shown[id]) * Math.min(1, dt * 16);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 90 * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (this.done && (this.pause -= dt) <= 0) this.game.pop(this.result);
  }

  cellPaint(ctx, x, y, kind) {
    const s = this.size, c = this.spot(x, y);
    if (this.paint.cell) return this.paint.cell(ctx, c.x, c.y, s, kind);
    ctx.fillStyle = kind === 'edge' ? '#05060c' : kind === 'block' ? '#6c6a7c' : (x + y) % 2 ? '#2d2c40' : '#34324a';
    roundRect(ctx, c.x - s / 2 + 2, c.y - s / 2 + 2, s - 4, s - 4, 8); ctx.fill();
    if (kind !== 'block') return;
    ctx.fillStyle = '#8f8ca6'; ctx.beginPath(); ctx.arc(c.x, c.y, s * .3, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.arc(c.x - s * .08, c.y - s * .08, s * .17, 0, 7); ctx.fill();
  }
  mirrorPaint(ctx, m, glint) {
    const s = this.size, c = this.spot(m.x, m.y);
    if (!this.has(m)) {                                          // a bare socket
      ctx.strokeStyle = '#8f8ca6'; ctx.lineWidth = 3; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(c.x, c.y, s * .22, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      return;
    }
    const hot = !this.done && this.mx != null && Math.abs(this.mx - c.x) < s / 2 && Math.abs(this.my - c.y) < s / 2;
    if (this.paint.mirror) return this.paint.mirror(ctx, c.x, c.y, s, this.shown[m.id], m);
    ctx.fillStyle = hot ? '#b9b6d0' : '#8f8ca6'; ctx.beginPath(); ctx.arc(c.x, c.y, s * .3, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate((1 - 2 * this.shown[m.id]) * Math.PI / 4);   // set 0 leans like /, set 1 like \
    ctx.fillStyle = '#e8f4ff'; roundRect(ctx, -s * .06, -s * .4, s * .12, s * .8, 4); ctx.fill();
    ctx.restore();
    if (!glint) return;
    ctx.fillStyle = `rgba(255,244,200,${.7 + .3 * Math.sin(this.t * 9)})`;
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? s * .12 : s * .26; ctx.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
  }

  // The beam's line: in at the source's edge, through each cell's middle, out at the edge it leaves by (or the face it stops at).
  line(trace) {
    if (!trace.cells.length) return [];
    const s = this.size, first = trace.cells[0], last = trace.cells.at(-1), pts = [];
    const edge = (cell, dir, sign) => { const c = this.spot(cell.x, cell.y), [dx, dy] = VEC[dir]; return { x: c.x + sign * dx * s / 2, y: c.y + sign * dy * s / 2 }; };
    pts.push(edge(first, first.dir, -1));
    for (const c of trace.cells) pts.push(this.spot(c.x, c.y));
    pts.push(edge(last, last.out, 1));
    return pts;
  }

  draw(ctx) {
    const { x0, y0, size: s, w, h } = this;
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(8,14,34,.8)'; roundRect(ctx, x0 - 90, y0 - 26, w * s + 180, h * s + 52, 22); ctx.fill();
    const trace = this.beam(), hit = new Set(trace?.hits);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const kind = this.blocks.some(b => b.x === x && b.y === y) ? 'block' : this.edges.some(b => b.x === x && b.y === y) ? 'edge' : 'floor';
      this.cellPaint(ctx, x, y, kind);
    }
    // The target's mark, on the edge it leaves by.
    const t = this.exitPoint(), lit = this.done || (trace && reaches(trace.exit, this.target));
    ctx.fillStyle = lit ? '#fff2b0' : '#8f8ca6'; ctx.beginPath(); ctx.arc(t.x, t.y, 16, 0, 7); ctx.fill();
    // The source's mark, outside the edge the beam comes in by.
    const sc = this.spot(this.source.x, this.source.y), [sx, sy] = VEC[this.source.dir];
    const o = { x: sc.x - sx * (s / 2 + 26), y: sc.y - sy * (s / 2 + 26) };
    ctx.fillStyle = this.on(this.game) ? '#fff2b0' : '#5a586c'; ctx.beginPath(); ctx.arc(o.x, o.y, 18, 0, 7); ctx.fill();
    if (trace) {
      const pts = this.line(trace);
      if (pts.length) {
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(255,236,160,.28)'; ctx.stroke();
        ctx.lineWidth = 6; ctx.strokeStyle = '#fff6d0'; ctx.stroke();
        ctx.restore();
      }
    }
    for (const m of this.mirrors) this.mirrorPaint(ctx, m, hit.has(m.id));
    for (const p of this.sparks) { ctx.fillStyle = `rgba(255,240,180,${1 - p.t / p.life})`; ctx.fillRect(p.x, p.y, 4, 4); }
    ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.game.line(this.done ? this.words.done : this.words.hint), W / 2, 690);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
