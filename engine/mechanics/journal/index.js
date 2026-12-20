// A book opened from the bar. Left page: every power, written or not. Right page: the current lesson,
// which is a puzzle until solved and then a description of what was learned.
// pages = [{ power, puzzle, title, verse: [..], after: [..], footer, say, sayAfter }]; entries = [[powerId, description]].
// say and sayAfter are optional line ids, read aloud when the lesson is opened and when it is solved.
// Optional: `aim(game)` returns a line id (or null) written at the foot of the left page, under `aimTitle` (default 'To do';
// '' for none). A long note starts higher up the page. A game can set `journal.data.seen = false` to make the book glow again.
// a page's `ready(game)` (default always true) says whether its lesson can be tried yet, and until then the page shows its
// `waiting` line ids instead of the puzzle.
import { W, H } from '../../core/proj.js';
import { roundRect, wrapText } from '../../core/util.js';
import { bakePaper, bakeWoodPanel } from '../../core/textures.js';
import { CloseUp } from '../../core/closeup.js';

export default function journal({ name, title, entries, pages, icon, aim, aimTitle = 'To do' }) {
  return {
    id: 'journal', version: 1, requires: ['powers'],
    state: () => ({ owned: false, seen: false }),
    get data() { return this.game.state.modules.journal; },
    give() { this.data.owned = true; },
    get owned() { return this.data.owned; },
    hud() {
      const { owned, seen } = this.data;
      return { gap: 8, slots: [{
        filled: owned, name, icon: owned ? icon : null,
        glow: t => owned && !seen ? .5 + .5 * Math.sin(t * 6) : 0,
        open: from => this.game.push(new JournalScene({ title, entries, pages, aim, aimTitle }), from),
      }] };
    },
  };
}

const PX = 190, PY = 70, PW = 450, PH = 580;                 // left page; right page starts at PX + PW

class JournalScene extends CloseUp {
  constructor({ title, entries, pages, aim, aimTitle }) {
    super({ backLabel: 'Close book', backInset: 20 });
    this.title = title; this.entries = entries; this.pages = pages; this.aim = aim; this.aimTitle = aimTitle;
    this.flash = 0; this.sparks = [];
  }
  onEnter() {
    this.game.sound.play('page');
    this.wood = bakeWoodPanel(W, H); this.paper = bakePaper(PW, PH);
    this.game.mod.journal.data.seen = true;
    this.lesson = this.pages.find(p => !this.game.mod.powers.has(p.power)) || this.pages.at(-1);
    this.lesson.puzzle.reset();
    if (!this.learned && this.ready && this.lesson.say) this.game.voice.play(this.lesson.say);
  }
  get learned() { return this.game.mod.powers.has(this.lesson.power); }
  get ready() { return !this.lesson.ready || this.lesson.ready(this.game); }
  close() { this.game.sound.play('page'); this.game.pop({ learned: this.learnedHere || null }); }

  onPointerMove(x, y) { this.mx = x; this.my = y; }
  onPointerDown(x, y) {
    if (this.inBack(x, y)) return this.close();
    if (!this.learned && this.ready) this.lesson.puzzle.pointerDown(x, y);
  }
  onPointerUp(x, y) {
    if (this.learned || !this.ready) return;
    const solved = this.lesson.puzzle.pointerUp(x, y);
    if (this.lesson.puzzle.changed) this.game.sound.play('line');
    if (solved) this.solve();
  }

  solve() {
    this.learnedHere = this.lesson.power; this.flash = 1; this.game.mod.powers.learn(this.lesson.power);
    this.game.sound.play('learn');
    if (this.lesson.sayAfter) this.game.voice.play(this.lesson.sayAfter);
    for (let i = 0; i < 50; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 180; this.sparks.push({ x: 880, y: 410, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 1 + Math.random() }); }
  }

  update(dt) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt * .6);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .98; s.vy *= .98; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
  }

  page(ctx, x) {
    ctx.save(); ctx.translate(x, PY);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(8, 10, PW, PH);
    ctx.drawImage(this.paper, 0, 0);
    ctx.restore();
  }

  draw(ctx) {
    const powers = this.game.mod.powers, lesson = this.lesson;
    ctx.drawImage(this.wood, 0, 0);
    // leather cover peeking out under the pages
    ctx.fillStyle = '#5a1f2a'; roundRect(ctx, PX - 22, PY - 18, PW * 2 + 44, PH + 36, 18); ctx.fill();
    ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 3; roundRect(ctx, PX - 14, PY - 10, PW * 2 + 28, PH + 20, 14); ctx.stroke();
    this.page(ctx, PX); this.page(ctx, PX + PW);
    const g = ctx.createLinearGradient(PX + PW - 30, 0, PX + PW + 30, 0);       // gutter shadow
    g.addColorStop(0, 'rgba(60,30,10,0)'); g.addColorStop(.5, 'rgba(60,30,10,.45)'); g.addColorStop(1, 'rgba(60,30,10,0)');
    ctx.fillStyle = g; ctx.fillRect(PX + PW - 30, PY, 60, PH);

    ctx.textAlign = 'center'; ctx.fillStyle = '#4a3320';
    // ---- left: contents
    ctx.font = 'italic 34px Georgia, serif'; ctx.fillText(this.title, PX + PW / 2, PY + 70);
    ctx.strokeStyle = '#a88a52'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(PX + 90, PY + 90); ctx.lineTo(PX + PW - 90, PY + 90); ctx.stroke();
    this.entries.forEach(([id, line], i) => {
      const y = PY + 150 + i * 70, known = powers.has(id);
      ctx.save(); ctx.translate(PX + 70, y - 8); ctx.scale(.72, .72); powers.icon(ctx, id, known); ctx.restore();
      ctx.textAlign = 'left';
      ctx.font = `${known ? 'bold ' : ''}24px Georgia, serif`; ctx.fillStyle = known ? '#3a2614' : 'rgba(74,51,32,.4)';
      ctx.fillText(known ? powers.list[id].name : '? ? ? ? ?', PX + 110, y - 6);
      ctx.font = 'italic 18px Georgia, serif'; ctx.fillStyle = known ? '#6a4c2c' : 'rgba(74,51,32,.35)';
      ctx.fillText(known ? line : 'page not yet written', PX + 110, y + 18);
    });
    ctx.textAlign = 'center';
    const aim = this.aim?.(this.game);
    if (aim) {                                                   // the note at the foot of the left page
      ctx.font = 'italic 22px Georgia, serif';
      const text = wrapText(ctx, this.game.line(aim), PW - 140), up = Math.max(0, text.length - 3) * 28;
      const top = PY + PH - 150 - up;
      ctx.strokeStyle = '#a88a52'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(PX + 90, top); ctx.lineTo(PX + PW - 90, top); ctx.stroke();
      if (this.aimTitle) { ctx.fillStyle = '#7a5a30'; ctx.font = '20px Georgia, serif'; ctx.fillText(this.aimTitle, PX + PW / 2, top + 30); }
      ctx.fillStyle = '#4a3320'; ctx.font = 'italic 22px Georgia, serif';
      text.forEach((l, i) => ctx.fillText(l, PX + PW / 2, top + 62 + i * 28));
    }

    // ---- right: the lesson
    const rx = PX + PW;
    if (!this.learned && !this.ready) {
      ctx.fillStyle = 'rgba(74,51,32,.55)'; ctx.font = 'italic 26px Georgia, serif';
      (lesson.waiting || []).forEach((l, i) => ctx.fillText(this.game.line(l), rx + PW / 2, PY + 280 + i * 36));
    } else if (!this.learned) {
      ctx.fillStyle = '#4a3320'; ctx.font = 'italic 32px Georgia, serif'; ctx.fillText(lesson.title, rx + PW / 2, PY + 66);
      ctx.font = '24px Georgia, serif';
      lesson.verse.forEach((l, i) => ctx.fillText(l, rx + PW / 2, PY + 120 + i * 34));
      lesson.puzzle.draw(ctx, this.mx, this.my);
    } else {
      ctx.fillStyle = '#3a2614'; ctx.font = 'bold 40px Georgia, serif'; ctx.fillText(powers.list[lesson.power].name, rx + PW / 2, PY + 90);
      ctx.save(); ctx.translate(rx + PW / 2, PY + 220); ctx.scale(3, 3); powers.icon(ctx, lesson.power, true); ctx.restore();
      ctx.fillStyle = '#4a3320'; ctx.font = 'italic 24px Georgia, serif';
      lesson.after.forEach((l, i) => ctx.fillText(l, rx + PW / 2, PY + 360 + i * 34));
      ctx.font = '20px Georgia, serif'; ctx.fillStyle = '#7a5a30';
      ctx.fillText(lesson.footer, rx + PW / 2, PY + 470);
    }
    ctx.textAlign = 'left';
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,250,210,${this.flash * .5})`; ctx.fillRect(PX + PW, PY, PW, PH); }
    for (const s of this.sparks) { ctx.fillStyle = `rgba(255,240,170,${1 - s.t / s.life})`; ctx.fillRect(s.x, s.y, 3, 3); }

    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
