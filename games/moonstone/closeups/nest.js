// Close-up: building the little bird's nest. Lay the four soft things in, bottom first. The bird tries it: if
// it is wrong it says how it feels, and the things come out again.
import { W, H } from '../../../engine/core/proj.js';
import { bakeWoodPanel } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';
import { stamp } from '../../../engine/core/props.js';
import { roundRect } from '../../../engine/core/util.js';
import { LININGS } from '../rooms/pickup.js';

const CX = 640;
const ART = { straw: 'strawBundle', moss: 'mossTuft', wool: 'woolTuft', feather: 'owlFeather' };
const SPOT = { wool: { x: 220, y: 230 }, straw: { x: 1060, y: 230 }, feather: { x: 220, y: 470 }, moss: { x: 1060, y: 470 } };
export const liningPoint = which => ({ ...SPOT[which] });

export class NestScene extends CloseUp {
  constructor(sprites) { super(); this.sprites = sprites; this.laid = []; this.wait = 0; this.verdict = null; this.done = 0; }
  onEnter() { this.wood = bakeWoodPanel(W, H); this.game.voice.play('court.nest.lesson'); }

  onPointerDown(x, y) {
    if (this.done || this.wait) return;
    if (this.inBack(x, y)) return this.close();
    const hit = LININGS.find(id => !this.laid.includes(id) && Math.hypot(x - SPOT[id].x, y - SPOT[id].y) < 100);
    if (!hit) return;
    this.verdict = null;
    this.laid.push(hit);
    this.game.sound.play('rustle');
    if (this.laid.length === LININGS.length) this.wait = 1;
  }

  judge() {
    if (this.laid.every((id, i) => id === LININGS[i])) {
      this.done = .001;
      this.game.sound.play('chirp');
      this.game.voice.play('court.nest.right');
      return;
    }
    const top = this.laid.at(-1);
    this.verdict = `court.nest.${top}`;
    this.game.sound.play('chirp');
    this.game.voice.play(this.verdict);
    this.laid = [];
  }

  update(dt) {
    this.t += dt;
    if (this.wait && (this.wait -= dt) <= 0) { this.wait = 0; this.judge(); }
    if (this.done && (this.done += dt) > 3.5) this.game.pop({ nest: true });
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(30,20,45,.85)'; roundRect(ctx, 90, 110, 1100, 500, 22); ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '34px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.game.line('ui.nest.title'), CX, 82);

    // the nest seen from the side, cut open: each layer a band on the one below
    const COLOUR = { straw: '#c89a3c', moss: '#4f9a3e', wool: '#e8e0d4', feather: '#9a6a3c' };
    ctx.strokeStyle = '#6a4428'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(430, 300); ctx.quadraticCurveTo(450, 540, CX, 540); ctx.quadraticCurveTo(830, 540, 850, 300); ctx.stroke();
    this.laid.forEach((id, i) => {
      const y = 500 - i * 52;
      ctx.fillStyle = COLOUR[id]; ctx.globalAlpha = .55; ctx.beginPath(); ctx.ellipse(CX, y, 140 + i * 22, 26, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      for (const dx of [-80, 0, 80]) stamp(ctx, this.sprites[ART[id]], CX + dx * (1 + i * .12), y - 6, { scale: 2.2 });
    });
    for (const id of LININGS) {
      if (this.laid.includes(id)) continue;
      stamp(ctx, this.sprites[ART[id]], SPOT[id].x, SPOT[id].y, { scale: id === 'straw' ? 3 : 3.4, shadow: .5 });
      ctx.font = '22px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.game.line(`ui.nest.${id}`), SPOT[id].x, SPOT[id].y + 84);
    }
    const hop = this.done ? Math.abs(Math.sin(this.done * 5)) * 18 : Math.abs(Math.sin(this.t * 2)) * 4;
    stamp(ctx, this.sprites.littleBird, this.done ? CX : 900, this.done ? 250 - hop : 250 - hop, { scale: 2.4, shadow: .4 });

    ctx.font = 'italic 26px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.game.line(this.done ? 'court.nest.right' : this.verdict ?? 'ui.nest.hint'), CX, 660);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
