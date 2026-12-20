// Puzzle: pour between measured vessels until one holds exactly the goal amount. Pick a move (fill, pour, empty), then touch
// the vessel(s). Pouring is the engine's own rule (`pourOf`); the game never gives amounts. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { roundRect, inBox } from '../core/util.js';

const BASE = 520, UNIT_MAX = 330, TUB_W = 150, GAP = 70;
const MOVES = ['fill', 'pour', 'empty'];
const LABELS = { fill: 'Fill', pour: 'Pour', empty: 'Empty', reset: 'Reset' };
// Pouring `from` into `to`: until the target is full or the source is empty. Returns the new amounts (a copy).
export function pourOf(amounts, caps, from, to) {
  const out = amounts.slice(), n = Math.min(out[from], caps[to] - out[to]);
  out[from] -= n; out[to] += n;
  return out;
}
// Where the buttons are: the moves, then Reset, in a row along the bottom.
export const buttonBox = i => ({ x: W / 2 - 4 * 130 + i * 260 + 20, y: 590, w: 200, h: 56 });
export const moveButton = name => buttonBox([...MOVES, 'reset'].indexOf(name));
// The middle of vessel `i` of `n` (touch anywhere in its tub).
export const vesselSpot = (i, n) => ({ x: Math.round(W / 2 - (n - 1) * (TUB_W + GAP) / 2 + i * (TUB_W + GAP)), y: BASE - 120 });

export class VesselsScene extends CloseUp {
  // vessels   [{ id, cap, amount }]: capacity and the amount in it now, in whole units (the game saves it through onChange)
  // start     the amounts Reset returns to (default: the amounts given in vessels)
  // goal      { vessel, amount }; showMark draws a mark at that notch
  // fill, pour, empty   (game) => true/false: whether that move is turned on (default on); an off move speaks lines.locked
  // counter   show how many moves have been made; moves = the count to begin with
  // vessel(ctx, id, cx, cy, w, h, fraction) paints a vessel round (cx, cy) (default: a plain tub); fraction is how full
  // onChange(game, amounts)   after every move and Reset
  // lines     line ids: hint, locked, done; optional: fill, pour, empty, reset (button labels), moves (counter, uses {n})
  constructor({ vessels, start = null, goal, showMark = false, fill = () => true, pour = () => true, empty = () => true, counter = false, moves = 0,
    vessel = null, onChange = null, lines, onSolve, result = { solved: true }, sounds = {} }) {
    super();
    this.vessels = vessels.map(v => ({ id: v.id, cap: v.cap }));
    this.amounts = vessels.map(v => v.amount ?? 0);
    this.start = start ? start.slice() : this.amounts.slice();
    Object.assign(this, { goal, showMark, allowed: { fill, pour, empty }, counter, moves, painter: vessel, onChange, words: lines, onSolve, result });
    this.sounds = { fill: 'select', pour: 'select', empty: 'select', locked: 'lock-stuck', solved: 'learn', ...sounds };
    this.mode = null; this.from = -1; this.msg = ''; this.done = false; this.wait = 0;
  }
  onEnter() { this.wood = bakeWoodPanel(W, H); this.msg = this.say(this.words.hint); }
  say(id) { return id ? this.game.line(id) : ''; }
  label(name) { return this.words[name] ? this.game.line(this.words[name]) : LABELS[name]; }
  goalIndex() { return this.vessels.findIndex(v => v.id === this.goal.vessel); }
  get caps() { return this.vessels.map(v => v.cap); }

  vesselAt(x, y) {
    const n = this.vessels.length, top = BASE - Math.max(...this.caps) * this.unit() - 30;
    return this.vessels.findIndex((_, i) => Math.abs(vesselSpot(i, n).x - x) < TUB_W / 2 + 20 && y >= top && y <= BASE + 20);
  }
  unit() { return Math.min(UNIT_MAX / Math.max(...this.caps), 60); }

  change(amounts) {
    this.amounts = amounts; this.moves++;
    this.onChange?.(this.game, amounts.slice());
    if (amounts[this.goalIndex()] !== this.goal.amount) return;
    this.done = true; this.wait = 1.8; this.msg = this.say(this.words.done);
    this.onSolve?.(this.game); this.game.sound.play(this.sounds.solved);
  }
  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    for (const name of [...MOVES, 'reset']) {
      if (!inBox(moveButton(name), x, y, this.game.slop)) continue;
      this.from = -1;
      if (name === 'reset') {
        this.amounts = this.start.slice(); this.moves = 0; this.mode = null; this.msg = this.say(this.words.hint);
        this.onChange?.(this.game, this.amounts.slice()); return this.game.sound.play(this.sounds.empty);
      }
      if (!this.allowed[name](this.game)) { this.mode = null; this.msg = this.say(this.words.locked); return this.game.sound.play(this.sounds.locked); }
      this.mode = name; this.msg = ''; return;
    }
    const i = this.vesselAt(x, y);
    if (i < 0 || !this.mode) return;
    if (this.mode === 'fill') { this.game.sound.play(this.sounds.fill); return this.change(this.amounts.map((a, k) => k === i ? this.vessels[i].cap : a)); }
    if (this.mode === 'empty') { this.game.sound.play(this.sounds.empty); return this.change(this.amounts.map((a, k) => k === i ? 0 : a)); }
    if (this.from < 0) { if (this.amounts[i] > 0) this.from = i; return; }       // pour: the source, then the target
    const from = this.from; this.from = -1;
    if (from === i) return;
    this.game.sound.play(this.sounds.pour);
    this.change(pourOf(this.amounts, this.caps, from, i));
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }
  update(dt) {
    this.t += dt;
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.game.pop(this.result);
  }

  tub(ctx, i, cx) {
    const v = this.vessels[i], u = this.unit(), h = v.cap * u, w = TUB_W, f = this.amounts[i] / v.cap, y0 = BASE - h;
    if (this.painter) this.painter(ctx, v.id, cx, BASE - h / 2, w, h, f);
    else {
      ctx.fillStyle = 'rgba(230,240,255,.12)'; roundRect(ctx, cx - w / 2, y0, w, h, 10); ctx.fill();
      ctx.fillStyle = 'rgba(70,140,220,.85)'; ctx.fillRect(cx - w / 2 + 4, BASE - h * f, w - 8, h * f - 3);
      ctx.strokeStyle = '#d8e4f4'; ctx.lineWidth = 4; roundRect(ctx, cx - w / 2, y0, w, h, 10); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;                       // a notch for each unit
    for (let k = 1; k < v.cap; k++) { ctx.beginPath(); ctx.moveTo(cx + w / 2 - 22, BASE - k * u); ctx.lineTo(cx + w / 2, BASE - k * u); ctx.stroke(); }
    if (this.showMark && i === this.goalIndex()) {
      const y = BASE - this.goal.amount * u;
      ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - w / 2 - 14, y); ctx.lineTo(cx + w / 2 + 14, y); ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.font = '26px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(`${this.amounts[i]} / ${v.cap}`, cx, BASE + 38); ctx.textAlign = 'left';
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(16,8,34,.8)'; roundRect(ctx, 90, 110, 1100, 480, 22); ctx.fill();
    const n = this.vessels.length;
    this.vessels.forEach((_, i) => {
      const { x } = vesselSpot(i, n);
      if (i === this.from) { ctx.fillStyle = 'rgba(216,168,255,.25)'; roundRect(ctx, x - TUB_W / 2 - 14, 130, TUB_W + 28, BASE - 100, 14); ctx.fill(); }
      this.tub(ctx, i, x);
    });
    for (const name of [...MOVES, 'reset']) {
      const b = moveButton(name), on = this.mode === name, off = name !== 'reset' && !this.allowed[name](this.game);
      ctx.fillStyle = on ? '#5a3f86' : '#32214c'; roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
      ctx.strokeStyle = on ? '#d8a8ff' : '#8a6ab8'; ctx.lineWidth = on ? 4 : 2; ctx.stroke();
      ctx.font = '26px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = off ? '#8a7f96' : '#f6ead0'; ctx.fillText(this.label(name), b.x + b.w / 2, b.y + 37);
    }
    ctx.font = 'italic 28px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    if (this.msg) ctx.fillText(this.msg, W / 2, 660);
    if (this.counter) { ctx.textAlign = 'right'; ctx.font = '24px Georgia, serif'; ctx.fillText(this.words.moves ? this.game.line(this.words.moves, { n: this.moves }) : String(this.moves), W - 110, 150); }
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
