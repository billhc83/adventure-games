// Close-up: a three-wheel combination lock. Judged only when the shackle is pulled.
import { W, H } from '../../core/proj.js';
import { roundRect, easeOut } from '../../core/util.js';
import { bakeWoodPanel } from '../../core/textures.js';
import { CloseUp } from '../../core/closeup.js';

export default function lock() {
  return {
    id: 'lock', version: 1,
    state: () => ({ solved: [] }),
    solve(id) { if (!this.isSolved(id)) this.game.state.modules.lock.solved.push(id); },
    isSolved(id) { return this.game.state.modules.lock.solved.includes(id); },
  };
}

const WHEELS = [-120, 0, 120];
export class LockScene extends CloseUp {
  // id names this lock in the saved state; code is the three digits.
  // Optional faces: an array of ids the wheels cycle through instead of 0-9; code is then three of those ids.
  // drawFace(ctx, id, cx, cy, size) paints one (default: the id as text).
  constructor({ id, code, faces = null, drawFace = null }) {
    super();
    this.id = id; this.code = code; this.faces = faces; this.drawFace = drawFace || defaultFace;
    this.pos = [0, 0, 0]; this.shown = [0, 0, 0];
    this.shake = 0; this.open = 0; this.msg = '';
    this.shackle = { x: 640 - 95, y: 120, w: 190, h: 120 };
  }
  onEnter() { this.wood = bakeWoodPanel(W, H); this.t = 0; }
  digits() { return this.pos.map(p => ((p % 10) + 10) % 10).join(''); }
  // What the wheels show now: the digit string, or (with faces) the array of face ids.
  shownCode() { return this.faces ? this.pos.map(p => this.faces[((p % this.faces.length) + this.faces.length) % this.faces.length]) : this.digits(); }
  matches() { return this.faces ? this.shownCode().every((f, i) => f === this.code[i]) : this.digits() === this.code; }
  hitWheel(x, y) {
    for (let i = 0; i < 3; i++) {
      const cx = 640 + WHEELS[i];
      if (Math.abs(x - cx) < 50) { if (y > 270 && y < 360) return [i, 1]; if (y > 360 && y < 450) return [i, -1]; }
    }
    return null;
  }
  close() { this.game.pop({ solved: false }); }
  inRect(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  onPointerDown(x, y) {
    if (this.solved) return;
    if (this.inBack(x, y)) return this.close();
    const w = this.hitWheel(x, y);
    if (w) { this.pos[w[0]] += w[1]; this.msg = ''; this.game.sound.play('lock-turn'); return; }
    if (this.inRect(this.shackle, x, y)) {
      if (this.matches()) { this.solved = true; this.open = 0; this.msg = 'Click! The shackle springs free.'; this.game.mod.lock.solve(this.id); this.game.sound.play('lock-open'); }
      else { this.shake = 0.5; this.msg = 'The shackle will not budge.'; this.game.sound.play('lock-stuck'); }
    }
  }
  onKey(k) { if (k === 'Escape' && !this.solved) this.close(); }
  update(dt) {
    this.t += dt;
    for (let i = 0; i < 3; i++) this.shown[i] += (this.pos[i] - this.shown[i]) * Math.min(1, dt * 16);
    this.shake = Math.max(0, this.shake - dt);
    if (this.solved) { this.open = Math.min(1, this.open + dt * 2.5); this.done = (this.done || 0) + dt; if (this.done > 1.6) { this.solved = false; this.game.pop({ solved: true }); } }
  }
  draw(ctx) {
    ctx.drawImage(this.wood, 0, 0);
    // iron bands
    for (const x of [140, W - 220]) { ctx.fillStyle = '#23262e'; ctx.fillRect(x, 0, 80, H); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(x, 0, 6, H); ctx.fillStyle = '#6a707c'; for (let y = 40; y < H; y += 80) { ctx.beginPath(); ctx.arc(x + 40, y, 6, 0, 7); ctx.fill(); } }
    const sx = this.shake ? Math.sin(this.shake * 60) * 8 : 0;
    ctx.save(); ctx.translate(sx, 0);
    // glow once solved
    if (this.solved) { const g = ctx.createRadialGradient(640, 330, 20, 640, 330, 420); g.addColorStop(0, `rgba(255,230,140,${.5 * this.open})`); g.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    // shackle
    const lift = this.solved ? easeOut(this.open) * 46 : 0, tilt = this.solved ? this.open * .25 : 0;
    ctx.save(); ctx.translate(640, 250 - lift); ctx.rotate(tilt);
    ctx.lineWidth = 28; ctx.lineCap = 'round'; ctx.strokeStyle = '#8b919d';
    ctx.beginPath(); ctx.moveTo(-70, 10); ctx.lineTo(-70, -60); ctx.arc(0, -60, 70, Math.PI, 0); ctx.lineTo(70, 10); ctx.stroke();
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(-76, -50); ctx.arc(0, -60, 76, Math.PI * 1.05, Math.PI * 1.5); ctx.stroke();
    ctx.restore();
    // lock body
    const bx = 640 - 230, by = 240, bw = 460, bh = 280;
    const g = ctx.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, '#e2bd62'); g.addColorStop(.5, '#b98c2e'); g.addColorStop(1, '#7a5a18');
    ctx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(ctx, bx + 10, by + 14, bw, bh, 34); ctx.fill();
    ctx.fillStyle = g; roundRect(ctx, bx, by, bw, bh, 34); ctx.fill();
    ctx.strokeStyle = '#5a3f0e'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,180,.5)'; ctx.lineWidth = 2; roundRect(ctx, bx + 10, by + 10, bw - 20, bh - 20, 26); ctx.stroke();
    // wheels
    for (let i = 0; i < 3; i++) {
      const cx = 640 + WHEELS[i], wx = cx - 48, wy = 285, ww = 96, wh = 150;
      ctx.fillStyle = '#1a1208'; roundRect(ctx, wx - 6, wy - 6, ww + 12, wh + 12, 14); ctx.fill();
      ctx.save(); roundRect(ctx, wx, wy, ww, wh, 10); ctx.clip();
      ctx.fillStyle = '#f1e6c8'; ctx.fillRect(wx, wy, ww, wh);
      const o = this.shown[i], base = Math.round(o);
      ctx.font = 'bold 96px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2a1a08';
      const n = this.faces ? this.faces.length : 10;
      for (let k = -1; k <= 1; k++) {
        const v = base + k, y = wy + wh / 2 + (v - o) * -112, m = ((v % n) + n) % n;
        if (this.faces) { ctx.save(); this.drawFace(ctx, this.faces[m], cx, y, 90); ctx.restore(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; }
        else ctx.fillText(String(m), cx, y + 4);
      }
      const sh = ctx.createLinearGradient(0, wy, 0, wy + wh); sh.addColorStop(0, 'rgba(0,0,0,.55)'); sh.addColorStop(.3, 'rgba(0,0,0,0)'); sh.addColorStop(.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.55)');
      ctx.fillStyle = sh; ctx.fillRect(wx, wy, ww, wh);
      ctx.restore();
      // arrows
      for (const dir of [1, -1]) {
        ctx.fillStyle = '#5a3f0e'; ctx.beginPath();
        if (dir > 0) { ctx.moveTo(cx - 22, 276); ctx.lineTo(cx + 22, 276); ctx.lineTo(cx, 252); }
        else { ctx.moveTo(cx - 22, 446); ctx.lineTo(cx + 22, 446); ctx.lineTo(cx, 470); }
        ctx.closePath(); ctx.fill();
      }
    }
    // keyhole
    ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.arc(640, 490, 11, 0, 7); ctx.fill(); ctx.fillRect(636, 490, 8, 22);
    ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    this.drawBack(ctx);
    if (this.msg) { ctx.font = 'italic 28px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6ead0'; ctx.fillText(this.msg, 640, 620); ctx.textAlign = 'left'; }
    this.drawVignette(ctx, .6);
  }
}

// With no art: the face's id as small text.
function defaultFace(ctx, id, cx, cy, size) {
  ctx.font = `bold ${Math.round(size * .26)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2a1a08';
  ctx.fillText(String(id), cx, cy);
}
