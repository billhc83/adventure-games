// Puzzle: push the books in, in the right order. A wrong order pushes them all out again. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { roundRect } from '../core/util.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';

const BX = 310, BY = 170, BW = 92, BH = 370, STEP = 114;
const COLOURS = ['#6b2a3a', '#2f4a6b', '#355b3a', '#5b3a6b', '#7a5a22', '#2c5c60'];
// The middle of book `i`, left to right.
export const bookSpot = i => ({ x: BX + i * STEP + BW / 2, y: BY + BH / 2 });

export class ShelfScene extends CloseUp {
  // books    a value for each book, as they stand from left to right (six fit)
  // answer   the values in the order the books must be pushed
  // spine(ctx, value, { x, y, w, h }) decorates a book's spine
  // lines    line ids: hint, wrong, done
  constructor({ books, answer, spine = null, lines, onSolve, result = { solved: true }, sounds = {}, colors = {} }) {
    super();
    Object.assign(this, { books, answer, spine, words: lines, onSolve, result });
    this.sounds = { push: 'select', wrong: 'lock-stuck', solved: 'learn', ...sounds };
    this.colors = { books: COLOURS, moss: '#3f9a68', ...colors };
    this.pushed = []; this.shake = 0; this.wait = 0; this.msg = ''; this.solved = false;
  }
  onEnter() { this.wood = bakeWoodPanel(W, H); this.msg = this.game.line(this.words.hint); }

  book(x, y) { if (y < BY || y > BY + BH) return -1; const i = Math.floor((x - BX) / STEP); return i >= 0 && i < this.books.length && x - BX - i * STEP <= BW ? i : -1; }
  onPointerDown(x, y) {
    if (this.solved) return;
    if (this.inBack(x, y)) return this.close();
    const i = this.book(x, y);
    if (i < 0 || this.wait > 0 || this.pushed.includes(i)) return;
    this.pushed.push(i); this.msg = ''; this.game.sound.play(this.sounds.push);
    if (this.pushed.length < this.books.length) return;
    if (this.pushed.every((b, n) => this.books[b] === this.answer[n])) {
      this.solved = true; this.wait = 1.6; this.msg = this.game.line(this.words.done);
      this.onSolve?.(this.game); this.game.sound.play(this.sounds.solved);
    } else { this.wait = .9; this.shake = .5; this.msg = this.game.line(this.words.wrong); this.game.sound.play(this.sounds.wrong); }
  }
  onKey(k) { if (k === 'Escape' && !this.solved) this.close(); }
  update(dt) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt);
    if (this.wait > 0 && (this.wait -= dt) <= 0) { if (this.solved) this.game.pop(this.result); else this.pushed = []; }
  }

  draw(ctx) {
    const wide = STEP * this.books.length + 58;
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = '#1c1008'; roundRect(ctx, BX - 40, BY - 50, wide, BH + 90, 12); ctx.fill();
    ctx.fillStyle = '#6b4324'; ctx.fillRect(BX - 40, BY + BH, wide, 26);
    ctx.save(); ctx.translate(this.shake ? Math.sin(this.shake * 60) * 7 : 0, 0);
    this.books.forEach((value, i) => {
      const inn = this.pushed.includes(i), s = inn ? .94 : 1;
      const w = BW * s, h = BH * s, x = BX + i * STEP + (BW - w) / 2, y = BY + BH - h - (inn ? 6 : 0);
      ctx.fillStyle = this.colors.books[i % this.colors.books.length]; roundRect(ctx, x, y, w, h, 8); ctx.fill();
      ctx.fillStyle = '#d6aa44'; ctx.fillRect(x + 8, y + 34, w - 16, 5); ctx.fillRect(x + 8, y + h - 40, w - 16, 5);
      this.spine?.(ctx, value, { x, y, w, h });
      if (inn) { ctx.fillStyle = 'rgba(0,0,0,.42)'; roundRect(ctx, x, y, w, h, 8); ctx.fill(); }
    });
    ctx.restore();
    // moss along the top of the case
    ctx.fillStyle = this.colors.moss;
    for (let i = 0; i < 46; i++) { ctx.beginPath(); ctx.arc(BX - 36 + i * 16, BY - 46 + (i * 7) % 13, 6 + (i * 5) % 9, 0, 7); ctx.fill(); }
    if (this.solved) { const g = ctx.createRadialGradient(640, 355, 30, 640, 355, 500); g.addColorStop(0, 'rgba(255,230,140,.4)'); g.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (this.msg) { ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.msg, W / 2, 640); ctx.textAlign = 'left'; }
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
