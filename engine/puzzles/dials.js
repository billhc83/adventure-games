// Puzzle: set the dials. Turn the short and the long hand, then pull the lever; it only goes at the right time.
// drawDial also paints the same clock face in a room. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { roundRect } from '../core/util.js';

const CX = 640, CY = 340, R = 220;
export const HOUR_KNOB = { x: 240, y: 340 }, MINUTE_KNOB = { x: 1040, y: 340 }, LEVER = { x: 640, y: 620 };

// A dial of radius r at (0,0), its hands pointing at the given numbers.
export function drawDial(c, r, hour, minute) {
  c.save(); c.lineCap = 'round';
  c.fillStyle = '#d9c796'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.strokeStyle = '#b8862c'; c.lineWidth = r * .09; c.stroke();
  c.strokeStyle = 'rgba(184,134,44,.6)'; c.lineWidth = r * .015; c.beginPath(); c.arc(0, 0, r * .66, 0, 7); c.stroke();
  c.fillStyle = '#20143c'; c.font = `bold ${r * .15}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) { const a = n * Math.PI / 6; c.fillText(n, Math.sin(a) * r * .79, -Math.cos(a) * r * .79); }
  for (const [n, len, width] of [[hour, .46, .085], [minute, .66, .045]]) {
    const a = n * Math.PI / 6;
    c.strokeStyle = '#20143c'; c.lineWidth = r * width; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(a) * r * len, -Math.cos(a) * r * len); c.stroke();
  }
  c.fillStyle = '#b8862c'; c.beginPath(); c.arc(0, 0, r * .07, 0, 7); c.fill();
  c.restore();
}

export class DialsScene extends CloseUp {
  // right  { hour, minute }: the numbers the short and long hands must point to
  // lines  line ids: lesson (read on opening and shown at the top), hint, wrong, done, hour, minute, lever
  constructor({ right, lines, onSolve, result = { solved: true }, sounds = {} }) {
    super();
    Object.assign(this, { right, words: lines, onSolve, result });
    this.sounds = { turn: 'lock-turn', wrong: 'lock-stuck', solved: 'gears', ...sounds };
    this.hour = 12; this.minute = 12; this.wrong = 0; this.done = 0;
  }
  onEnter() { this.wood = bakeWoodPanel(W, H); this.game.voice.play(this.words.lesson); }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    const on = k => Math.hypot(x - k.x, y - k.y) < 80;
    if (on(HOUR_KNOB)) { this.hour = this.hour % 12 + 1; this.wrong = 0; return this.game.sound.play(this.sounds.turn); }
    if (on(MINUTE_KNOB)) { this.minute = this.minute % 12 + 1; this.wrong = 0; return this.game.sound.play(this.sounds.turn); }
    if (!on(LEVER)) return;
    if (this.hour !== this.right.hour || this.minute !== this.right.minute) { this.wrong = 2.5; return this.game.sound.play(this.sounds.wrong); }
    this.done = .001;
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
  }

  update(dt) {
    this.t += dt;
    this.wrong = Math.max(0, this.wrong - dt);
    if (this.done && (this.done += dt) > 2) this.game.pop(this.result);
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.save(); ctx.translate(CX + (this.wrong > 2 ? Math.sin(this.t * 60) * 6 : 0), CY);
    drawDial(ctx, R, this.hour, this.minute);
    ctx.restore();
    ctx.textAlign = 'center'; ctx.font = 'italic 24px Georgia, serif'; ctx.fillStyle = '#ffe6a8';
    ctx.fillText(this.game.line(this.words.lesson), CX, 70);
    ctx.font = '24px Georgia, serif';
    for (const [k, len, width, label] of [[HOUR_KNOB, 34, 13, this.words.hour], [MINUTE_KNOB, 52, 7, this.words.minute]]) {
      ctx.fillStyle = '#b8862c'; ctx.beginPath(); ctx.arc(k.x, k.y, 70, 0, 7); ctx.fill();
      ctx.fillStyle = '#d9c796'; ctx.beginPath(); ctx.arc(k.x, k.y, 56, 0, 7); ctx.fill();
      ctx.strokeStyle = '#20143c'; ctx.lineWidth = width; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(k.x, k.y + len / 2); ctx.lineTo(k.x, k.y - len / 2); ctx.stroke();
      ctx.fillStyle = '#f6ead0'; ctx.fillText(this.game.line(label), k.x, k.y + 108);
    }
    ctx.fillStyle = 'rgba(20,12,36,.9)'; roundRect(ctx, LEVER.x - 90, LEVER.y - 30, 180, 60, 14); ctx.fill();
    ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f3e3b0'; ctx.fillText(this.game.line(this.words.lever), LEVER.x, LEVER.y + 8);
    ctx.font = 'italic 26px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.game.line(this.wrong ? this.words.wrong : this.done ? this.words.done : this.words.hint), CX, 690);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
