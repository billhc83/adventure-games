// Puzzle: tokens sit in seats; lift one, then touch another seat to swap the two (or to move into an empty seat).
// Judged after every swap. Knows nothing of what the tokens are. See also order.js and shelf.js.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';

const CX = W / 2, CY = 350, RING_R = 225, SIZE = 120;
// Where seat `i` of `n` is: a ring (clockwise from the top) or a row.
export const seatSpot = (i, n, layout = 'ring') => {
  if (layout === 'row') {
    const step = Math.min(190, 1100 / n);
    return { x: Math.round(CX - (n - 1) * step / 2 + i * step), y: CY };
  }
  const a = -Math.PI / 2 + i * 2 * Math.PI / n;
  return { x: Math.round(CX + Math.cos(a) * RING_R * 1.25), y: Math.round(CY + Math.sin(a) * RING_R) };
};
const sameArrangement = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

export class SwapScene extends CloseUp {
  // seats      how many seats
  // layout     'ring' (default, clockwise from the top) or 'row'
  // start      array of `seats` entries: a token id, or null for an empty seat
  // goal       the right array (judged exactly); isRight(arrangement) may replace it
  // token(ctx, id, cx, cy, size), seat(ctx, i, cx, cy, size)   the painters (defaults: a circle with the id, a faint ring)
  // marks(arrangement)  optional: for each seat null or a colour, to glow right seats
  // seatNames  optional line ids drawn under seats; onChange(game, arrangement) after every swap
  // lines      line ids: hint, done (both optional)
  constructor({ seats, layout = 'ring', tokens = [], start, goal = null, isRight = null, token = null, seat = null, marks = null,
                seatNames = null, onChange = null, lines = {}, onSolve, result = { solved: true }, sounds = {} }) {
    super();
    Object.assign(this, { seats, layout, tokens, goal, isRight, paintToken: token, paintSeat: seat, marks, seatNames, onChange, words: lines, onSolve, result });
    this.sounds = { lift: 'select', swap: 'select', drop: 'select', solved: 'learn', ...sounds };
    this.arr = Array.from({ length: seats }, (_, i) => start?.[i] ?? null);
    this.lifted = null; this.solved = false; this.wait = 0; this.sparks = [];
  }
  onEnter() { this.wood = bakeWoodPanel(W, H); }

  spot(i) { return seatSpot(i, this.seats, this.layout); }
  seatAt(x, y) {
    let best = -1, bd = (SIZE * .6) ** 2;
    for (let i = 0; i < this.seats; i++) { const s = this.spot(i), d = (s.x - x) ** 2 + (s.y - y) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  }
  right() { return this.isRight ? !!this.isRight(this.arr.slice()) : !!this.goal && sameArrangement(this.arr, this.goal); }

  onPointerDown(x, y) {
    if (this.solved) return;
    if (this.inBack(x, y)) return this.close();
    const i = this.seatAt(x, y);
    if (i < 0) return;
    if (this.lifted == null) {
      if (this.arr[i] == null) return;
      this.lifted = i; return this.game.sound.play(this.sounds.lift);
    }
    const j = this.lifted; this.lifted = null;
    if (i === j) return this.game.sound.play(this.sounds.drop);
    [this.arr[i], this.arr[j]] = [this.arr[j], this.arr[i]];
    this.game.sound.play(this.sounds.swap);
    this.onChange?.(this.game, this.arr.slice());
    if (!this.right()) return;
    this.solved = true; this.wait = 1.8;
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
    for (let k = 0; k < this.seats; k++) for (let n = 0; n < 24; n++) {
      const a = Math.random() * 6.28, s = 40 + Math.random() * 160, p = this.spot(k);
      this.sparks.push({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .8 + Math.random() });
    }
  }
  onKey(k) { if (k === 'Escape' && !this.solved) this.close(); }
  update(dt) {
    this.t += dt;
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.game.pop(this.result);
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(16,8,34,.8)'; ctx.fillRect(0, 100, W, 530);
    const glow = this.marks?.(this.arr.slice());
    ctx.textAlign = 'center';
    for (let i = 0; i < this.seats; i++) {
      const { x, y } = this.spot(i);
      if (this.paintSeat) this.paintSeat(ctx, i, x, y, SIZE);
      else { ctx.strokeStyle = 'rgba(216,168,255,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, SIZE * .46, 0, 7); ctx.stroke(); }
      if (glow?.[i]) { ctx.strokeStyle = glow[i]; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, SIZE * .52, 0, 7); ctx.stroke(); }
      if (this.seatNames?.[i]) { ctx.font = '22px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.game.line(this.seatNames[i]), x, y + SIZE * .78); }
    }
    for (let i = 0; i < this.seats; i++) {
      const id = this.arr[i];
      if (id == null) continue;
      const s = this.spot(i), up = this.lifted === i, y = s.y - (up ? 16 + Math.sin(this.t * 6) * 3 : 0);
      if (this.paintToken) this.paintToken(ctx, id, s.x, y, SIZE);
      else {
        ctx.fillStyle = up ? '#6a4a98' : '#453064'; ctx.strokeStyle = up ? '#f0d8ff' : '#b08adf'; ctx.lineWidth = up ? 5 : 3;
        ctx.beginPath(); ctx.arc(s.x, y, SIZE * .4, 0, 7); ctx.fill(); ctx.stroke();
        ctx.font = 'bold 26px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(String(id), s.x, y + 9);
      }
    }
    for (const s of this.sparks) { ctx.fillStyle = `rgba(225,195,255,${1 - s.t / s.life})`; ctx.fillRect(s.x, s.y, 4, 4); }
    const msg = this.solved ? this.words.done : this.words.hint;
    if (msg) { ctx.font = 'italic 28px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.game.line(msg), W / 2, 670); }
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
