// Puzzle: fit the broken pieces back. A round thing broken into pieces of different widths with ragged edges: touch a
// loose piece, then the gap it fits. drawRing also paints it, as it stands, in a room. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { roundRect, rng } from '../core/util.js';

const R = 200, IN = 82, CX = 640, CY = 385;

// The shape of one broken ring.
// edges   where the breaks are, in degrees, clockwise from the top: one more than there are pieces, the last a full
//         turn past the first
// pieces  in the same order: { id, color, loose: { x, y, turn }, motif(c) }. motif draws round (0,0), in `color`.
export function brokenRing({ edges, pieces }) {
  const angles = edges.map(d => d * Math.PI / 180);
  // Each break is one ragged line from the middle to the rim, shared by the pieces either side of it.
  const breaks = angles.slice(0, pieces.length).map((a, i) => {
    const r = rng(40 + i);
    return Array.from({ length: 6 }, (_, k) => {
      const d = IN + (R - IN) * k / 5, off = k && k < 5 ? (k % 2 ? 1 : -1) * (7 + r() * 13) : 0;
      return [Math.cos(a) * d - Math.sin(a) * off, Math.sin(a) * d + Math.cos(a) * off];
    });
  });
  const ids = pieces.map(p => p.id);
  const get = id => pieces[ids.indexOf(id)];
  const span = id => [angles[ids.indexOf(id)], angles[ids.indexOf(id) + 1]];
  const middle = id => {
    const [from, to] = span(id), a = (from + to) / 2;
    return { x: Math.cos(a) * (IN + R) / 2, y: Math.sin(a) * (IN + R) / 2 };
  };
  const outline = (c, id) => {
    const i = ids.indexOf(id), a = breaks[i], b = breaks[(i + 1) % pieces.length];
    c.beginPath();
    for (const [x, y] of a) c.lineTo(x, y);
    c.arc(0, 0, R, angles[i], angles[i + 1]);
    for (const [x, y] of [...b].reverse()) c.lineTo(x, y);
    c.arc(0, 0, IN, angles[i + 1], angles[i], true);
    c.closePath();
  };
  return {
    ids, get, span, middle, outline, start: angles[0],
    gapPoint: id => ({ x: CX + middle(id).x, y: CY + middle(id).y }),
    loosePoint: id => ({ x: get(id).loose.x, y: get(id).loose.y }),
  };
}

function glaze(c) {
  const g = c.createRadialGradient(-60, -80, 20, 0, 0, R * 1.2);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c3c8de');
  return g;
}

function piece(c, ring, id, glow) {
  const [from, to] = ring.span(id);
  ring.outline(c, id);
  c.save(); if (glow) { c.shadowColor = glow; c.shadowBlur = 24; }
  c.fillStyle = glaze(c); c.fill(); c.restore();
  c.strokeStyle = '#8d8fae'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = '#d6aa44'; c.lineWidth = 7;
  c.beginPath(); c.arc(0, 0, R - 7, from + .04, to - .04); c.stroke();
  const { x, y } = ring.middle(id), { color, motif } = ring.get(id);
  c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = color; c.lineWidth = 3; c.lineCap = 'round';
  motif?.(c);
  c.restore();
}

// The thing as it stands: the base, the pieces already set, and pencilled gaps for the rest.
export function drawRing(c, ring, fitted) {
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(6, 10, IN + 4, 0, 7); c.fill();
  c.fillStyle = glaze(c); c.beginPath(); c.arc(0, 0, IN, 0, 7); c.fill();
  c.strokeStyle = '#8d8fae'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = 'rgba(214,170,68,.7)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, IN - 20, 0, 7); c.stroke();
  for (const id of ring.ids) {
    if (fitted(id)) { piece(c, ring, id); continue; }
    ring.outline(c, id);
    c.save(); c.setLineDash([7, 9]); c.strokeStyle = 'rgba(230,235,255,.4)'; c.lineWidth = 2; c.stroke(); c.restore();
  }
}

export class FitScene extends CloseUp {
  // ring     from brokenRing
  // have     (flags, id): the player has found this piece. What is set is kept in flags `fitted-<id>`.
  // lines    line ids: title, hint, wrong, none (nothing in hand but pieces still to find), done, lesson (optional)
  constructor({ ring, have = () => true, lines, onSolve, result = { solved: true }, sounds = {} }) {
    super();
    Object.assign(this, { ring, have, words: lines, onSolve, result });
    this.sounds = { take: 'select', wrong: 'lock-stuck', fit: 'select', solved: 'learn', ...sounds };
    this.held = null; this.wrong = 0; this.done = 0; this.sparks = [];
  }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    if (this.words.lesson) this.game.voice.play(this.words.lesson);
  }

  fitted(id) { return this.game.flags[`fitted-${id}`]; }
  loose() { return this.ring.ids.filter(id => this.have(this.game.flags, id) && !this.fitted(id)); }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    const hit = this.loose().find(p => { const at = this.ring.get(p).loose; return Math.hypot(x - at.x, y - at.y) < 90; });
    if (hit) { this.held = hit; return this.game.sound.play(this.sounds.take); }
    if (!this.held) return;
    const d = Math.hypot(x - CX, y - CY);
    if (d < IN - 20 || d > R + 30) return;
    let a = Math.atan2(y - CY, x - CX);
    if (a < this.ring.start) a += Math.PI * 2;
    const [from, to] = this.ring.span(this.held);
    if (a < from || a > to) { this.wrong = 1.6; return this.game.sound.play(this.sounds.wrong); }
    this.game.flags[`fitted-${this.held}`] = true;
    this.held = null; this.wrong = 0;
    this.game.sound.play(this.sounds.fit);
    this.burst(x, y, 40);
    if (!this.ring.ids.every(p => this.fitted(p))) return;
    this.done = .001;
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
    this.burst(CX, CY, 160);
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }

  get colorList() { return this.ring.ids.map(id => this.ring.get(id).color); }
  burst(x, y, n) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 220; this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .6 + Math.random(), col: this.colorList[i % this.colorList.length] }); }
  }

  update(dt) {
    this.t += dt;
    this.wrong = Math.max(0, this.wrong - dt);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (this.done && (this.done += dt) > 3.4) this.game.pop(this.result);
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(8,40,28,.82)'; roundRect(ctx, 90, 130, 1100, 480, 22); ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '34px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.game.line(this.done ? this.words.done : this.words.title), CX, 95);
    ctx.save(); ctx.translate(CX, CY);
    drawRing(ctx, this.ring, id => this.fitted(id));
    if (this.done) {                                       // the four gems, running round the mended rim
      const cols = this.colorList, step = Math.PI * 2 / cols.length;
      ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.globalAlpha = Math.min(1, this.done);
      cols.forEach((col, i) => { const a = this.t * 2 + i * step; ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 22; ctx.beginPath(); ctx.arc(0, 0, R + 16, a, a + 1.2); ctx.stroke(); });
    }
    ctx.restore();
    for (const p of this.loose()) {
      const held = this.held === p, m = this.ring.middle(p);
      const at = held && this.mx != null ? { x: this.mx, y: this.my, turn: 0 } : this.ring.get(p).loose;
      ctx.save(); ctx.translate(at.x, at.y); ctx.rotate(at.turn); ctx.translate(-m.x, -m.y);
      piece(ctx, this.ring, p, held ? '#fff6c0' : null);
      ctx.restore();
    }
    for (const s of this.sparks) { ctx.globalAlpha = 1 - s.t / s.life; ctx.fillStyle = s.col; ctx.fillRect(s.x, s.y, 5, 5); }
    ctx.globalAlpha = 1;
    const missing = this.ring.ids.filter(p => !this.have(this.game.flags, p)).length;
    ctx.font = 'italic 26px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    if (!this.done) ctx.fillText(this.game.line(this.wrong ? this.words.wrong : this.loose().length || !missing ? this.words.hint : this.words.none), CX, 660);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
