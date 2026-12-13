// Close-up: the painted constellation on the bedroom wall. Nothing to solve here: look closely, remember it.
import { W, H } from '../../../engine/core/proj.js';
import { roundRect } from '../../../engine/core/util.js';
import { bakeWoodPanel } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';
import { drawSky } from '../constellation.js';

const PX = 240, PY = 110, PW = 800, PH = 500;
export class PaintingScene extends CloseUp {
  onEnter() { this.wood = bakeWoodPanel(W, H); this.game.voice.play('painting.caption'); }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(ctx, PX - 30, PY - 30 + 14, PW + 60, PH + 60, 10); ctx.fill();
    const f = ctx.createLinearGradient(PX - 40, PY - 40, PX + PW + 40, PY + PH + 40);        // wooden frame with a gold slip
    f.addColorStop(0, '#6b3d1c'); f.addColorStop(.5, '#4a2810'); f.addColorStop(1, '#2e180a');
    ctx.fillStyle = f; roundRect(ctx, PX - 40, PY - 40, PW + 80, PH + 80, 12); ctx.fill();
    ctx.strokeStyle = '#d6aa44'; ctx.lineWidth = 5; ctx.strokeRect(PX - 6, PY - 6, PW + 12, PH + 12);
    ctx.save(); ctx.beginPath(); ctx.rect(PX, PY, PW, PH); ctx.clip();
    drawSky(ctx, PX, PY, PW, PH, this.t);
    ctx.restore();
    ctx.font = 'italic 24px Georgia, serif'; ctx.fillStyle = 'rgba(255,240,200,.8)'; ctx.textAlign = 'center';
    ctx.fillText(this.game.line('painting.caption'), W / 2, PY + PH + 90);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
