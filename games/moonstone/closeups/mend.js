// Close-up: the broken nest, seen from above on the desk. Four pieces of different widths with ragged edges: touch a
// piece, then the gap it fits. Whole again, the Headmistress's page can be read, and it teaches Mend.
import { W, H } from '../../../engine/core/proj.js';
import { bakeWoodPanel } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';
import { roundRect, rng } from '../../../engine/core/util.js';
import { PLACES, taken } from '../rooms/pieces.js';

const R = 200, IN = 82, CX = 640, CY = 385;
const EDGES = [-90, 10, 80, 190, 270].map(d => d * Math.PI / 180);       // where the breaks are, clockwise
const SPAN = { greenhouse: 0, well: 1, kitchen: 2, archive: 3 };
const LOOSE = { greenhouse: { x: 1070, y: 250, turn: 2.4 }, well: { x: 210, y: 500, turn: -1.9 }, kitchen: { x: 230, y: 250, turn: 1.3 }, archive: { x: 1060, y: 520, turn: -2.8 } };
const MOTIF = { greenhouse: '#3fbf7f', well: '#3f7fd6', kitchen: '#e0405a', archive: '#a566e0' };

// Each break is one ragged line from the middle to the rim, shared by the pieces either side of it.
const BREAKS = EDGES.slice(0, 4).map((a, i) => {
  const r = rng(40 + i);
  return Array.from({ length: 6 }, (_, k) => {
    const d = IN + (R - IN) * k / 5, off = k && k < 5 ? (k % 2 ? 1 : -1) * (7 + r() * 13) : 0;
    return [Math.cos(a) * d - Math.sin(a) * off, Math.sin(a) * d + Math.cos(a) * off];
  });
});

function outline(c, i) {
  const a = BREAKS[i], b = BREAKS[(i + 1) % 4];
  c.beginPath();
  for (const [x, y] of a) c.lineTo(x, y);
  c.arc(0, 0, R, EDGES[i], EDGES[i + 1]);
  for (const [x, y] of [...b].reverse()) c.lineTo(x, y);
  c.arc(0, 0, IN, EDGES[i + 1], EDGES[i], true);
  c.closePath();
}

const middle = place => {
  const i = SPAN[place], a = (EDGES[i] + EDGES[i + 1]) / 2;
  return { x: Math.cos(a) * (IN + R) / 2, y: Math.sin(a) * (IN + R) / 2 };
};
export const gapPoint = place => ({ x: CX + middle(place).x, y: CY + middle(place).y });
export const loosePoint = place => ({ x: LOOSE[place].x, y: LOOSE[place].y });

function glaze(c) {
  const g = c.createRadialGradient(-60, -80, 20, 0, 0, R * 1.2);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c3c8de');
  return g;
}

function motif(c, place) {
  const { x, y } = middle(place);
  c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = MOTIF[place]; c.lineWidth = 3; c.lineCap = 'round';
  if (place === 'greenhouse') { c.beginPath(); c.ellipse(-5, -3, 13, 7, .7, 0, 7); c.ellipse(9, 6, 11, 6, -.6, 0, 7); c.fill(); }
  if (place === 'well') { c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(13, 8, 0, 11); c.quadraticCurveTo(-13, 8, 0, -16); c.fill(); }
  if (place === 'kitchen') { c.beginPath(); c.moveTo(1, -17); c.quadraticCurveTo(17, 4, 0, 13); c.quadraticCurveTo(-15, 6, -5, -5); c.quadraticCurveTo(0, 0, 1, -17); c.fill(); }
  if (place === 'archive') for (let a = 0; a < 4; a++) { const s = a % 2 ? 9 : 15; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a * Math.PI / 2) * s, Math.sin(a * Math.PI / 2) * s); c.stroke(); }
  c.restore();
}

function piece(c, place, glow) {
  outline(c, SPAN[place]);
  c.save(); if (glow) { c.shadowColor = glow; c.shadowBlur = 24; }
  c.fillStyle = glaze(c); c.fill(); c.restore();
  c.strokeStyle = '#8d8fae'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = '#d6aa44'; c.lineWidth = 7;
  c.beginPath(); c.arc(0, 0, R - 7, EDGES[SPAN[place]] + .04, EDGES[SPAN[place] + 1] - .04); c.stroke();
  motif(c, place);
}

// The nest as it stands: the base, the pieces already set, and pencilled gaps for the rest. Also drawn, small, on
// the desk in the room.
export function drawNest(c, flags) {
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(6, 10, IN + 4, 0, 7); c.fill();
  c.fillStyle = glaze(c); c.beginPath(); c.arc(0, 0, IN, 0, 7); c.fill();
  c.strokeStyle = '#8d8fae'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = 'rgba(214,170,68,.7)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, IN - 20, 0, 7); c.stroke();
  for (const place of PLACES) {
    if (flags[`fitted-${place}`]) { piece(c, place); continue; }
    outline(c, SPAN[place]);
    c.save(); c.setLineDash([7, 9]); c.strokeStyle = 'rgba(230,235,255,.4)'; c.lineWidth = 2; c.stroke(); c.restore();
  }
}

export class MendScene extends CloseUp {
  constructor() { super(); this.held = null; this.wrong = 0; this.done = 0; this.sparks = []; }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    this.game.voice.play('study.mend.lesson');
  }

  loose() { const f = this.game.flags; return PLACES.filter(p => taken(f, p) && !f[`fitted-${p}`]); }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    const hit = this.loose().find(p => Math.hypot(x - LOOSE[p].x, y - LOOSE[p].y) < 90);
    if (hit) { this.held = hit; return this.game.sound.play('select'); }
    if (!this.held) return;
    const d = Math.hypot(x - CX, y - CY);
    if (d < IN - 20 || d > R + 30) return;
    let a = Math.atan2(y - CY, x - CX);
    if (a < EDGES[0]) a += Math.PI * 2;
    if (a < EDGES[SPAN[this.held]] || a > EDGES[SPAN[this.held] + 1]) { this.wrong = 1.6; return this.game.sound.play('powers-miss'); }
    this.game.flags[`fitted-${this.held}`] = true;
    this.held = null; this.wrong = 0;
    this.game.sound.play('shard');
    this.burst(x, y, 40);
    if (!PLACES.every(p => this.game.flags[`fitted-${p}`])) return;
    this.done = .001;
    this.game.mod.powers.learn('mend');
    this.game.mod.inventory.remove('porcelain');
    this.game.sound.play('mend');
    this.burst(CX, CY, 160);
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }

  burst(x, y, n) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 220; this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .6 + Math.random(), col: Object.values(MOTIF)[i % 4] }); }
  }

  update(dt) {
    this.t += dt;
    this.wrong = Math.max(0, this.wrong - dt);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (this.done && (this.done += dt) > 3.4) this.game.pop({ mend: true });
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(8,40,28,.82)'; roundRect(ctx, 90, 130, 1100, 480, 22); ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '34px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.done ? 'Mend' : this.game.line('ui.mend.title'), CX, 95);
    ctx.save(); ctx.translate(CX, CY);
    drawNest(ctx, this.game.flags);
    if (this.done) {                                       // the four gems, running round the mended rim
      const cols = Object.values(MOTIF);
      ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.globalAlpha = Math.min(1, this.done);
      cols.forEach((col, i) => { const a = this.t * 2 + i * Math.PI / 2; ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 22; ctx.beginPath(); ctx.arc(0, 0, R + 16, a, a + 1.2); ctx.stroke(); });
    }
    ctx.restore();
    for (const p of this.loose()) {
      const held = this.held === p, m = middle(p);
      const at = held && this.mx != null ? { x: this.mx, y: this.my, turn: 0 } : LOOSE[p];
      ctx.save(); ctx.translate(at.x, at.y); ctx.rotate(at.turn); ctx.translate(-m.x, -m.y);
      piece(ctx, p, held ? '#fff6c0' : null);
      ctx.restore();
    }
    for (const s of this.sparks) { ctx.globalAlpha = 1 - s.t / s.life; ctx.fillStyle = s.col; ctx.fillRect(s.x, s.y, 5, 5); }
    ctx.globalAlpha = 1;
    const missing = PLACES.filter(p => !taken(this.game.flags, p)).length;
    ctx.font = 'italic 26px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    if (!this.done) ctx.fillText(this.game.line(this.wrong ? 'ui.mend.wrong' : this.loose().length || !missing ? 'ui.mend.hint' : 'ui.mend.none'), CX, 660);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
