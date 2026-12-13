// Close-up: Cook Marigold's lesson. A ring of candles: breathing on one lights it or snuffs it, and its two
// neighbours with it. Light them all. Two rings, the second with two more candles. Every touch can be undone by
// touching the same candle again.
import { W, H } from '../../../engine/core/proj.js';
import { bakeWoodPanel } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';
import { stamp } from '../../../engine/core/props.js';

// The candles to touch, on each ring, to have them all alight.
export const SOLUTIONS = [[0, 2], [0, 1, 4]];
export const SIZES = [5, 7];
const CX = W / 2, CY = 378, RING = 232, REACH = 64;
export const candle = (i, n) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return { x: CX + Math.cos(a) * RING * 1.25, y: CY + Math.sin(a) * RING }; };
const toggle = (lit, i) => { for (const d of [-1, 0, 1]) { const j = (i + d + lit.length) % lit.length; lit[j] = !lit[j]; } };

export class KindleScene extends CloseUp {
  constructor(cook) {
    super();
    this.cook = cook; this.ring = 0; this.done = false; this.sparks = [];
    this.lay();
  }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    this.game.voice.play('kitchen.lesson');
  }

  // Set out this ring: all alight, then spoiled by the very touches that will mend it.
  lay() {
    this.lit = Array(SIZES[this.ring]).fill(true);
    for (const i of SOLUTIONS[this.ring]) toggle(this.lit, i);
    this.pause = 0;
  }
  get allLit() { return this.lit.every(Boolean); }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    if (this.allLit) return;
    const i = this.lit.findIndex((_, i) => { const c = candle(i, this.lit.length); return Math.hypot(x - c.x, y - c.y) < REACH; });
    if (i < 0) return;
    toggle(this.lit, i);
    this.game.sound.play('candle');
    if (!this.allLit) return;
    this.game.sound.play('select');
    this.burst(CX, CY, 60);
    this.pause = 1.6;
    if (this.ring < SIZES.length - 1) return;
    this.done = true; this.pause = 2.6;
    this.game.mod.powers.learn('kindle');
    this.game.sound.play('learn');
    this.burst(CX, CY, 90);
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }

  burst(x, y, n) {
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, s = 50 + Math.random() * 190; this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .8 + Math.random() }); }
  }
  update(dt) {
    this.t += dt;
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .97; s.vy *= .97; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (!this.allLit || (this.pause -= dt) > 0) return;
    if (this.done) return this.game.pop({ kindle: true });
    this.ring++; this.lay();
  }

  draw(ctx) {
    const n = this.lit.length;
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(26,8,10,.72)'; ctx.beginPath(); ctx.ellipse(CX, CY, RING * 1.25 + 92, RING + 66, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(214,176,90,.45)'; ctx.lineWidth = 3;          // the thread of warmth from each to the next
    ctx.beginPath(); ctx.ellipse(CX, CY, RING * 1.25, RING, 0, 0, 7); ctx.stroke();
    stamp(ctx, this.cook, CX, CY + 6, { scale: 1.9, shadow: .4 });
    this.lit.forEach((on, i) => {
      const { x, y } = candle(i, n);
      const hot = !this.done && this.mx != null && Math.hypot(this.mx - x, this.my - y) < REACH;
      if (on) {
        const g = ctx.createRadialGradient(x, y - 34, 4, x, y - 34, 92);
        g.addColorStop(0, 'rgba(255,200,90,.55)'); g.addColorStop(1, 'rgba(255,150,60,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 92, y - 126, 184, 184);
      }
      ctx.fillStyle = '#b9892f'; ctx.beginPath(); ctx.ellipse(x, y + 34, 40, 14, 0, 0, 7); ctx.fill();   // the saucer
      ctx.fillStyle = hot ? '#fff3d6' : '#e8d6a8'; ctx.fillRect(x - 15, y - 16, 30, 50);
      ctx.beginPath(); ctx.ellipse(x, y - 16, 15, 6, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x, y - 28); ctx.stroke();
      if (!on) return;
      const flick = Math.sin(this.t * 9 + i * 2) * 2.5;
      for (const [w, h, col] of [[12, 30, '#ff8a2a'], [6, 17, '#fff0a8']]) {
        ctx.fillStyle = col; ctx.beginPath();
        ctx.moveTo(x + flick, y - 26 - h * 1.35);
        ctx.quadraticCurveTo(x + w * 1.4, y - 30, x, y - 26);
        ctx.quadraticCurveTo(x - w * 1.4, y - 30, x + flick, y - 26 - h * 1.35);
        ctx.fill();
      }
    });
    for (const s of this.sparks) { ctx.fillStyle = `rgba(255,190,110,${1 - s.t / s.life})`; ctx.fillRect(s.x, s.y, 4, 4); }
    ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.done ? 'Kindle' : this.game.line(this.allLit ? 'ui.kindle.more' : 'ui.kindle.hint'), W / 2, 692);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
