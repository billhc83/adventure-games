// Close-ups of the loose papers in the library: the librarian's note, scraps of a torn moon chart, the recipe card.
import { W, H } from '../../../engine/core/proj.js';
import { wrapText, rng } from '../../../engine/core/util.js';
import { bakePaper, bakeWoodPanel } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';
import { drawMoon } from './moons.js';

const PW = 760, PH = 480, PX = (W - PW) / 2, PY = 120;

export class PaperScene extends CloseUp {
  // line is read aloud and written on the paper; with `moons` the chart is drawn and the line sits under it.
  constructor({ line, moons = null }) { super(); this.id = line; this.moons = moons; }
  onEnter() {
    this.wood = bakeWoodPanel(W, H); this.paper = bakePaper(PW, PH);
    this.game.sound.play('paper');
    this.game.voice.play(this.id);
  }
  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.save(); ctx.translate(PX, PY); ctx.rotate(-.012);
    if (this.moons) this.tear(ctx);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(10, 14, PW, PH);
    ctx.drawImage(this.paper, 0, 0);
    ctx.fillStyle = '#4a3320'; ctx.textAlign = 'center';
    const text = this.game.line(this.id);
    if (this.moons) {
      this.moons.forEach((phase, i) => {
        const x = 160 + i * 220;
        drawMoon(ctx, x, 210, 66, phase, { lit: '#fff6d0', dark: '#4a3320', rim: '#4a3320' });
        if (i) { ctx.font = '48px Georgia, serif'; ctx.fillStyle = '#4a3320'; ctx.fillText('→', x - 110, 226); }
      });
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
  tear(ctx) {                                    // ragged edges: this is only a piece of a chart
    const r = rng(9), pts = [];
    for (let x = 0; x <= PW; x += 40) pts.push([x, r() * 18]);
    for (let y = 40; y <= PH; y += 40) pts.push([PW - r() * 18, y]);
    for (let x = PW - 40; x >= 0; x -= 40) pts.push([x, PH - r() * 18]);
    for (let y = PH - 40; y > 0; y -= 40) pts.push([r() * 18, y]);
    ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.clip();
  }
}
