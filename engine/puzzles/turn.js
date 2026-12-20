// Puzzle: turn a disc round to one of N positions, then push it in. Only the push is judged: the right
// position seats it, a wrong one will not go (a small shake) and nothing is lost. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { roundRect } from '../core/util.js';

export const DISC = { x: 640, y: 340, r: 170 };
// Where to click: the middle of the disc pushes it in; a click left or right of it (or on an arrow) turns it.
export const PUSH = { x: DISC.x, y: DISC.y };
export const TURN_BACK = { x: DISC.x - 330, y: DISC.y }, TURN_ON = { x: DISC.x + 330, y: DISC.y };
const PUSH_R = DISC.r * .4, ARROW_R = 60;

const TAU = Math.PI * 2;
const mod = (n, m) => ((n % m) + m) % m;

// Default painters. Angle 0 is straight up; the disc's tab and the socket's notch both sit there before turning.
export function drawDisc(c, cx, cy, r, angle = 0) {
  c.save(); c.translate(cx, cy); c.rotate(angle);
  c.fillStyle = '#26202e'; c.strokeStyle = '#b79a4a'; c.lineWidth = 6;
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#26202e'; roundRect(c, -r * .12, -r - r * .14, r * .24, r * .2, 6); c.fill(); c.stroke();
  c.fillStyle = '#4a4058'; c.beginPath(); c.arc(0, 0, r * .55, 0, 7); c.fill();
  c.restore();
}
// `angle` is where the notch is (the answer's angle); a game's own painter may ignore it.
export function drawSocket(c, cx, cy, r, angle = 0) {
  c.save(); c.translate(cx, cy);
  c.fillStyle = '#5a4630'; c.beginPath(); c.arc(0, 0, r * 1.22, 0, 7); c.fill();
  c.fillStyle = '#120d18'; c.beginPath(); c.arc(0, 0, r * 1.04, 0, 7); c.fill();
  c.rotate(angle); c.fillStyle = '#120d18'; roundRect(c, -r * .15, -r - r * .17, r * .3, r * .26, 6); c.fill();
  c.restore();
}

export class TurnScene extends CloseUp {
  // positions  how many positions make a full turn (6)
  // start      the position the disc starts at, 0 to positions - 1
  // answer     the position it must be at when pushed
  // disc(ctx, angle, cx, cy, r) paints the disc turned by `angle`; socket(ctx, cx, cy, r, angle) paints what it fits into
  //            (the notch, by default, is at `angle`, the answer's angle)
  // onChange(game, position)  called after each turn, so the game can save where the disc is
  // lines      line ids: hint, wrong, done, lesson (optional, read on opening)
  constructor({ positions = 6, start = 0, answer = 0, disc = drawDisc, socket = drawSocket, onChange, lines, onSolve, result = { solved: true }, sounds = {} }) {
    super();
    Object.assign(this, { positions, answer, paint: disc, paintSocket: socket, onChange, words: lines, onSolve, result });
    this.sounds = { turn: 'lock-turn', wrong: 'lock-stuck', solved: 'gears', push: 'select', ...sounds };
    this.turns = mod(start, positions);      // counted without wrapping, so it eases the short way round
    this.shown = this.turns;
    this.wrong = 0; this.done = 0; this.pushed = 0;
  }
  get position() { return mod(this.turns, this.positions); }
  onEnter() { this.wood = bakeWoodPanel(W, H); if (this.words.lesson) this.game.voice.play(this.words.lesson); }

  turn(by) {
    this.turns += by; this.wrong = 0;
    this.game.sound.play(this.sounds.turn);
    this.onChange?.(this.game, this.position);
  }
  push() {
    this.pushed = .001;
    if (this.position !== this.answer) { this.wrong = 2.5; return this.game.sound.play(this.sounds.wrong); }
    this.done = .001;
    this.onSolve?.(this.game);
    this.game.sound.play(this.sounds.solved);
  }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    const d = Math.hypot(x - DISC.x, y - DISC.y);
    if (d < PUSH_R) return this.push();
    if (Math.hypot(x - TURN_BACK.x, y - TURN_BACK.y) < ARROW_R || (d < DISC.r + 30 && x < DISC.x)) return this.turn(-1);
    if (Math.hypot(x - TURN_ON.x, y - TURN_ON.y) < ARROW_R || (d < DISC.r + 30 && x >= DISC.x)) return this.turn(1);
  }
  onKey(k) {
    if (k === 'Escape' && !this.done) return this.close();
    if (this.done) return;
    if (k === 'ArrowLeft') this.turn(-1); else if (k === 'ArrowRight') this.turn(1); else if (k === 'Enter' || k === ' ') this.push();
  }

  update(dt) {
    this.t += dt;
    this.shown += (this.turns - this.shown) * Math.min(1, dt * 10);
    if (Math.abs(this.turns - this.shown) < .002) this.shown = this.turns;
    this.wrong = Math.max(0, this.wrong - dt);
    if (this.pushed && (this.pushed += dt) > .45 && !this.done) this.pushed = 0;
    if (this.done && (this.done += dt) > 2) this.game.pop(this.result);
  }

  draw(ctx) {
    const { x, y, r } = DISC, step = TAU / this.positions;
    ctx.drawImage(this.wood, 0, 0);
    this.paintSocket(ctx, x, y, r, this.answer * step);
    const sink = this.done ? 1 : this.pushed ? Math.sin(Math.min(1, this.pushed / .45) * Math.PI) * (this.wrong ? .3 : 1) : 0;
    const shake = this.wrong > 2 ? Math.sin(this.t * 60) * 6 : 0;
    const k = 1 - .06 * sink;
    ctx.save(); ctx.translate(shake, 0); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
    this.paint(ctx, this.shown * step, x, y, r);
    ctx.restore();
    ctx.fillStyle = 'rgba(20,12,36,.85)';
    for (const [a, dir] of [[TURN_BACK, -1], [TURN_ON, 1]]) {
      ctx.beginPath(); ctx.arc(a.x, a.y, ARROW_R, 0, 7); ctx.fill();
      ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#f3e3b0'; ctx.beginPath();
      ctx.moveTo(a.x + dir * 20, a.y); ctx.lineTo(a.x - dir * 12, a.y - 22); ctx.lineTo(a.x - dir * 12, a.y + 22); ctx.fill();
      ctx.fillStyle = 'rgba(20,12,36,.85)';
    }
    ctx.textAlign = 'center';
    if (this.words.lesson) { ctx.font = 'italic 24px Georgia, serif'; ctx.fillStyle = '#ffe6a8'; ctx.fillText(this.game.line(this.words.lesson), W / 2, 70); }
    ctx.font = 'italic 26px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.game.line(this.wrong ? this.words.wrong : this.done ? this.words.done : this.words.hint), W / 2, 650);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
