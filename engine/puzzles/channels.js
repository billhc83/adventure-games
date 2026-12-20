// Puzzle: turn the channel stones until the water runs from the source to the basin. There may be several floors,
// one after another. There is no wrong move: a stone can always be turned again. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { stamp } from '../core/props.js';
import { roundRect, rng } from '../core/util.js';

// The sides a stone's channel opens to, as bits.
const N = 1, E = 2, S = 4, WEST = 8;
const STEP = { [N]: [0, -1, S], [E]: [1, 0, WEST], [S]: [0, 1, N], [WEST]: [-1, 0, E] };
export const turned = (mask, n) => { for (let i = 0; i < n % 4; i++) mask = ((mask << 1) | (mask >> 3)) & 15; return mask; };   // quarter turns, clockwise
const LETTERS = { n: N, e: E, s: S, w: WEST };
const floor = rows => rows.map(r => r.split(' ').map(t => [...t].reduce((m, c) => m | LETTERS[c], 0)));

// floors: each as it looks solved (stones off the path are only there to mislead), written one string per row,
// each stone named by the sides it opens to (n e s w). `from` is the row the source comes in on, from the left,
// and `to` the row the outlet lies on, to the right.
export const channelFloor = (from, to, rows) => ({ from, to, stones: floor(rows) });
const SIZE = 132;

export class ChannelScene extends CloseUp {
  // floors  [channelFloor(...), ...]
  // lines   line ids: hint, more (a floor is filled), done (all are), lesson (optional, read on opening)
  // keeper  a sprite to stand watching in the corner
  constructor({ floors, lines, keeper = null, onSolve, result = { solved: true }, sounds = {} }) {
    super();
    Object.assign(this, { floors, words: lines, keeper, onSolve, result });
    this.sounds = { turn: 'lock-turn', filled: 'pour', solved: 'learn', ...sounds };
    this.floor = 0; this.done = false; this.sparks = [];
    this.lay();
  }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    if (this.words.lesson) this.game.voice.play(this.words.lesson);
  }

  // Set out this floor with its stones jumbled.
  lay() {
    const f = this.floors[this.floor];
    this.cols = f.stones[0].length; this.rows = f.stones.length;
    this.x0 = (W - this.cols * SIZE) / 2; this.y0 = 170;
    this.turns = f.stones.map((row, y) => row.map((_, x) => (x * 3 + y * 2 + 1) % 4));
    this.shown = this.turns.map(row => [...row]);             // what is drawn: it catches up with a turn
    this.pause = 0; this.flow();
  }
  mask(x, y) { return turned(this.floors[this.floor].stones[y][x], this.turns[y][x]); }

  // Which stones the water reaches, and whether it gets to the basin.
  flow() {
    const f = this.floors[this.floor], wet = new Set(), queue = [];
    if (this.mask(0, f.from) & WEST) queue.push([0, f.from]);
    while (queue.length) {
      const [x, y] = queue.pop(), key = y * this.cols + x;
      if (wet.has(key)) continue;
      wet.add(key);
      for (const side of [N, E, S, WEST]) {
        if (!(this.mask(x, y) & side)) continue;
        const [dx, dy, back] = STEP[side], nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < this.cols && ny < this.rows && this.mask(nx, ny) & back) queue.push([nx, ny]);
      }
    }
    this.wet = wet;
    this.filled = wet.has(f.to * this.cols + this.cols - 1) && !!(this.mask(this.cols - 1, f.to) & E);
  }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    if (this.filled) return;
    const c = Math.floor((x - this.x0) / SIZE), r = Math.floor((y - this.y0) / SIZE);
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return;
    this.turns[r][c]++;
    this.game.sound.play(this.sounds.turn);
    this.flow();
    if (!this.filled) return;
    this.game.sound.play(this.sounds.filled);
    this.burst(this.x0 + this.cols * SIZE + 80, this.y0 + (this.floors[this.floor].to + .5) * SIZE, 50);
    this.pause = 1.8;
    if (this.floor < this.floors.length - 1) return;
    this.done = true; this.pause = 2.6;
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }

  burst(x, y, n) {
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, s = 50 + Math.random() * 170; this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .8 + Math.random() }); }
  }
  update(dt) {
    this.t += dt;
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) this.shown[y][x] += (this.turns[y][x] - this.shown[y][x]) * Math.min(1, dt * 16);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 90 * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (!this.filled || (this.pause -= dt) > 0) return;
    if (this.done) return this.game.pop(this.result);
    this.floor++; this.lay();
  }

  // Water, or a dry groove, along a path already begun on ctx.
  channel(ctx, wet) {
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    ctx.lineWidth = 42; ctx.strokeStyle = '#2b2c3c'; ctx.stroke();
    ctx.lineWidth = 30; ctx.strokeStyle = wet ? '#2f78d6' : '#151622'; ctx.stroke();
    if (!wet) return;
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(190,230,255,.8)';
    ctx.setLineDash([14, 26]); ctx.lineDashOffset = -this.t * 60; ctx.stroke(); ctx.setLineDash([]);
  }

  draw(ctx) {
    const f = this.floors[this.floor], { x0, y0, cols, rows } = this;
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(8,14,34,.78)'; roundRect(ctx, x0 - 130, y0 - 30, cols * SIZE + 260, rows * SIZE + 60, 22); ctx.fill();
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const cx = x0 + (x + .5) * SIZE, cy = y0 + (y + .5) * SIZE, r = rng(x * 7 + y * 13 + this.floor * 31 + 1);
      const hot = !this.filled && this.mx != null && Math.abs(this.mx - cx) < SIZE / 2 && Math.abs(this.my - cy) < SIZE / 2;
      ctx.fillStyle = `hsl(${228 + r() * 20},14%,${33 + r() * 8 + (hot ? 7 : 0)}%)`; roundRect(ctx, cx - 62, cy - 62, 124, 124, 16); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.10)'; roundRect(ctx, cx - 58, cy - 58, 116, 7, 3); ctx.fill();
      for (let i = 0; i < 24; i++) { ctx.fillStyle = `rgba(0,0,0,${.08 + r() * .14})`; ctx.fillRect(cx - 56 + r() * 112, cy - 56 + r() * 112, 3, 3); }
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(this.shown[y][x] * Math.PI / 2);
      const base = f.stones[y][x], ends = [[N, 0, -62], [E, 62, 0], [S, 0, 62], [WEST, -62, 0]].filter(e => base & e[0]);
      ctx.beginPath();
      ctx.moveTo(ends[0][1], ends[0][2]); ctx.quadraticCurveTo(0, 0, ends[1][1], ends[1][2]);
      this.channel(ctx, this.wet.has(y * cols + x));
      ctx.restore();
    }
    const inY = y0 + (f.from + .5) * SIZE, outY = y0 + (f.to + .5) * SIZE, right = x0 + cols * SIZE;
    ctx.beginPath(); ctx.moveTo(x0 - 96, inY); ctx.lineTo(x0 - 4, inY); this.channel(ctx, true);
    ctx.fillStyle = '#8f8ca6'; ctx.beginPath(); ctx.arc(x0 - 96, inY, 34, 0, 7); ctx.fill();         // the spring's spout
    ctx.fillStyle = '#2f78d6'; ctx.beginPath(); ctx.arc(x0 - 96, inY, 20, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(right + 4, outY); ctx.lineTo(right + 50, outY); this.channel(ctx, this.filled);
    ctx.fillStyle = '#8f8ca6'; ctx.beginPath(); ctx.arc(right + 82, outY, 46, 0, 7); ctx.fill();     // the basin
    ctx.fillStyle = this.filled ? '#3f8fe8' : '#1b1c2a'; ctx.beginPath(); ctx.arc(right + 82, outY, 33, 0, 7); ctx.fill();
    if (this.keeper) stamp(ctx, this.keeper, 190, 600, { scale: 1.5 });
    for (const s of this.sparks) { ctx.fillStyle = `rgba(190,230,255,${1 - s.t / s.life})`; ctx.fillRect(s.x, s.y, 4, 4); }
    ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.game.line(this.done ? this.words.done : this.filled ? this.words.more : this.words.hint), W / 2, 690);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
