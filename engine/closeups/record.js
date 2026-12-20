// Close-up: an old record book whose ink comes back a name at a time and then sinks again. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { roundRect, rng } from '../core/util.js';
import { bakePaper } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';

const PAGE = { w: 500, h: 560 }, TOP = 80, LEFT = W / 2 - PAGE.w, FIRST = 1.0, EACH = 1.1, HOLD = 13;
const clamp = t => t <= 0 ? 0 : t >= 1 ? 1 : t;

export class RecordScene extends CloseUp {
  // entries  [[name, what they are remembered for], ...], no more than five, written on the right-hand page
  // title    three short strings for the left-hand page, large to small
  // emblem(ctx, x, y) draws over the title, in the fill already set
  // voice    line id read on opening
  constructor({ entries, title, emblem = null, voice = null }) {
    super();
    Object.assign(this, { entries, title, emblem, voiceLine: voice });
  }
  onEnter() {
    this.pages = [bakePaper(PAGE.w, PAGE.h), bakePaper(PAGE.w, PAGE.h)];
    if (this.voiceLine) this.game.voice.play(this.voiceLine);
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
    ctx.fillStyle = `rgba(90,55,30,${.16 + .64 * ink(.3)})`; this.emblem?.(ctx, lx, TOP + 170);
    const [main, sub, motto] = this.title;
    write(main, lx, TOP + 300, 'italic 46px Georgia, serif', .3);
    write(sub, lx, TOP + 348, 'italic 34px Georgia, serif', .5);
    write(motto, lx, TOP + 420, 'italic 22px Georgia, serif', .7);

    ctx.strokeStyle = 'rgba(120,80,40,.28)'; ctx.lineWidth = 1;
    this.entries.forEach(([name, work], i) => {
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
