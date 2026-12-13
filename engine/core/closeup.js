// Base for a close-up scene: the back button, Escape, and the darkened edges.
import { W, H } from './proj.js';
import { roundRect } from './util.js';

export class CloseUp {
  constructor({ backLabel = 'Step back', backInset = 24 } = {}) {
    this.back = { x: 24, y: 24, w: 170, h: 48 };
    this.backLabel = backLabel; this.backInset = backInset;
    this.t = 0;
  }
  close() { this.game.pop({}); }
  inBack(x, y) { const b = this.back; return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
  onPointerMove(x, y) { this.mx = x; this.my = y; }
  onPointerDown(x, y) { if (this.inBack(x, y)) this.close(); }
  onKey(k) { if (k === 'Escape') this.close(); }
  update(dt) { this.t += dt; }

  drawBack(ctx) {
    const b = this.back;
    ctx.fillStyle = 'rgba(20,12,36,.85)'; roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.font = '22px Georgia, serif'; ctx.fillStyle = '#f3e3b0'; ctx.fillText('‹  ' + this.backLabel, b.x + this.backInset, b.y + 31);
  }
  drawVignette(ctx, alpha = .55) {
    const v = ctx.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, H);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${alpha})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
}
