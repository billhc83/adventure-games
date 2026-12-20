// Puzzle: lay things in, bottom first. Once all are in, the order is tried: if it is wrong, whoever is trying it
// says how it feels (by what ended up on top) and the things come out again. See docs/toolbox.md.
import { W, H } from '../core/proj.js';
import { bakeWoodPanel } from '../core/textures.js';
import { CloseUp } from '../core/closeup.js';
import { stamp } from '../core/props.js';
import { roundRect } from '../core/util.js';

const CX = 640;
const SPOTS = [{ x: 220, y: 230 }, { x: 1060, y: 230 }, { x: 220, y: 470 }, { x: 1060, y: 470 }];

export class StackScene extends CloseUp {
  // items    { id, color, spot?, sprite?, scale?, label } as they lie about, no more than four without their own spots.
  //          color is the layer's band; label is a line id.
  // answer   the ids, bottom first
  // tester   a sprite that perches and waits to try it
  // lines    line ids: title, hint, done, wrong(top id), lesson (optional). done and wrong are spoken.
  constructor({ items, answer, tester = null, lines, onSolve, result = { solved: true }, sounds = {} }) {
    super();
    Object.assign(this, { items: items.map((item, i) => ({ spot: SPOTS[i], scale: 1, ...item })), answer, tester, words: lines, onSolve, result });
    this.sounds = { lay: 'select', judge: 'select', ...sounds };
    this.laid = []; this.wait = 0; this.verdict = null; this.done = 0;
  }
  onEnter() { this.wood = bakeWoodPanel(W, H); if (this.words.lesson) this.game.voice.play(this.words.lesson); }
  item(id) { return this.items.find(item => item.id === id); }

  onPointerDown(x, y) {
    if (this.done || this.wait) return;
    if (this.inBack(x, y)) return this.close();
    const hit = this.items.find(({ id, spot }) => !this.laid.includes(id) && Math.hypot(x - spot.x, y - spot.y) < 100);
    if (!hit) return;
    this.verdict = null;
    this.laid.push(hit.id);
    this.game.sound.play(this.sounds.lay);
    if (this.laid.length === this.answer.length) this.wait = 1;
  }

  judge() {
    if (this.laid.every((id, i) => id === this.answer[i])) {
      this.done = .001;
      this.onSolve?.(this.game);
      this.game.sound.play(this.sounds.judge);
      this.game.voice.play(this.words.done);
      return;
    }
    this.verdict = this.words.wrong(this.laid.at(-1));
    this.game.sound.play(this.sounds.judge);
    this.game.voice.play(this.verdict);
    this.laid = [];
  }

  update(dt) {
    this.t += dt;
    if (this.wait && (this.wait -= dt) <= 0) { this.wait = 0; this.judge(); }
    if (this.done && (this.done += dt) > 3.5) this.game.pop(this.result);
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(30,20,45,.85)'; roundRect(ctx, 90, 110, 1100, 500, 22); ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '34px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.game.line(this.words.title), CX, 82);

    // the thing being filled, seen from the side and cut open: each layer a band on the one below
    ctx.strokeStyle = '#6a4428'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(430, 300); ctx.quadraticCurveTo(450, 540, CX, 540); ctx.quadraticCurveTo(830, 540, 850, 300); ctx.stroke();
    this.laid.forEach((id, i) => {
      const y = 500 - i * 52, { color, sprite } = this.item(id);
      ctx.fillStyle = color; ctx.globalAlpha = .55; ctx.beginPath(); ctx.ellipse(CX, y, 140 + i * 22, 26, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      if (sprite) for (const dx of [-80, 0, 80]) stamp(ctx, sprite, CX + dx * (1 + i * .12), y - 6, { scale: 2.2 });
    });
    for (const { id, spot, sprite, scale, color, label } of this.items) {
      if (this.laid.includes(id)) continue;
      if (sprite) stamp(ctx, sprite, spot.x, spot.y, { scale, shadow: .5 });
      else { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(spot.x, spot.y, 52, 0, 7); ctx.fill(); }
      ctx.font = '22px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.game.line(label), spot.x, spot.y + 84);
    }
    const hop = this.done ? Math.abs(Math.sin(this.done * 5)) * 18 : Math.abs(Math.sin(this.t * 2)) * 4;
    if (this.tester) stamp(ctx, this.tester, this.done ? CX : 900, 250 - hop, { scale: 2.4, shadow: .4 });

    ctx.font = 'italic 26px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.game.line(this.done ? this.words.done : this.verdict ?? this.words.hint), CX, 660);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
