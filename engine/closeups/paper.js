// Close-up: a loose paper, such as a scrap, a card or a label, read aloud. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { wrapText, rng } from '../core/util.js';
import { bakePaper, bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';

const PW = 760, PH = 480, PX = (W - PW) / 2, PY = 120;

export class PaperScene extends CloseUp {
  // line      read aloud and written on the paper
  // picture(ctx, width) draws on the sheet, the line then sitting under it in a smaller hand
  // torn      ragged edges: only a piece of something
  constructor({ line, picture = null, torn = false, sound = 'paper' }) { super(); Object.assign(this, { id: line, picture, torn, openSound: sound }); }
  onEnter() {
    this.wood = bakeWoodPanel(W, H); this.paper = bakePaper(PW, PH);
    this.game.sound.play(this.openSound);
    this.game.voice.play(this.id);
  }
  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.save(); ctx.translate(PX, PY); ctx.rotate(-.012);
    if (this.torn) this.tear(ctx);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(10, 14, PW, PH);
    ctx.drawImage(this.paper, 0, 0);
    ctx.fillStyle = '#4a3320'; ctx.textAlign = 'center';
    const text = this.game.line(this.id);
    if (this.picture) {
      this.picture(ctx, PW);
      ctx.font = 'italic 24px Georgia, serif'; ctx.fillStyle = '#4a3320'; ctx.fillText(text, PW / 2, 390);
    } else {
      ctx.font = 'italic 34px Georgia, serif';
      const lines = wrapText(ctx, text, PW - 120);
      lines.forEach((l, i) => ctx.fillText(l, PW / 2, PH / 2 - (lines.length - 1) * 26 + i * 52));
    }
    ctx.restore();
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
  tear(ctx) {                                    // ragged edges
    const r = rng(9), pts = [];
    for (let x = 0; x <= PW; x += 40) pts.push([x, r() * 18]);
    for (let y = 40; y <= PH; y += 40) pts.push([PW - r() * 18, y]);
    for (let x = PW - 40; x >= 0; x -= 40) pts.push([x, PH - r() * 18]);
    for (let y = PH - 40; y > 0; y -= 40) pts.push([r() * 18, y]);
    ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.clip();
  }
}
