// Close-up: the sealed shelf. Six moon books; push them in the order of the moon's month, starting at the full moon.
// The order is only learned from the note and the three chart scraps about the library.
import { W, H } from '../../../engine/core/proj.js';
import { roundRect } from '../../../engine/core/util.js';
import { bakeWoodPanel } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';
import { drawMoon } from './moons.js';

const SHELF = [.125, .5, 0, .25, .875, .75];          // the books as they stand, left to right
export const ORDER = [.5, .75, .875, 0, .125, .25];   // the order they must be pushed
const COLOURS = ['#6b2a3a', '#2f4a6b', '#355b3a', '#5b3a6b', '#7a5a22', '#2c5c60'];
const BX = 310, BY = 170, BW = 92, BH = 370, STEP = 114;

export class ShelfScene extends CloseUp {
  constructor() { super(); this.pushed = []; this.shake = 0; this.wait = 0; this.msg = ''; this.solved = false; }
  onEnter() { this.wood = bakeWoodPanel(W, H); this.msg = this.game.line('ui.shelf.hint'); }

  book(x, y) { if (y < BY || y > BY + BH) return -1; const i = Math.floor((x - BX) / STEP); return i >= 0 && i < 6 && x - BX - i * STEP <= BW ? i : -1; }
  onPointerDown(x, y) {
    if (this.solved) return;
    if (this.inBack(x, y)) return this.close();
    const i = this.book(x, y);
    if (i < 0 || this.wait > 0 || this.pushed.includes(i)) return;
    this.pushed.push(i); this.msg = ''; this.game.sound.play('book-push');
    if (this.pushed.length < 6) return;
    if (this.pushed.every((b, n) => SHELF[b] === ORDER[n])) {
      this.solved = true; this.wait = 1.6; this.msg = this.game.line('ui.shelf.right');
      this.game.flags.shelfOpen = true; this.game.sound.play('shelf-open');
    } else { this.wait = .9; this.shake = .5; this.msg = this.game.line('ui.shelf.wrong'); this.game.sound.play('lock-stuck'); }
  }
  onKey(k) { if (k === 'Escape' && !this.solved) this.close(); }
  update(dt) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt);
    if (this.wait > 0 && (this.wait -= dt) <= 0) { if (this.solved) this.game.pop({ shelf: true }); else this.pushed = []; }
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = '#1c1008'; roundRect(ctx, BX - 40, BY - 50, STEP * 6 + 58, BH + 90, 12); ctx.fill();
    ctx.fillStyle = '#6b4324'; ctx.fillRect(BX - 40, BY + BH, STEP * 6 + 58, 26);
    ctx.save(); ctx.translate(this.shake ? Math.sin(this.shake * 60) * 7 : 0, 0);
    SHELF.forEach((phase, i) => {
      const inn = this.pushed.includes(i), s = inn ? .94 : 1;
      const w = BW * s, h = BH * s, x = BX + i * STEP + (BW - w) / 2, y = BY + BH - h - (inn ? 6 : 0);
      ctx.fillStyle = COLOURS[i]; roundRect(ctx, x, y, w, h, 8); ctx.fill();
      ctx.fillStyle = '#d6aa44'; ctx.fillRect(x + 8, y + 34, w - 16, 5); ctx.fillRect(x + 8, y + h - 40, w - 16, 5);
      drawMoon(ctx, x + w / 2, y + h * .42, w * .32, phase);
      if (inn) { ctx.fillStyle = 'rgba(0,0,0,.42)'; roundRect(ctx, x, y, w, h, 8); ctx.fill(); }
    });
    ctx.restore();
    // jade moss along the top of the case
    ctx.fillStyle = '#3f9a68';
    for (let i = 0; i < 46; i++) { ctx.beginPath(); ctx.arc(BX - 36 + i * 16, BY - 46 + (i * 7) % 13, 6 + (i * 5) % 9, 0, 7); ctx.fill(); }
    if (this.solved) { const g = ctx.createRadialGradient(640, 355, 30, 640, 355, 500); g.addColorStop(0, 'rgba(255,230,140,.4)'); g.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (this.msg) { ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.msg, W / 2, 640); ctx.textAlign = 'left'; }
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
