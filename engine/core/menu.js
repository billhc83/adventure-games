// The title screen (over the game's picture) and the pause menu (over the room): the same list of buttons.
import { W, H } from './proj.js';
import { roundRect } from './util.js';

const BW = 340, BH = 54, STEP = 68, AW = 96;

export class Menu {
  // items() returns [{ id, label, note, confirm, run, aside }]. A button with `confirm` needs a second click.
  // `note` is a small second line; `aside` is a narrow button of its own beside this one.
  constructor({ title, image = null, items, onClose = null }) {
    this.title = title; this.image = image; this.items = items; this.onClose = onClose;
    this.armed = null; this.t = 0;
  }
  buttons() {
    const list = this.items(), top = H - 70 - list.length * STEP;
    return list.flatMap((b, i) => {
      const main = { ...b, x: (W - BW) / 2, y: top + i * STEP, w: BW, h: BH };
      return b.aside ? [main, { ...b.aside, x: main.x + BW + 10, y: main.y, w: AW, h: BH }] : [main];
    });
  }
  at(x, y) { return this.buttons().find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); }
  onPointerDown(x, y) {
    const b = this.at(x, y);
    if (b?.confirm && this.armed !== b.id) { this.armed = b.id; return; }
    this.armed = null;
    if (b) { this.game.sound.play('select'); b.run(); }
  }
  onKey(k) { if (k === 'Escape') this.onClose?.(); }
  update(dt) {
    this.t += dt;
  }
  draw(ctx) {
    const buttons = this.buttons(), top = buttons[0].y;
    if (this.image) ctx.drawImage(this.image, 0, 0, W, H);
    else {                                    // the room, dimmed
      this.game.stack[0].draw(ctx);
      ctx.fillStyle = 'rgba(8,4,20,.55)'; ctx.fillRect(0, 0, W, H);
    }
    const g = ctx.createLinearGradient(0, top - 190, 0, H); g.addColorStop(0, 'rgba(8,4,20,0)'); g.addColorStop(.45, 'rgba(8,4,20,.82)'); g.addColorStop(1, 'rgba(8,4,20,.95)');
    ctx.fillStyle = g; ctx.fillRect(0, top - 190, W, H - top + 190);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f6ead0'; ctx.font = 'italic 46px Georgia, serif'; ctx.fillText(this.title, W / 2, top - 34);
    for (const b of buttons) {
      ctx.fillStyle = 'rgba(20,12,36,.9)'; roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
      ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#f3e3b0'; ctx.font = '24px Georgia, serif';
      const cx = b.x + b.w / 2;
      ctx.fillText(this.armed === b.id ? b.confirm : b.label, cx, b.y + (b.note ? 27 : 35));
      if (b.note) { ctx.fillStyle = '#a99a74'; ctx.font = '15px Georgia, serif'; ctx.fillText(b.note, cx, b.y + 46); }
    }
    ctx.textAlign = 'left';
  }
}
