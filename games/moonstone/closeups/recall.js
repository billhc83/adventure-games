// Close-up: the Recall pedestal. Four pictures of the places the Headmistress tried; touch them in the order she
// went. The order is worked out from her sleep-scrawled scraps. A wrong order only scatters the pictures.
import { W, H } from '../../../engine/core/proj.js';
import { bakeWoodPanel } from '../../../engine/core/textures.js';
import { CloseUp } from '../../../engine/core/closeup.js';
import { roundRect } from '../../../engine/core/util.js';

export const ORDER = ['greenhouse', 'well', 'kitchen', 'archive'];
const SHOWN = ['kitchen', 'greenhouse', 'archive', 'well'];          // as they lie on the table
export const tile = id => ({ x: 130 + SHOWN.indexOf(id) * 265 + 112, y: 360 });
const HALF_W = 112, HALF_H = 150;

const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
export const PICTURES = {
  greenhouse(c) {
    c.fillStyle = 'rgba(150,230,200,.18)'; c.strokeStyle = '#bfe8d6'; c.lineWidth = 4; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-70, 60); c.lineTo(-70, -20); c.lineTo(0, -80); c.lineTo(70, -20); c.lineTo(70, 60); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-70, -20); c.lineTo(70, -20); c.moveTo(-23, -40); c.lineTo(-23, 60); c.moveTo(23, -40); c.lineTo(23, 60); c.stroke();
    c.fillStyle = '#5a3a20'; c.fillRect(-60, 36, 120, 22);
    for (const [x, y] of [[-42, 8], [6, -4], [44, 14]]) { c.fillStyle = '#7ec8f0'; c.beginPath(); c.moveTo(x, y - 14); c.quadraticCurveTo(x + 10, y + 4, x, y + 4); c.quadraticCurveTo(x - 10, y + 4, x, y - 14); c.fill(); }
  },
  well(c) {
    c.fillStyle = '#6d6a88'; c.beginPath(); c.ellipse(0, 20, 70, 34, 0, 0, 7); c.fill();
    c.fillRect(-70, 20, 140, 36); c.beginPath(); c.ellipse(0, 56, 70, 34, 0, 0, Math.PI); c.fill();
    c.fillStyle = '#10152a'; c.beginPath(); c.ellipse(0, 20, 52, 23, 0, 0, 7); c.fill();
    c.strokeStyle = '#e4f6ff'; c.lineWidth = 3;
    for (const [x, y, s] of [[-46, -46, 14], [8, -68, 18], [52, -34, 11]]) for (let a = 0; a < 3; a++) {
      const dx = Math.cos(a * Math.PI / 3) * s, dy = Math.sin(a * Math.PI / 3) * s; c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke(); }
  },
  kitchen(c) {
    c.fillStyle = '#34343f'; roundRect(c, -68, -20, 136, 84, 8); c.fill();
    c.fillStyle = '#b08a3a'; c.fillRect(-74, -30, 148, 12);
    c.fillStyle = '#4a4a58'; c.fillRect(8, -80, 20, 52);
    c.fillStyle = '#12090a'; roundRect(c, -52, 0, 56, 46, 6); c.fill();
    for (const [x, s, col] of [[-36, 26, '#ff8a2a'], [-18, 34, '#ffb33a'], [-24, 18, '#ffe37a']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, 44 - s); c.quadraticCurveTo(x + 15, 44, x, 44); c.quadraticCurveTo(x - 15, 44, x, 44 - s); c.fill(); }
    dot(c, 36, 22, 18, '#22222c'); dot(c, 36, 22, 9, '#e8a040');
  },
  archive(c) {
    c.fillStyle = '#5a321c'; c.fillRect(-72, -72, 144, 144);
    c.fillStyle = '#1c0f0a'; c.fillRect(-62, -62, 124, 124);
    const cols = ['#8c2a30', '#2a4a8c', '#2a7a4a', '#6a2a7a', '#a86a20'];
    for (let row = 0; row < 3; row++) {
      for (let x = -58, n = row; x < 46; n++) { const w = 12 + (n * 7) % 9, h = 26 + (n * 5) % 11; c.fillStyle = cols[n % 5]; c.fillRect(x, -62 + row * 42 + (40 - h), w, h); x += w + 2; }
      c.fillStyle = '#7a4a28'; c.fillRect(-62, -22 + row * 42, 124, 6);
    }
    for (let i = 0; i < 60; i++) dot(c, -68 + (i * 47) % 136, -76 + (i * 29) % 70, 1.6, 'rgba(230,220,200,.5)');
  },
};

export class RecallScene extends CloseUp {
  constructor() { super(); this.picks = []; this.pause = 0; this.done = false; this.sparks = []; }
  onEnter() {
    this.wood = bakeWoodPanel(W, H);
    this.game.voice.play('archive.lesson');
  }

  onPointerDown(x, y) {
    if (this.done) return;
    if (this.inBack(x, y)) return this.close();
    if (this.picks.length === ORDER.length) return;
    const id = SHOWN.find(id => Math.abs(tile(id).x - x) < HALF_W && Math.abs(tile(id).y - y) < HALF_H);
    if (!id || this.picks.includes(id)) return;
    this.picks.push(id);
    this.game.sound.play('select');
    if (this.picks.length < ORDER.length) return;
    this.pause = 2.4;
    if (this.picks.some((p, i) => p !== ORDER[i])) return this.game.sound.play('powers-miss');
    this.done = true;
    this.game.mod.powers.learn('recall');
    this.game.sound.play('learn');
    for (const p of ORDER) for (let k = 0; k < 30; k++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 160; this.sparks.push({ x: tile(p).x, y: tile(p).y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .8 + Math.random() }); }
  }
  onKey(k) { if (k === 'Escape' && !this.done) this.close(); }

  update(dt) {
    this.t += dt;
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    if (!this.pause || (this.pause -= dt) > 0) return;
    this.pause = 0;
    if (this.done) return this.game.pop({ recall: true });
    this.picks = [];
  }

  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    ctx.fillStyle = 'rgba(16,8,34,.8)'; roundRect(ctx, 90, 150, 1100, 440, 22); ctx.fill();
    const full = this.picks.length === ORDER.length, wrong = full && !this.done;
    ctx.textAlign = 'center';
    for (const id of SHOWN) {
      const { x, y } = tile(id), n = this.picks.indexOf(id);
      const hot = !full && n < 0 && this.mx != null && Math.abs(this.mx - x) < HALF_W && Math.abs(this.my - y) < HALF_H;
      ctx.fillStyle = hot ? '#453064' : '#32214c'; roundRect(ctx, x - HALF_W, y - HALF_H, HALF_W * 2, HALF_H * 2, 16); ctx.fill();
      ctx.strokeStyle = n >= 0 ? (wrong ? '#d0707a' : '#d8a8ff') : '#8a6ab8'; ctx.lineWidth = n >= 0 ? 5 : 2; ctx.stroke();
      ctx.save(); ctx.translate(x, y - 10); PICTURES[id](ctx); ctx.restore();
      ctx.font = '24px Georgia, serif'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.game.line(`ui.recall.${id}`), x, y + HALF_H - 22);
      if (n < 0) continue;
      dot(ctx, x, y - HALF_H + 30, 21, '#e6c2ff');
      ctx.font = 'bold 26px Georgia, serif'; ctx.fillStyle = '#2a1244'; ctx.fillText(n + 1, x, y - HALF_H + 39);
    }
    if (this.done) {                                        // the night, running from each picture to the next
      ctx.strokeStyle = 'rgba(225,195,255,.85)'; ctx.lineWidth = 6; ctx.setLineDash([3, 18]); ctx.lineCap = 'round'; ctx.lineDashOffset = -this.t * 70;
      ctx.beginPath(); ORDER.forEach((id, i) => { const p = tile(id), y = p.y - 10 + (i % 2 ? 34 : -34); i ? ctx.lineTo(p.x, y) : ctx.moveTo(p.x, y); }); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const s of this.sparks) { ctx.fillStyle = `rgba(225,195,255,${1 - s.t / s.life})`; ctx.fillRect(s.x, s.y, 4, 4); }
    ctx.font = 'italic 28px Georgia, serif'; ctx.fillStyle = '#f6ead0';
    ctx.fillText(this.done ? 'Recall' : this.game.line(wrong ? 'ui.recall.wrong' : 'ui.recall.hint'), W / 2, 650);
    ctx.textAlign = 'left';
    this.drawBack(ctx);
    this.drawVignette(ctx);
  }
}
