// Puzzle: sing a tune back. The notes stand in a ring; each round plays a tune, then the player touches the notes
// in the same order. A wrong note only replays the round. Touching the middle plays it again. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { stamp } from '../core/props.js';

const CX = W / 2, CY = 372, RING = 240, REACH = 72;
const BEAT = .62, LIT = .42;
const SCALE = [1, 1.122, 1.26, 1.498, 1.682];            // one note each, up a five-note scale
// Where the `n` notes stand, the first at the top.
export const tuneSpots = n => Array.from({ length: n }, (_, i) => {
  const a = (-90 + i * 360 / n) * Math.PI / 180;
  return { a, x: CX + Math.cos(a) * RING, y: CY + Math.sin(a) * RING };
});

export class TuneScene extends CloseUp {
  // tunes   [[note indexes], ...], one per round
  // rates   playback rate of each note; there are as many notes as rates
  // lines   line ids: watch, turn, more, wrong, hint, done, lesson (optional, read on opening)
  // leaf    sprite for a note, turned to face outward; buds are the middle's sprites, one per round and one for done.
  //         Without them plain discs are drawn.
  constructor({ tunes, rates = SCALE, lines, leaf = null, buds = null, onSolve, result = { solved: true },
    sounds = {}, colors = {} }) {
    super();
    Object.assign(this, { tunes, rates, words: lines, leaf, buds, onSolve, result });
    this.sounds = { note: 'note', wrong: 'lock-stuck', solved: 'learn', ...sounds };
    this.colors = { ground: '#16402c', edge: '#0d241e', fade: 'rgba(13,36,30,0)', stem: '#3f7a48', ...colors };
    this.spots = tuneSpots(rates.length);
    this.round = 0; this.done = false; this.sparks = [];
  }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    if (this.words.lesson) this.game.voice.play(this.words.lesson);
    this.replay(2.2);
  }

  // Sing this round's tune from the start, after a breath.
  replay(wait = .7, msg = this.words.watch) {
    this.phase = 'show'; this.clock = -wait; this.step = -1; this.heard = 0; this.lit = null;
    this.msg = this.game.line(msg);
  }
  sing(i) {
    this.lit = { i, t: LIT };
    this.game.sound.play(this.sounds.note, { rate: this.rates[i] });
  }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    if (this.phase !== 'listen') return;
    if (Math.hypot(x - CX, y - CY) < 110) return this.replay(.3);          // the middle sings it again
    const i = this.spots.findIndex(l => Math.hypot(x - l.x, y - l.y) < REACH);
    if (i < 0) return;
    this.sing(i);
    const tune = this.tunes[this.round];
    if (i !== tune[this.heard]) { this.game.sound.play(this.sounds.wrong); return this.replay(1.3, this.words.wrong); }
    if (++this.heard < tune.length) return;
    this.round++;
    this.burst(CX, CY, 40);
    if (this.round < this.tunes.length) return this.replay(1.3, this.words.more);
    this.done = true; this.wait = 2.4; this.msg = '';
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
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
    if (this.done) { if ((this.wait -= dt) <= 0) this.game.pop(this.result); return; }
    if (this.phase !== 'show') return;
    this.clock += dt;
    const tune = this.tunes[this.round], at = Math.floor(this.clock / BEAT);
    if (this.clock < 0 || at === this.step) return;
    this.step = at;
    if (at < tune.length) this.sing(tune[at]);
    else { this.phase = 'listen'; this.msg = this.game.line(this.words.turn); }
  }

  draw(ctx) {
    const { colors } = this;
    ctx.drawImage(this.wood, 0, 0);
    const soil = ctx.createRadialGradient(CX, CY, 60, CX, CY, 370);
    soil.addColorStop(0, colors.ground); soil.addColorStop(.75, colors.edge); soil.addColorStop(1, colors.fade);
    ctx.fillStyle = soil; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = colors.stem; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const l of this.spots) {                                           // stems, from the middle out to each note
      ctx.beginPath(); ctx.moveTo(CX, CY);
      ctx.quadraticCurveTo(CX + Math.cos(l.a + .45) * RING * .5, CY + Math.sin(l.a + .45) * RING * .5, CX + Math.cos(l.a) * (RING - 80), CY + Math.sin(l.a) * (RING - 80));
      ctx.stroke();
    }
    this.spots.forEach((l, i) => {
      const on = this.lit?.i === i ? this.lit.t / LIT : 0;
      const hot = this.phase === 'listen' && !this.done && this.mx != null && Math.hypot(this.mx - l.x, this.my - l.y) < REACH;
      if (on) {
        const g = ctx.createRadialGradient(l.x, l.y, 10, l.x, l.y, 125);
        g.addColorStop(0, `rgba(230,255,170,${.85 * on})`); g.addColorStop(1, 'rgba(190,255,150,0)');
        ctx.fillStyle = g; ctx.fillRect(l.x - 125, l.y - 125, 250, 250);
      }
      ctx.save();
      if (!on && !hot) ctx.filter = 'brightness(.72)';
      if (this.leaf) stamp(ctx, this.leaf, l.x, l.y, { turn: l.a, scale: 1.2 * (1 + .12 * on), shadow: .45 });
      else { ctx.fillStyle = `hsl(${i * 360 / this.spots.length},60%,55%)`; ctx.beginPath(); ctx.arc(l.x, l.y, 56 * (1 + .12 * on), 0, 7); ctx.fill(); }
      ctx.restore();
    });
    if (this.done) {
      const g = ctx.createRadialGradient(CX, CY, 20, CX, CY, 330);
      g.addColorStop(0, 'rgba(255,235,160,.55)'); g.addColorStop(1, 'rgba(255,235,160,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    if (this.buds) stamp(ctx, this.buds[this.round], CX, CY, { scale: .95, turn: this.done ? this.t * .15 : 0, shadow: .45 });
    else { ctx.fillStyle = '#e8d6a8'; ctx.beginPath(); ctx.arc(CX, CY, 40 + this.round * 20, 0, 7); ctx.fill(); }
    for (const s of this.sparks) { ctx.fillStyle = `rgba(255,240,170,${1 - s.t / s.life})`; ctx.fillRect(s.x, s.y, 4, 4); }
    ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.done ? this.game.line(this.words.done) : this.msg, W / 2, 690);
    ctx.font = '20px Georgia, serif'; ctx.fillStyle = 'rgba(246,234,208,.7)';
    if (!this.done) ctx.fillText(this.game.line(this.words.hint), W - 250, 48);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
