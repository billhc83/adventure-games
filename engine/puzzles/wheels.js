// Puzzle: linked wheels. Each wheel raises more than one needle, and a needle pushed past the top falls back to
// nothing. Set every needle to its mark. PlateScene is the plate that shows the marks. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { roundRect } from '../core/util.js';

const DIAL_Y = 290, WHEEL_Y = 540, R = 120;
// The middle of each of `n` dials, and where the wheel under it is.
const columns = n => Array.from({ length: n }, (_, i) => W / 2 + (i - (n - 1) / 2) * Math.min(320, 960 / (n - 1 || 1)));
export const wheelSpots = n => columns(n).map(x => ({ x, y: WHEEL_Y }));
const angle = (v, top) => (150 + v * 240 / top) * Math.PI / 180;       // nought low on the left, the top low on the right

function dial(ctx, x, y, r, value, mark, top) {
  ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.arc(x, y, r + 14, 0, 7); ctx.fill();
  ctx.fillStyle = '#f1e2b8'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${Math.round(r * .22)}px Georgia, serif`;
  for (let v = 0; v <= top; v++) {
    const a = angle(v, top), marked = v === mark;
    ctx.fillStyle = marked ? '#b3261e' : '#4a3320';
    ctx.fillText(v, x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .72);
    if (!marked) continue;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * .93, y + Math.sin(a) * r * .93, r * .07, 0, 7); ctx.fill();
  }
  if (value != null) {
    const a = angle(value, top);
    ctx.strokeStyle = '#1d1a24'; ctx.lineWidth = r * .06; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55); ctx.stroke();
  }
  ctx.fillStyle = '#4a3320'; ctx.beginPath(); ctx.arc(x, y, r * .08, 0, 7); ctx.fill();
  ctx.textBaseline = 'alphabetic';
}

export class PlateScene extends CloseUp {
  // marks  the number each needle should stand at; title and voice are line ids
  constructor({ marks, title, voice = null, top = 4, sounds = {} }) {
    super();
    Object.assign(this, { marks, title, voiceLine: voice, max: top });
    this.sounds = { open: 'paper', ...sounds };
  }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    this.game.sound.play(this.sounds.open);
    if (this.voiceLine) this.game.voice.play(this.voiceLine);
  }
  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; roundRect(ctx, 150, 154, 1000, 460, 20); ctx.fill();
    ctx.fillStyle = '#a8802f'; roundRect(ctx, 140, 140, 1000, 460, 20); ctx.fill();
    ctx.strokeStyle = '#e6c66a'; ctx.lineWidth = 6; roundRect(ctx, 156, 156, 968, 428, 14); ctx.stroke();
    ctx.fillStyle = '#2b1b10'; ctx.textAlign = 'center';
    ctx.font = 'italic 40px Georgia, serif'; ctx.fillText(this.game.line(this.title), W / 2, 228);
    const xs = columns(this.marks.length);
    this.marks.forEach((mark, i) => dial(ctx, xs[i], 392, 105, null, mark, this.max));
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}

export class WheelsScene extends CloseUp {
  // values  where the needles stand now; the array is changed in place, so a room can keep it
  // marks   where they should stand; wheels[i] lists the needles wheel i raises
  // lines   line ids: hint, done
  constructor({ values, marks, wheels, lines, top = 4, onSolve, result = { solved: true }, sounds = {} }) {
    super();
    Object.assign(this, { values, marks, wheels, words: lines, max: top, onSolve, result });
    this.sounds = { turn: 'lock-turn', solved: 'steam', ...sounds };
    this.xs = columns(values.length); this.spots = wheelSpots(wheels.length);
    this.shown = [...values]; this.turn = wheels.map(() => 0); this.done = false; this.sparks = [];
  }
  onEnter() { this.wood = bakeWoodPanel(W, H); }
  get right() { return this.values.every((v, i) => v === this.marks[i]); }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    const i = this.spots.findIndex(w => Math.hypot(x - w.x, y - w.y) < 92);
    if (i < 0) return;
    this.turn[i] += 1;
    for (const n of this.wheels[i]) this.values[n] = (this.values[n] + 1) % (this.max + 1);
    this.game.sound.play(this.sounds.turn);
    if (!this.right) return;
    this.done = true; this.wait = 2.4;
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
    for (const gx of this.xs) this.burst(gx, DIAL_Y, 36);
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }

  burst(x, y, n) {
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 170; this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, t: 0, life: .8 + Math.random() }); }
  }
  update(dt) {
    this.t += dt;
    this.shown = this.shown.map((v, i) => v + (this.values[i] - v) * Math.min(1, dt * 10));
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (this.done && (this.wait -= dt) <= 0) this.game.pop(this.result);
  }

  draw(ctx) {
    const XS = this.xs;
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(20,10,6,.6)'; roundRect(ctx, XS[0] - 180, 110, XS[XS.length - 1] - XS[0] + 360, 530, 24); ctx.fill();
    ctx.lineCap = 'round';
    this.wheels.forEach((needles, i) => {                   // the pipes show which needles each wheel feeds
      for (const n of needles) {
        ctx.strokeStyle = '#8a4a22'; ctx.lineWidth = 16; ctx.beginPath();
        ctx.moveTo(XS[i], WHEEL_Y); ctx.bezierCurveTo(XS[i], WHEEL_Y - 90, XS[n], DIAL_Y + 190, XS[n] + (n === i ? -16 : 16), DIAL_Y + R);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,190,130,.45)'; ctx.lineWidth = 3; ctx.stroke();
      }
    });
    this.shown.forEach((v, i) => dial(ctx, XS[i], DIAL_Y, R, v, null, this.max));
    this.spots.forEach(({ x, y }, i) => {
      const hot = !this.done && this.mx != null && Math.hypot(this.mx - x, this.my - y) < 92;
      ctx.save(); ctx.translate(x, y); ctx.rotate(this.turn[i] * Math.PI / 3);
      ctx.strokeStyle = hot ? '#e8433a' : '#b3261e'; ctx.lineWidth = 16;
      ctx.beginPath(); ctx.arc(0, 0, 66, 0, 7); ctx.stroke();
      ctx.lineWidth = 9;
      for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 62, -Math.sin(a) * 62); ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62); ctx.stroke(); }
      ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill();
      ctx.restore();
    });
    for (const s of this.sparks) { ctx.fillStyle = `rgba(235,240,255,${.7 * (1 - s.t / s.life)})`; ctx.beginPath(); ctx.arc(s.x, s.y, 5 + s.t * 14, 0, 7); ctx.fill(); }
    ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.game.line(this.done ? this.words.done : this.words.hint), W / 2, 690);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
