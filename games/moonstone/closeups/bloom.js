// Close-up: the jade sprite's lesson. The leaves round a shut flower sing a tune; sing it back by tapping them.
// Three rounds, each one leaf longer, and the flower opens a little after each. A wrong leaf only replays the round.
import { W, H } from '../../../engine/core/proj.js';
import { bakeWoodPanel } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';
import { stamp } from '../../../engine/core/props.js';

export const TUNES = [[0, 2, 4], [1, 3, 0, 2], [4, 2, 0, 3, 1]];
const CX = W / 2, CY = 372, RING = 240, REACH = 72;
export const LEAVES = [-90, -18, 54, 126, 198].map(d => {
  const a = d * Math.PI / 180;
  return { a, x: CX + Math.cos(a) * RING, y: CY + Math.sin(a) * RING };
});
const RATES = [1, 1.122, 1.26, 1.498, 1.682];            // one note each, up a five-note scale
const BEAT = .62, LIT = .42;

export class BloomScene extends CloseUp {
  constructor(sprites) {
    super();
    this.sprites = sprites;
    this.round = 0; this.done = false; this.sparks = [];
  }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    this.game.voice.play('greenhouse.lesson');
    this.replay(2.2);
  }

  // Sing this round's tune from the start, after a breath.
  replay(wait = .7, msg = 'ui.bloom.watch') {
    this.phase = 'show'; this.clock = -wait; this.step = -1; this.heard = 0; this.lit = null;
    this.msg = this.game.line(msg);
  }
  sing(i) {
    this.lit = { i, t: LIT };
    this.game.sound.play('leaf-note', { rate: RATES[i] });
  }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    if (this.phase !== 'listen') return;
    if (Math.hypot(x - CX, y - CY) < 110) return this.replay(.3);          // the bud sings it again
    const i = LEAVES.findIndex(l => Math.hypot(x - l.x, y - l.y) < REACH);
    if (i < 0) return;
    this.sing(i);
    const tune = TUNES[this.round];
    if (i !== tune[this.heard]) { this.game.sound.play('lock-stuck'); return this.replay(1.3, 'ui.bloom.wrong'); }
    if (++this.heard < tune.length) return;
    this.round++;
    this.burst(CX, CY, 40);
    if (this.round < TUNES.length) return this.replay(1.3, 'ui.bloom.more');
    this.done = true; this.wait = 2.4; this.msg = '';
    this.game.mod.powers.learn('bloom');
    this.game.sound.play('learn');
    this.burst(CX, CY, 90);
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }

  burst(x, y, n) {
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, s = 50 + Math.random() * 190; this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .8 + Math.random() }); }
  }
  update(dt) {
    this.t += dt;
    if (this.lit && (this.lit.t -= dt) <= 0) this.lit = null;
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .97; s.vy *= .97; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (this.done) { if ((this.wait -= dt) <= 0) this.game.pop({ bloom: true }); return; }
    if (this.phase !== 'show') return;
    this.clock += dt;
    const tune = TUNES[this.round], at = Math.floor(this.clock / BEAT);
    if (this.clock < 0 || at === this.step) return;
    this.step = at;
    if (at < tune.length) this.sing(tune[at]);
    else { this.phase = 'listen'; this.msg = this.game.line('ui.bloom.turn'); }
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    const soil = ctx.createRadialGradient(CX, CY, 60, CX, CY, 370);
    soil.addColorStop(0, '#16402c'); soil.addColorStop(.75, '#0d241e'); soil.addColorStop(1, 'rgba(13,36,30,0)');
    ctx.fillStyle = soil; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#3f7a48'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const l of LEAVES) {                                               // stems, from the flower out to each leaf
      ctx.beginPath(); ctx.moveTo(CX, CY);
      ctx.quadraticCurveTo(CX + Math.cos(l.a + .45) * RING * .5, CY + Math.sin(l.a + .45) * RING * .5, CX + Math.cos(l.a) * (RING - 80), CY + Math.sin(l.a) * (RING - 80));
      ctx.stroke();
    }
    LEAVES.forEach((l, i) => {
      const on = this.lit?.i === i ? this.lit.t / LIT : 0;
      const hot = this.phase === 'listen' && !this.done && this.mx != null && Math.hypot(this.mx - l.x, this.my - l.y) < REACH;
      if (on) {
        const g = ctx.createRadialGradient(l.x, l.y, 10, l.x, l.y, 125);
        g.addColorStop(0, `rgba(230,255,170,${.85 * on})`); g.addColorStop(1, 'rgba(190,255,150,0)');
        ctx.fillStyle = g; ctx.fillRect(l.x - 125, l.y - 125, 250, 250);
      }
      ctx.save();
      if (!on && !hot) ctx.filter = 'brightness(.72)';
      stamp(ctx, this.sprites.leaf, l.x, l.y, { turn: l.a, scale: 1.2 * (1 + .12 * on), shadow: .45 });
      ctx.restore();
    });
    if (this.done) {
      const g = ctx.createRadialGradient(CX, CY, 20, CX, CY, 330);
      g.addColorStop(0, 'rgba(255,235,160,.55)'); g.addColorStop(1, 'rgba(255,235,160,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    stamp(ctx, this.sprites.buds[this.round], CX, CY, { scale: .95, turn: this.done ? this.t * .15 : 0, shadow: .45 });
    for (const s of this.sparks) { ctx.fillStyle = `rgba(255,240,170,${1 - s.t / s.life})`; ctx.fillRect(s.x, s.y, 4, 4); }
    ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.done ? 'Bloom' : this.msg, W / 2, 690);
    ctx.font = '20px Georgia, serif'; ctx.fillStyle = 'rgba(246,234,208,.7)';
    if (!this.done) ctx.fillText(this.game.line('ui.bloom.hint'), W - 250, 48);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
