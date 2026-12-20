// Close-up: a satchel laid open over the room, its things in sections. Take one and it is in hand. See docs/toolbox.md
// (`inventory`, the `satchel` option).
import { W, H } from '../core/proj.js';
import { roundRect } from '../core/util.js';
import { CloseUp } from '../core/closeup.js';

const COLS = 8, CW = 104, S = 56, ROW = 82, GAP = 6, SIDE = 190, PW = SIDE + COLS * CW + 40;

export class SatchelScene extends CloseUp {
  constructor({ inventory, items, carried = null, name, empty = 'Nothing in it yet.', sound = 'paper' }) {
    super({ backLabel: 'Close' });
    Object.assign(this, { inventory, items, carried, name, empty, openSound: sound });
  }
  onEnter() { this.under = this.game.stack.at(-2); this.game.sound.play(this.openSound); }
  // every section's heading and every thing, where they are drawn
  layout() {
    const sections = this.inventory.stored(), x = (W - PW) / 2 + 24;     // headings at the left, things beside them
    const height = 76 + (sections.reduce((n, s) => n + GAP + Math.ceil(s.ids.length / COLS) * ROW, 0) || 60);
    const top = Math.max(84, (H - height) / 2), heads = [], things = [];
    let y = top + 64;
    for (const s of sections) {
      y += GAP;
      heads.push({ title: s.title, x, y: y + S / 2 + 7 });
      s.ids.forEach((id, i) => things.push({ id, x: x + SIDE - 24 + (i % COLS) * CW + (CW - S) / 2, y: y + Math.floor(i / COLS) * ROW }));
      y += Math.ceil(s.ids.length / COLS) * ROW;
    }
    return { panel: { x: (W - PW) / 2, y: top, w: PW, h: height }, heads, things };
  }
  at(x, y) { const m = this.game.slop; return this.layout().things.find(t => x >= t.x - m && x <= t.x + S + m && y >= t.y - m && y <= t.y + S + 20 + m); }
  onPointerDown(x, y) {
    const { panel } = this.layout(), t = this.at(x, y);
    if (!t) { if (this.inBack(x, y) || x < panel.x || x > panel.x + panel.w || y < panel.y || y > panel.y + panel.h) this.close(); return; }
    const item = this.items[t.id];
    this.close();
    if (item.read) return item.read(this.game, { x: t.x + S / 2, y: t.y + S / 2 });
    this.game.held = this.carried;                                  // what was in hand as it was opened
    this.under.take({ type: 'inventory', id: t.id });
  }
  draw(ctx) {
    this.under?.draw(ctx);
    ctx.fillStyle = 'rgba(7,6,13,.55)'; ctx.fillRect(0, 0, W, H);
    const { panel, heads, things } = this.layout();
    ctx.fillStyle = 'rgba(30,20,34,.97)'; roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 16); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#b79a4a'; ctx.stroke();
    ctx.save(); ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center'; ctx.font = '28px Georgia, serif'; ctx.fillStyle = '#f3e3b0'; ctx.fillText(this.name, W / 2, panel.y + 44);
    if (!things.length) { ctx.font = 'italic 20px Georgia, serif'; ctx.fillStyle = '#cbbf9c'; ctx.fillText(this.empty, W / 2, panel.y + 100); }
    ctx.textAlign = 'left'; ctx.font = 'italic 20px Georgia, serif'; ctx.fillStyle = '#cbbf9c';
    for (const h of heads) ctx.fillText(h.title, h.x, h.y);
    const over = this.at(this.mx ?? -1, this.my ?? -1);
    ctx.textAlign = 'center'; ctx.font = '14px Georgia, serif';
    for (const t of things) {
      ctx.fillStyle = 'rgba(14,9,28,.82)'; roundRect(ctx, t.x, t.y, S, S, 10); ctx.fill();
      ctx.lineWidth = over?.id === t.id ? 3 : 1.5; ctx.strokeStyle = over?.id === t.id ? '#ffd76a' : '#6d5a2e'; ctx.stroke();
      ctx.save(); ctx.translate(t.x + S / 2, t.y + S / 2); this.items[t.id].icon(ctx); ctx.restore();
      ctx.fillStyle = '#f3e6c4'; ctx.fillText(this.items[t.id].name, t.x + S / 2, t.y + S + 18, CW - 6);
    }
    ctx.restore();
    this.drawBack(ctx);
  }
}
