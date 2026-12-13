// Close-up: Recall at the Headmistress's bed. The whole sleepwalk as a ghost of itself: her bed, the four places she
// tried, a piece of the china nest falling at each, and the old owl nest in the rafters where it ended. It moves on
// by itself once each part has been told, or with a click.
import { W, H } from '../../../engine/core/proj.js';
import { CloseUp } from '../../../engine/core/closeup.js';
import { stamp } from '../../../engine/core/props.js';
import { roundRect, rng, wrapText } from '../../../engine/core/util.js';
import { PICTURES } from './recall.js';

export const BEATS = ['bed', 'greenhouse', 'well', 'kitchen', 'archive', 'rafters'];

const SCENES = {
  bed(c) {
    c.fillStyle = '#6a4a8a'; roundRect(c, -70, -10, 140, 60, 8); c.fill();
    c.fillStyle = '#3a2450'; c.fillRect(-78, -52, 12, 112); c.fillRect(66, -20, 12, 80); c.fillRect(-70, -38, 30, 34);
    c.fillStyle = '#e8e2f4'; roundRect(c, -60, -24, 40, 22, 9); c.fill();
    c.fillStyle = '#f7eec4'; c.beginPath(); c.arc(48, -66, 15, 0, 7); c.fill();
  },
  rafters(c) {
    c.strokeStyle = '#6a4428'; c.lineWidth = 14; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-82, 34); c.lineTo(82, 34); c.moveTo(-82, 34); c.lineTo(0, -74); c.lineTo(82, 34); c.moveTo(0, -74); c.lineTo(0, 34); c.stroke();
    const r = rng(5);
    c.lineWidth = 2.5;
    for (let i = 0; i < 70; i++) { c.strokeStyle = `hsl(${30 + r() * 16},45%,${32 + r() * 24}%)`; const x = (r() - .5) * 74, y = 18 + r() * 14; c.beginPath(); c.moveTo(x - 9, y + r() * 5); c.lineTo(x + 9, y - r() * 5); c.stroke(); }
    c.fillStyle = 'rgba(255,240,190,.9)'; c.beginPath(); c.ellipse(0, 12, 14, 17, 0, 0, 7); c.fill();
  },
};

export class ReplayScene extends CloseUp {
  constructor(sprites) { super(); this.sprites = sprites; this.beat = 0; this.age = 0; }
  onEnter() { this.say(); }
  say() {
    this.age = 0;
    const id = `replay.${BEATS[this.beat]}`;
    this.game.voice.play(id);
    this.hold = (this.game.voice.seconds?.(id) ?? 5) + 1.4;
    if (this.beat) this.game.sound.play(this.beat < BEATS.length - 1 ? 'shard' : 'recall');
  }
  next() {
    if (++this.beat < BEATS.length) return this.say();
    this.beat--;
    this.game.pop({ replay: true });
  }
  onPointerDown(x, y) {
    if (this.inBack(x, y)) { this.game.voice.stop(); return this.close(); }
    if (this.age > .4) this.next();
  }
  update(dt) {
    this.t += dt;
    if ((this.age += dt) > this.hold) this.next();
  }

  draw(ctx) {
    ctx.fillStyle = '#120a24'; ctx.fillRect(0, 0, W, H);
    const r = rng(12);
    for (let i = 0; i < 160; i++) {                                       // motes drifting in the memory
      ctx.fillStyle = `rgba(200,160,255,${.08 + r() * .25})`;
      ctx.fillRect((r() * W + this.t * (6 + r() * 14)) % W, (r() * H + Math.sin(this.t * .5 + i) * 8), 2.5, 2.5);
    }
    const id = BEATS[this.beat], seen = Math.min(1, this.age / .8), last = this.beat === BEATS.length - 1;
    ctx.save(); ctx.globalAlpha = seen; ctx.translate(760, 300); ctx.scale(2.1, 2.1);
    (PICTURES[id] ?? SCENES[id])(ctx);
    ctx.restore();

    const walk = Math.min(1, this.age / 2.6), x = 290 + walk * 120 - (this.beat ? 0 : 60), y = 350 + Math.sin(this.age * 6) * 5 * (walk < 1);
    const glow = ctx.createRadialGradient(x, y, 10, x, y, 190);
    glow.addColorStop(0, 'rgba(180,130,255,.35)'); glow.addColorStop(1, 'rgba(180,130,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 190, y - 190, 380, 380);
    ctx.save(); ctx.filter = 'brightness(1.25) saturate(.55)';
    stamp(ctx, this.sprites.willow, x, y, { scale: 2.3, alpha: .72 * seen });
    ctx.restore();

    if (this.beat && !last) {                                             // the piece that breaks off here
      const fall = Math.min(1, Math.max(0, (this.age - 1.6) / .9));
      if (this.age > 1.6) stamp(ctx, this.sprites.porcelainShard, x + 45 + fall * 60, y + 20 + fall * fall * 130, { scale: 1.6, turn: fall * 4 });
    }

    ctx.textAlign = 'center';
    ctx.font = 'italic 28px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    wrapText(ctx, this.game.line(`replay.${id}`), 940).forEach((part, i) => ctx.fillText(part, W / 2, 570 + i * 38));
    ctx.font = '18px Georgia, serif'; ctx.fillStyle = 'rgba(230,200,255,.6)'; ctx.fillText(this.game.line('ui.replay.next'), W / 2, 685);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx, .7);
  }
}
