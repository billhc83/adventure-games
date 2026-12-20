// Puzzle: touch the pictures in the right order. Each pick is numbered; once all are picked the order is judged,
// and a wrong one only clears the picks. See also shelf.js (push books) and stack.js (lay things in layers).
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { roundRect } from '../core/util.js';

const HALF_W = 112, HALF_H = 150, STEP = 265, Y = 360;
// Where tile `i` of a row of `n` is.
export const tileSpot = (i, n) => ({ x: Math.floor(W / 2 - (n - 1) * STEP / 2) + i * STEP, y: Y });
const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

export class OrderScene extends CloseUp {
  // shown    ids of the tiles, as they lie from left to right (no more than four fit)
  // answer   the same ids in the order they must be touched
  // picture(ctx, id) paints a tile's picture round (0,0); label(id) is the line id written under it
  // lines    line ids: hint, wrong, done, lesson (optional, read on opening)
  constructor({ shown, answer, picture = null, label, lines, onSolve, result = { solved: true }, sounds = {} }) {
    super();
    Object.assign(this, { shown, answer, picture, label, words: lines, onSolve, result });
    this.sounds = { pick: 'select', wrong: 'lock-stuck', solved: 'learn', ...sounds };
    this.picks = []; this.pause = 0; this.done = false; this.sparks = [];
  }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    if (this.words.lesson) this.game.voice.play(this.words.lesson);
  }
  spot(id) { return tileSpot(this.shown.indexOf(id), this.shown.length); }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    if (this.picks.length === this.answer.length) return;
    const id = this.shown.find(id => Math.abs(this.spot(id).x - x) < HALF_W && Math.abs(this.spot(id).y - y) < HALF_H);
    if (!id || this.picks.includes(id)) return;
    this.picks.push(id);
    this.game.sound.play(this.sounds.pick);
    if (this.picks.length < this.answer.length) return;
    this.pause = 2.4;
    if (this.picks.some((p, i) => p !== this.answer[i])) return this.game.sound.play(this.sounds.wrong);
    this.done = true;
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
    for (const p of this.answer) for (let k = 0; k < 30; k++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 160; this.sparks.push({ x: this.spot(p).x, y: this.spot(p).y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .8 + Math.random() }); }
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }

  update(dt) {
    this.t += dt;
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (!this.pause || (this.pause -= dt) > 0) return;
    this.pause = 0;
    if (this.done) return this.game.pop(this.result);
    this.picks = [];
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(16,8,34,.8)'; roundRect(ctx, 90, 150, 1100, 440, 22); ctx.fill();
    const full = this.picks.length === this.answer.length, wrong = full && !this.done;
    ctx.textAlign = 'center';
    for (const id of this.shown) {
      const { x, y } = this.spot(id), n = this.picks.indexOf(id);
      const hot = !full && n < 0 && this.mx != null && Math.abs(this.mx - x) < HALF_W && Math.abs(this.my - y) < HALF_H;
      ctx.fillStyle = hot ? '#453064' : '#32214c'; roundRect(ctx, x - HALF_W, y - HALF_H, HALF_W * 2, HALF_H * 2, 16); ctx.fill();
      ctx.strokeStyle = n >= 0 ? (wrong ? '#d0707a' : '#d8a8ff') : '#8a6ab8'; ctx.lineWidth = n >= 0 ? 5 : 2; ctx.stroke();
      ctx.save(); ctx.translate(x, y - 10); this.picture?.(ctx, id); ctx.restore();
      ctx.font = '24px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.game.line(this.label(id)), x, y + HALF_H - 22);
      if (n < 0) continue;
      dot(ctx, x, y - HALF_H + 30, 21, '#e6c2ff');
      ctx.font = 'bold 26px Georgia, serif'; ctx.fillStyle = '#2a1244'; ctx.fillText(n + 1, x, y - HALF_H + 39);
    }
    if (this.done) {                                        // a thread, running from each picture to the next
      ctx.strokeStyle = 'rgba(225,195,255,.85)'; ctx.lineWidth = 6; ctx.setLineDash([3, 18]); ctx.lineCap = 'round'; ctx.lineDashOffset = -this.t * 70;
      ctx.beginPath(); this.answer.forEach((id, i) => { const p = this.spot(id), y = p.y - 10 + (i % 2 ? 34 : -34); i ? ctx.lineTo(p.x, y) : ctx.moveTo(p.x, y); }); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const s of this.sparks) { ctx.fillStyle = `rgba(225,195,255,${1 - s.t / s.life})`; ctx.fillRect(s.x, s.y, 4, 4); }
    ctx.font = 'italic 28px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.game.line(this.done ? this.words.done : wrong ? this.words.wrong : this.words.hint), W / 2, 650);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
