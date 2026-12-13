// Close-up: a note, read aloud. The one on the desk names what to count; the one in the kitchen was written asleep.
import { W, H } from '../../../engine/core/proj.js';
import { roundRect, rng, wrapText } from '../../../engine/core/util.js';
import { bakePaper } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';

export class NoteScene extends CloseUp {
  constructor(line = 'note.riddle') { super(); this.id = line; }
  onEnter() {
    this.paper = bakePaper(620, 600);
    this.parts = this.game.line(this.id).split(/(?<=[,.]) /);      // one part to a line
    this.game.sound.play('paper');
    this.game.voice.play(this.id);
  }

  // One part to a line, wrapping any too wide for the paper, in the biggest hand that fits it all on the sheet.
  writing(ctx) {
    for (let size = this.parts.some(p => p.length > 30) ? 36 : 44; ; size -= 2) {
      ctx.font = `italic ${size}px Georgia, serif`;
      // a wrapped part is narrowed as far as its line count allows, so no word is left on its own
      const parts = this.parts.map(p => {
        let w = 530, lines = wrapText(ctx, p, w);
        for (let next; lines.length > 1 && w > 200 && (next = wrapText(ctx, p, w -= 10)).length === lines.length;) lines = next;
        return lines;
      });
      const lead = size * 1.3, count = parts.flat().length;
      // the space between parts closes up before the writing gets smaller
      const gap = parts.length > 1 ? Math.min(110 - lead, (480 - count * lead) / (parts.length - 1)) : 0;
      if (gap < size * .4 && parts.length > 1 && size > 20) continue;
      let y = 300 - ((count - 1) * lead + (parts.length - 1) * gap) / 2;     // centred on the sheet
      for (const part of parts) { for (const l of part) { ctx.fillText(l, 310, y); y += lead; } y += gap; }
      return;
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#2b1b10'; ctx.fillRect(0, 0, W, H);          // desk wood
    const r = rng(8);
    for (let y = 0; y < H; y += 4) { ctx.fillStyle = `rgba(${r() > .5 ? '0,0,0' : '255,190,120'},${r() * .07})`; ctx.fillRect(0, y, W, 2); }
    const px = (W - 620) / 2, py = 60;
    ctx.save(); ctx.translate(px, py); ctx.rotate(-.015);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(10, 14, 620, 600);
    ctx.drawImage(this.paper, 0, 0);
    ctx.fillStyle = '#4a3320'; ctx.textAlign = 'center';
    this.writing(ctx);
    ctx.restore();
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
