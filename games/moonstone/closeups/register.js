// Close-up: the register of Keepers. Recall brings the ink back for a moment, a name at a time, and then it sinks.
import { W, H } from '../../../engine/core/proj.js';
import { roundRect, rng } from '../../../engine/core/util.js';
import { bakePaper } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';

// name, what they are remembered for (docs/keepers.md)
export const KEEPERS = [
  ['Ottoline, the first', 'built the tower and the cradle'],
  ['Agnes Fell', 'sank the well'],
  ['Bram Hollis', 'laid the fire beneath'],
  ['Iris Penny', 'set the great clock'],
  ['Willow', ''],
];
const PAGE = { w: 500, h: 560 }, TOP = 80, LEFT = W / 2 - PAGE.w, FIRST = 1.0, EACH = 1.1, HOLD = 13;
const clamp = t => t <= 0 ? 0 : t >= 1 ? 1 : t;

// a disc with a second disc bitten out of it
function crescent(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x - r * 2, y - r * 2, r * 4, r * 4); ctx.arc(x + r * .45, y - r * .25, r * .88, 0, 7); ctx.clip('evenodd');
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.restore();
}

export class RegisterScene extends CloseUp {
  onEnter() {
    this.pages = [bakePaper(PAGE.w, PAGE.h), bakePaper(PAGE.w, PAGE.h)];
    this.game.voice.play('register.read');
  }
  close() { this.game.voice.stop(); this.game.pop({}); }

  draw(ctx) {
    ctx.fillStyle = '#2b1b10'; ctx.fillRect(0, 0, W, H);          // desk wood
    const r = rng(8);
    for (let y = 0; y < H; y += 4) { ctx.fillStyle = `rgba(${r() > .5 ? '0,0,0' : '255,190,120'},${r() * .07})`; ctx.fillRect(0, y, W, 2); }

    ctx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(ctx, LEFT - 22, TOP, PAGE.w * 2 + 62, PAGE.h + 36, 18); ctx.fill();
    ctx.fillStyle = '#3f2257'; roundRect(ctx, LEFT - 30, TOP - 18, PAGE.w * 2 + 60, PAGE.h + 36, 18); ctx.fill();
    ctx.strokeStyle = '#c9a44c'; ctx.lineWidth = 2; roundRect(ctx, LEFT - 20, TOP - 8, PAGE.w * 2 + 40, PAGE.h + 16, 12); ctx.stroke();
    ctx.fillStyle = '#d8b45a';
    for (const x of [LEFT - 30, W / 2 + PAGE.w + 30]) for (const y of [TOP - 18, TOP + PAGE.h + 18]) { ctx.beginPath(); ctx.arc(x + (x < W / 2 ? 13 : -13), y + (y < H / 2 ? 13 : -13), 9, 0, 7); ctx.fill(); }
    ctx.drawImage(this.pages[0], LEFT, TOP); ctx.drawImage(this.pages[1], W / 2, TOP);
    const gutter = ctx.createLinearGradient(W / 2 - 46, 0, W / 2 + 46, 0);
    gutter.addColorStop(0, 'rgba(60,35,15,0)'); gutter.addColorStop(.5, 'rgba(60,35,15,.5)'); gutter.addColorStop(1, 'rgba(60,35,15,0)');
    ctx.fillStyle = gutter; ctx.fillRect(W / 2 - 46, TOP, 92, PAGE.h);

    const gone = clamp((this.t - HOLD) / 3), ink = at => clamp((this.t - at) / .9) * (1 - gone);
    // the ghost of the writing is always there; the ink itself comes and goes
    const write = (text, x, y, font, at) => {
      ctx.font = font;
      ctx.fillStyle = 'rgba(120,85,45,.13)'; ctx.filter = 'blur(2px)'; ctx.fillText(text, x, y); ctx.filter = 'none';
      const a = ink(at);
      if (!a) return;
      ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = 'rgba(160,100,255,.9)'; ctx.shadowBlur = 16 * (1 - a) + 3;
      ctx.fillStyle = '#3b2314'; ctx.fillText(text, x, y); ctx.restore();
    };
    ctx.textAlign = 'center';
    const lx = LEFT + PAGE.w / 2, rx = W / 2 + PAGE.w / 2;
    ctx.fillStyle = `rgba(90,55,30,${.16 + .64 * ink(.3)})`; crescent(ctx, lx, TOP + 170, 52);
    write('The Keepers', lx, TOP + 300, 'italic 46px Georgia, serif', .3);
    write('of the Heartstone', lx, TOP + 348, 'italic 34px Georgia, serif', .5);
    write('one at a time', lx, TOP + 420, 'italic 22px Georgia, serif', .7);

    ctx.strokeStyle = 'rgba(120,80,40,.28)'; ctx.lineWidth = 1;
    KEEPERS.forEach(([name, work], i) => {
      const y = TOP + 74 + i * 86, at = FIRST + i * EACH;
      write(name, rx, y, 'italic 34px Georgia, serif', at);
      if (work) write(work, rx, y + 28, 'italic 20px Georgia, serif', at + .3);
      ctx.beginPath(); ctx.moveTo(rx - 170, y + 42); ctx.lineTo(rx + 170, y + 42); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(rx - 170, TOP + PAGE.h - 34); ctx.lineTo(rx + 170, TOP + PAGE.h - 34); ctx.stroke();      // and one empty line

    ctx.fillStyle = 'rgba(200,160,255,.5)';                        // motes of the memory
    const m = rng(12);
    for (let i = 0; i < 90; i++) ctx.fillRect((m() * W + this.t * (5 + m() * 12)) % W, m() * H + Math.sin(this.t * .6 + i) * 9, 2.5, 2.5);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
