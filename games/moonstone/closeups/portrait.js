// Close-up: Lady Ottoline's portrait. She talks; a click moves to her next line. Her body is one picture and her
// head another, chosen by eyes, mouth and brows, then tilted and leaned here (art/characters/ottoline_build.py).
import { W, H } from '../../../engine/core/proj.js';
import { roundRect, wrapText } from '../../../engine/core/util.js';
import { bakeWoodPanel } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';

const PX = 420, PY = 70, PW = 440, PH = 470;

const EYES = [0, .28, .45, .7, 1];                 // how open each eye picture is; 0 is shut in a smile
const BROWS = [-.008, 0, .013];                    // how far the brows are lifted
const nearest = (list, v) => list.reduce((best, x, i) => Math.abs(x - v) < Math.abs(list[best] - v) ? i : best, 0);

// How she moves through each line. Each track is [seconds into the line, value] pairs:
// eye openness, brow lift, roll (head tilt, degrees), nod (chin down, degrees), near (0..1, leaning in).
const POSES = {
  'hall.ottoline.1': { eye: [[0, .28], [.3, .45], [1.2, .28], [3.7, .28], [4.2, 0], [5.8, 0], [6.3, .28]],
    brow: [[0, 0], [.3, .013], [1, 0], [1.6, .013], [2.6, 0], [4.2, -.008], [5.8, -.008], [6.4, 0]],
    roll: [[0, 0], [.8, 0], [1.5, 9], [2.4, 9], [3.2, 0]], nod: [[0, 0], [.2, -4], [.8, 0], [2.6, 0], [3.4, 11], [5.8, 12], [6.6, 0]],
    near: [[0, 0], [2.6, 0], [3.6, 1], [5.8, 1], [6.8, 0]] },
  'hall.ottoline.2': { eye: [[0, .28], [1.6, .28], [2, 0], [2.8, .28], [3.4, .45], [4.6, 0], [5.4, .28]],
    brow: [[0, 0], [.5, -.008], [2.4, -.008], [3, .013], [4, 0], [4.6, -.008], [6, 0]],
    roll: [[0, 0], [.6, -7], [2.2, -7], [3, 0]], nod: [[0, 0], [1, 6], [2.4, 0], [4, 0], [4.8, 9], [6.2, 0]],
    near: [[0, 0], [3.8, 0], [4.8, .8], [6, .8], [6.8, 0]] },
  'hall.ottoline.3': { eye: [[0, .45], [1.6, .28], [3, 0], [3.8, .45], [5.6, .28]],
    brow: [[0, .013], [1.6, 0], [2.8, .013], [3.6, 0], [5.4, .013], [6.4, 0]],
    roll: [[0, 0], [.7, 8], [2, 8], [2.6, -6], [4.2, -6], [5, 0]], nod: [[0, 0], [5.2, 0], [5.8, 8], [6.6, 0]],
    near: [[0, 0], [4.8, 0], [5.6, .6], [7, .6], [7.6, 0]] },
  'hall.ottoline.4': { eye: [[0, .28], [2.6, .45], [4.2, .45], [5, 0], [6.4, .28]],
    brow: [[0, 0], [1.2, .013], [2.4, 0], [4.4, .013], [5.4, 0]],
    roll: [[0, 0], [.8, -6], [2.6, -6], [3.4, 0], [4.6, 7], [6.4, 0]], nod: [[0, 0], [2.6, 7], [3.6, 0]],
    near: [[0, 0], [2.2, 0], [3, .5], [4.2, .5], [5, 0]] },
  'hall.ottoline.5': { eye: [[0, .28], [.8, 0], [3, 0], [3.6, .28], [5.6, .45], [6.4, 0]],
    brow: [[0, 0], [1, .013], [2.4, 0]], roll: [[0, 0], [1.2, 10], [4, 10], [5.2, 4], [7.4, 0]],
    nod: [[0, 0], [3, 4], [4, 0]], near: [[0, 0]] },
  'hall.ottoline.6': { eye: [[0, .45], [1, .45], [1.6, .28], [3, 0]], brow: [[0, 0], [.3, .013], [1.2, 0]],
    roll: [[0, 0], [1.6, -5], [4, -5], [4.8, 0]], nod: [[0, 0], [.4, 10], [.8, -2], [1.2, 6], [1.8, 0]], near: [[0, 0]] },
  'hall.ottoline.7': { eye: [[0, .28], [1.4, .45], [2.4, 0], [3.6, .28], [4.2, .45], [7.4, .45]],
    brow: [[0, 0], [.8, .013], [2.2, 0], [3.8, .013], [4.6, -.008], [5.4, .013], [7.6, .013]],
    roll: [[0, 0], [2, 7], [3.6, 7], [4.2, 0], [5.6, -9], [7.6, -9]], nod: [[0, 0], [4, 0], [4.5, 8], [5.4, -3], [6, 0]],
    near: [[0, 0], [5, 0], [6, .8], [7.6, .8]] },
  'hall.ottoline.8': { eye: [[0, .28], [2.8, .45], [3.8, 0], [4.8, .28], [6, .28], [6.6, 0], [8.4, 0], [9, .28]],
    brow: [[0, 0], [.6, .013], [2, 0], [2.8, .013], [4, 0], [6, -.008], [8.4, -.008], [9.1, 0]],
    roll: [[0, 0], [1.2, -5], [3, 0], [4, 6], [5.4, 0], [6.4, -8], [8.6, -8], [9.2, 0]],
    nod: [[0, 0], [2.2, -4], [3, 0], [6.2, 0], [7, 9], [8.6, 9], [9.2, 0]], near: [[0, 0]] },
  'hall.ottoline.again': { eye: [[0, .28], [1.4, 0], [2.2, .28], [3.2, 0], [4.4, .28]],
    brow: [[0, 0], [.6, -.008], [2, .013], [4, 0]], roll: [[0, 0], [1, -9], [3.4, -9], [4.6, 0]],
    nod: [[0, 0], [2.6, 0], [3.2, 8], [4.6, 0]], near: [[0, 0]] },
  'hall.ottoline.thanks': { eye: [[0, .28], [.6, .28], [.9, 1], [2.4, 1], [3, 0], [3.6, 0], [4, 1], [5.8, .7]],
    brow: [[0, 0], [.9, .013], [2.6, 0], [3.8, .013], [5.6, 0]], roll: [[0, 0], [1.8, 0], [2.6, 9], [3.6, 9], [4.2, -5], [5.6, 0]],
    nod: [[0, 0], [.5, 8], [1, -5], [1.6, 0]], near: [[0, 0], [1.4, 0], [2.2, .7], [3.4, .7], [4, 0]] },
  'hall.ottoline.tidy': { eye: [[0, .7], [1.6, .45], [3, .7], [5.6, .45], [6.6, 0], [7.4, .7]],
    brow: [[0, .013], [1.2, 0], [3.2, -.008], [4.4, 0], [6, .013], [7.4, 0]],
    roll: [[0, 0], [1.4, -7], [3, -7], [3.8, 0], [5.6, 8], [7.8, 8], [9, 0]],
    nod: [[0, 0], [1.6, 0], [2.2, 9], [2.8, 0]], near: [[0, 0], [5.4, 0], [6.4, .6], [8, .6], [9, 0]] },
  'hall.ottoline.tobin': { eye: [[0, .45], [1.6, .45], [2.2, .28], [3.1, 0], [4.1, 0], [4.7, .28]],
    brow: [[0, 0], [.4, .013], [1.6, .013], [2.1, 0], [3.1, -.008], [4.4, 0]],
    roll: [[0, 0], [.6, 8], [1.6, 8], [2.3, -6], [3.9, -6], [4.7, 0]],
    nod: [[0, 0], [2.5, 0], [2.9, 8], [3.3, 0], [3.7, 7], [4.3, 0]], near: [[0, 0], [.3, 0], [1, .7], [1.7, .7], [2.4, 0]] },
  'hall.ottoline.done': { eye: [[0, .7], [1, 1], [2, .7], [2.8, .28], [4, .28], [4.8, .7]],
    brow: [[0, 0], [1, .013], [2.4, -.008], [4.2, 0]], roll: [[0, 0], [2.6, 0], [3.2, -8], [4.4, -8], [5.2, 0]],
    nod: [[0, 0], [2.8, 6], [4.4, 0]], near: [[0, 0]] },
};

// The eased value of a track at time t.
function at(track, t) {
  if (t <= track[0][0]) return track[0][1];
  for (let i = 1; i < track.length; i++) {
    const [b, vb] = track[i], [a, va] = track[i - 1];
    if (t <= b) { const k = (t - a) / (b - a); return va + (vb - va) * k * k * (3 - 2 * k); }
  }
  return track[track.length - 1][1];
}

export class PortraitScene extends CloseUp {
  constructor(puppet, { thanks = false } = {}) {
    super(); this.puppet = puppet; this.thanks = thanks;
    this.roll = 0; this.nod = 0; this.near = 0; this.clock = 0;
  }

  onEnter() {
    const f = this.game.flags;
    this.lines = this.thanks ? ['hall.ottoline.thanks', 'hall.ottoline.tidy']
      : f.spectacles === 'done' ? ['hall.ottoline.done']
      : f.spectacles ? ['hall.ottoline.again']
      : [1, 2, 3, 4, 7, 5, 6, 8].map(n => `hall.ottoline.${n}`);
    if (f.tobinHeard && !f.ottolineTobin) this.lines.push('hall.ottoline.tobin');      // once met, she asks after them
    this.wood = bakeWoodPanel(W, H);
    this.say(0);
  }
  say(i) {
    const id = this.lines[i];
    this.i = i; this.text = this.game.line(id); this.shown = 0; this.clock = 0;
    if (id === 'hall.ottoline.2') this.game.flags.spectacles = 'asked';        // side quest A has started
    if (id === 'hall.ottoline.tobin') this.game.flags.ottolineTobin = true;
    this.game.voice.play(id);
  }
  onPointerDown(x, y) {
    if (this.inBack(x, y)) return this.close();
    if (this.shown < this.text.length) this.shown = this.text.length;
    else if (this.i + 1 < this.lines.length) this.say(this.i + 1);
    else this.close();
  }
  update(dt) {
    this.t += dt; this.clock += dt; this.shown = Math.min(this.text.length, this.shown + dt * 55);
    const pose = this.pose(), ease = 1 - Math.exp(-dt * 8);        // so one line flows into the next
    for (const k of ['roll', 'nod', 'near']) this[k] += (pose[k] - this[k]) * ease;
  }

  // How far into the line she is: by the recording while it can be heard, else by our own clock.
  get lineTime() { return this.game.voice.time() ?? this.clock; }
  get seeing() { return this.game.flags.spectacles === 'done'; }
  get wearing() { return this.seeing && !(this.lines[this.i] === 'hall.ottoline.thanks' && this.lineTime < .7); }

  // Where she should be at this moment.
  pose() {
    const id = this.lines[this.i], t = this.lineTime, keys = POSES[id];
    const takes = this.puppet.meta, levels = takes.mouth[id], step = Math.floor(t * takes.fps);
    const length = levels ? levels.length / takes.fps : this.text.length / 14;
    const rest = { eye: this.seeing ? .7 : .28, brow: 0, roll: Math.sin(this.t * .6) * 1.2, nod: 0, near: 0 };
    const pose = keys && t < length ? Object.fromEntries(Object.keys(rest).map(k => [k, at(keys[k], t)])) : rest;
    pose.mouth = levels ? +(levels[step] || 0) : t < length ? [0, 2, 1, 3][step % 4] : 0;   // no recording: just chatter
    if (this.t % 3.7 > 3.55) pose.eye = 0;                                                  // blink
    return pose;
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(ctx, PX - 30, PY - 16, PW + 60, PH + 60, 10); ctx.fill();
    ctx.fillStyle = '#b08a2e'; roundRect(ctx, PX - 34, PY - 34, PW + 68, PH + 68, 12); ctx.fill();
    ctx.strokeStyle = '#f0d474'; ctx.lineWidth = 4; ctx.strokeRect(PX - 12, PY - 12, PW + 24, PH + 24);
    ctx.save(); ctx.beginPath(); ctx.rect(PX, PY, PW, PH); ctx.clip();
    this.drawLady(ctx);
    ctx.restore();

    const bx = 140, by = 596, bw = W - 280;
    ctx.fillStyle = 'rgba(14,9,28,.94)'; roundRect(ctx, bx, by, bw, 100, 14); ctx.fill();
    ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '26px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    wrapText(ctx, this.text.slice(0, Math.floor(this.shown)), bw - 60).forEach((l, i) => ctx.fillText(l, bx + 30, by + 42 + i * 34));
    if (this.shown >= this.text.length && Math.sin(this.t * 6) > 0) { ctx.fillStyle = '#b79a4a'; ctx.fillText('▾', bx + bw - 36, by + 82); }
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }

  // Her body, then her head turned about the neck, on a painted night sky.
  drawLady(ctx) {
    const cx = PX + PW / 2;
    const bg = ctx.createRadialGradient(cx, PY + 180, 40, cx, PY + 220, 380);
    bg.addColorStop(0, '#46608f'); bg.addColorStop(1, '#141c36'); ctx.fillStyle = bg; ctx.fillRect(PX, PY, PW, PH);
    ctx.fillStyle = '#d6aa44'; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 7 : 16; ctx.lineTo(PX + 52 + Math.cos(a) * r, PY + 52 + Math.sin(a) * r); }
    ctx.fill();
    ctx.beginPath(); ctx.arc(PX + 388, PY + 56, 22, -1.2, 2.5); ctx.arc(PX + 378, PY + 49, 19, 2.15, -.85, true); ctx.fill();

    const { meta, imgs } = this.puppet, { cell, neck: [nx, ny] } = meta, pose = this.pose();
    ctx.drawImage(imgs.body, PX, PY);
    const i = (nearest(BROWS, pose.brow) * EYES.length + nearest(EYES, this.seeing ? pose.eye : Math.min(pose.eye, .45))) * 4 + pose.mouth;
    const breath = Math.sin(this.t * 2.2) * 1.6;
    ctx.save();
    ctx.translate(PX + nx, PY + ny + this.near * 7 + this.nod * 1.2 + breath);
    ctx.rotate(this.roll * Math.PI / 180);
    ctx.scale(1 + this.near * .07, 1 + this.near * .07);
    ctx.drawImage(imgs[this.wearing ? 'specs' : 'plain'], i % cell.cols * cell.w, Math.floor(i / cell.cols) * cell.h, cell.w, cell.h,
      cell.x - nx, cell.y - ny, cell.w, cell.h);
    ctx.restore();

    const flash = this.lines[this.i] === 'hall.ottoline.thanks' ? (this.lineTime - .7) / .6 : -1;     // the spectacles go on
    if (flash >= 0 && flash < 1) {
      ctx.fillStyle = `rgba(255,236,170,${1 - flash})`;
      for (const [x, y] of [[-70, 190], [68, 182], [-20, 160], [34, 232], [-52, 238]]) {
        const r = 4 + 9 * Math.sin(flash * Math.PI);
        ctx.beginPath(); ctx.moveTo(cx + x, PY + y - r); ctx.quadraticCurveTo(cx + x, PY + y, cx + x + r, PY + y);
        ctx.quadraticCurveTo(cx + x, PY + y, cx + x, PY + y + r); ctx.quadraticCurveTo(cx + x, PY + y, cx + x - r, PY + y);
        ctx.quadraticCurveTo(cx + x, PY + y, cx + x, PY + y - r); ctx.fill();
      }
    }
  }
}
