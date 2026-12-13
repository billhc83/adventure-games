// Narrated stills: the camera pans and zooms over a picture while lines are read.
// shots = [{ line, to: [x, y, zoom], image?, from? }]. A shot without an image uses the cutscene's main one; a new picture
// fades in over the last, starting at the shot's `from`, or from the whole of it.
// A shot may also say where it starts (`from`). With a `title`, the last shot shows it and waits for a click.
// `sound` is played once as the cutscene opens, and `result` is handed to the scene underneath when it closes.
// x and y are the point looked at, 0..1 across the picture; zoom 1 shows all of it.
// Each shot moves from where the last one ended. The first starts at `from`.
import { W, H } from './proj.js';
import { clamp, easeInOut, lerp, roundRect, wrapText } from './util.js';

const PAUSE = 1.2, FADE = 0.8;
const TRAVEL = 0.65;                          // the camera arrives this far through a shot, then rests

export class Cutscene {
  constructor({ image, shots, ambient = null, from = [.5, .5, 1], skipLabel = 'Skip', title = null, sound = null, result = {} }) {
    this.title = title; this.sound = sound; this.result = result;
    this.ambient = ambient;
    this.image = image; this.main = image; this.under = null; this.shots = shots; this.from = from; this.skipLabel = skipLabel;
    this.index = -1;
    this.t = 0; this.shotT = 0; this.leaving = null;
    this.skip = { x: W - 154, y: 24, w: 130, h: 48 };
  }
  inSkip(x, y) { const b = this.skip; return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }

  onShow() { this.open(); }                 // reached by a click, so sound is already allowed
  onEnter() { this.open(); }                // the same, when pushed over a room
  open() { if (this.sound) this.game.sound.play(this.sound); this.advance(); }
  get waiting() { return !!this.title && this.index === this.shots.length - 1; }

  show(i) {
    if (i >= this.shots.length) return this.leave();
    this.index = i; this.shotT = 0;
    const { line, image, from } = this.shots[i], next = image || this.main;
    if (next !== this.image) {
      if (i) this.under = { image: this.image, at: this.from };
      this.from = from || (i ? [.5, .5, 1] : this.from);
      this.image = next;
    } else this.under = null;
    this.text = this.game.line(line);
    this.dur = (this.game.voice.seconds(line) ?? this.text.length / 14) + PAUSE;
    this.game.voice.play(line);
  }
  leave() { if (this.leaving === null) { this.leaving = 0; this.game.voice.stop(); } }
  advance() {
    if (this.leaving !== null) return;
    this.from = this.camera();                // from wherever it is now, so a click never makes the picture jump
    this.show(this.index + 1);
  }

  onPointerDown(x, y) { if (this.inSkip(x, y)) this.leave(); else this.advance(); }
  onKey(k) { if (k === 'Escape') this.leave(); else if (k === ' ' || k === 'Enter') this.advance(); }

  update(dt) {
    this.t += dt;
    this.game.sound.loop('ambient', this.ambient);
    if (this.leaving !== null) {
      this.leaving += dt;
      if (this.leaving >= FADE && !this.done) { this.done = true; this.game.pop(this.result, { fade: true }); }
      return;
    }
    this.shotT += dt;
    if (this.shotT >= this.dur && !this.waiting) this.advance();
  }

  camera() {
    if (this.index < 0) return this.from;     // not started yet
    const p = easeInOut(clamp(this.shotT / (this.dur * TRAVEL), 0, 1)), to = this.shots[this.index].to;
    return this.from.map((v, i) => lerp(v, to[i], p));
  }

  picture(ctx, img, [cx, cy, zoom]) {
    const fit = Math.max(W / img.width, H / img.height) * zoom, sw = W / fit, sh = H / fit;
    const sx = clamp(cx * img.width - sw / 2, 0, img.width - sw), sy = clamp(cy * img.height - sh / 2, 0, img.height - sh);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  }

  draw(ctx) {
    const shown = this.under ? clamp(this.shotT / FADE, 0, 1) : 1;
    if (shown < 1) this.picture(ctx, this.under.image, this.under.at);
    ctx.save(); ctx.globalAlpha = shown; this.picture(ctx, this.image, this.camera()); ctx.restore();

    ctx.textAlign = 'center';
    ctx.font = '26px Georgia, serif';
    const lines = wrapText(ctx, this.text, W - 340), bh = 36 + lines.length * 34, by = H - bh - 24;
    ctx.fillStyle = 'rgba(14,9,28,.82)'; roundRect(ctx, 140, by, W - 280, bh, 14); ctx.fill();
    ctx.fillStyle = '#f6ead0'; lines.forEach((l, i) => ctx.fillText(l, W / 2, by + 41 + i * 34));
    if (this.waiting) {
      ctx.save(); ctx.globalAlpha = clamp((this.shotT - FADE) / FADE, 0, 1);
      ctx.font = '54px Georgia, serif'; ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 14;
      ctx.fillStyle = '#ffe6a8'; ctx.fillText(this.title, W / 2, 90);
      ctx.restore();
    }
    const b = this.skip;
    ctx.fillStyle = 'rgba(20,12,36,.75)'; roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.font = '22px Georgia, serif'; ctx.fillStyle = '#f3e3b0'; ctx.fillText(this.skipLabel + '  ›', b.x + b.w / 2, b.y + 31);
    ctx.textAlign = 'left';
    if (this.leaving !== null) { ctx.fillStyle = `rgba(0,0,0,${clamp(this.leaving / FADE, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
  }
}
