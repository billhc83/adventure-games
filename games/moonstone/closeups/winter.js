// The painting on the boiler room wall: the first hard winter, when Keeper Bram learned that the Heartstone must
// not get cold. The same picture is drawn small on the wall and large in the close-up.
import { W, H } from '../../../engine/core/proj.js';
import { CloseUp } from '../../../engine/core/closeup.js';
import { stamp } from '../../../engine/core/props.js';
import { rng, wrapText } from '../../../engine/core/util.js';

const PW = 620, PH = 440;

// Painted at PW x PH and scaled to fit, with a gold frame. `frost` hides it.
export function paintWinter(ctx, x, y, w, h, sprites, frost) {
  ctx.save(); ctx.translate(x, y); ctx.scale(w / PW, h / PH);
  ctx.fillStyle = '#b79a4a'; ctx.fillRect(-18, -18, PW + 36, PH + 36);
  ctx.strokeStyle = '#6a4d1c'; ctx.lineWidth = 6; ctx.strokeRect(-9, -9, PW + 18, PH + 18);
  ctx.beginPath(); ctx.rect(0, 0, PW, PH); ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, 280);
  sky.addColorStop(0, '#1b2250'); sky.addColorStop(1, '#8b95c4');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PW, PH);
  const r = rng(57);
  for (let i = 0; i < 9; i++) {                                         // the town behind, white to the chimneys
    const hx = 250 + i * 46 + r() * 20, base = 270 + r() * 24, hw = 40 + r() * 26, hh = 34 + r() * 40;
    ctx.fillStyle = '#4b4a72'; ctx.fillRect(hx, base - hh, hw, hh);
    ctx.fillStyle = '#eef2ff'; ctx.beginPath(); ctx.moveTo(hx - 7, base - hh); ctx.lineTo(hx + hw / 2, base - hh - 30); ctx.lineTo(hx + hw + 7, base - hh); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(hx + hw / 2 - 4, base - hh + 10, 8, 10);
  }
  ctx.fillStyle = '#dfe5f7'; ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(PW * .5, 250, PW, 305); ctx.lineTo(PW, PH); ctx.lineTo(0, PH); ctx.fill();
  stamp(ctx, sprites.boilerLit, 455, 330, { scale: 1.35, shadow: .3 });
  stamp(ctx, sprites.keeperBram, 215, 315, { scale: 1.3 });
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 160; i++) { ctx.globalAlpha = .35 + r() * .6; ctx.beginPath(); ctx.arc(r() * PW, r() * PH, 1 + r() * 2.6, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (frost) {
    ctx.fillStyle = 'rgba(214,230,255,.66)'; ctx.fillRect(0, 0, PW, PH);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4;
    for (let i = 0; i < 46; i++) {                                      // ferns of ice
      const cx = r() * PW, cy = r() * PH, len = 18 + r() * 46;
      for (let k = 0; k < 6; k++) { const a = k * 1.047; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); ctx.stroke(); }
    }
  }
  ctx.restore();
}

export class WinterScene extends CloseUp {
  constructor(sprites) { super(); this.sprites = sprites; }
  onEnter() { this.game.voice.play('boiler.painting.see'); }
  draw(ctx) {
    ctx.fillStyle = '#1c130f'; ctx.fillRect(0, 0, W, H);
    paintWinter(ctx, (W - PW) / 2, 60, PW, PH, this.sprites, false);
    ctx.textAlign = 'center'; ctx.font = 'italic 27px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    wrapText(ctx, this.game.line('boiler.painting.see'), 900).forEach((l, i) => ctx.fillText(l, W / 2, 575 + i * 38));
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
