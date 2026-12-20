// The always-on bar. It is built from whatever the game's modules put on it: each module with a `hud()`
// returns { gap, slots }, and a slot is { filled, name, icon, hold, open, lift, glow, seek }.
// Click a slot to hold it, then click the world.
// A module with claims(hold) dims other modules' slots that it has taken. A held slot with `action` gets a button above it.
import { W } from './proj.js';
import { roundRect } from './util.js';

const S = 56, STEP = 64, Y0 = 650;

function layout(game) {
  const groups = Object.values(game.mod).filter(m => m.hud).map(m => m.hud());
  const slots = [];
  let x = 0;
  for (const g of groups) {
    if (slots.length) x += g.gap || 0;
    for (const s of g.slots) { slots.push({ ...s, x }); x += STEP; }
  }
  const x0 = Math.round((W - (x - (STEP - S))) / 2);
  const claimers = Object.values(game.mod).filter(m => m.claims);
  for (const s of slots) {
    s.x += x0; s.center = { x: s.x + S / 2, y: Y0 + S / 2 };
    if (s.hold && claimers.some(m => m.claims(s.hold))) { s.hold = null; s.dim = true; }
  }
  return slots;
}

// slop: a finger may miss a slot a little above or below (sideways there is no room to spare)
const under = (slots, x, y, slop = 0) => (y < Y0 - slop || y > Y0 + S + slop ? null : slots.find(s => x >= s.x && x <= s.x + S) || null);
export const hudSlotAt = (game, x, y) => under(layout(game), x, y, game.slop);

// The slot under (x,y): undefined = not on the bar, null = an empty slot.
export function hudPick(game, x, y) {
  const s = hudSlotAt(game, x, y);
  return !s ? undefined : s.filled ? s : null;
}

// The button above the held slot, if it has one.
function actionOf(game, slots) {
  const held = game.held, s = held && slots.find(s => s.action && s.hold?.type === held.type && s.hold.id === held.id);
  return s ? { ...s.action, x: s.center.x - 36, y: Y0 - 72, w: 72, h: 30 } : null;
}
export function hudAction(game, x, y) {
  const a = actionOf(game, layout(game)), m = game.slop;
  return a && x >= a.x - m && x <= a.x + a.w + m && y >= a.y - m && y <= a.y + a.h ? a : null;
}

export function drawHud(ctx, game, t, mx, my) {
  const held = game.held, slots = layout(game);
  for (const s of slots) {
    const selected = !!(s.hold && held && held.type === s.hold.type && held.id === s.hold.id);
    ctx.fillStyle = 'rgba(14,9,28,.82)'; roundRect(ctx, s.x, Y0, S, S, 10); ctx.fill();
    ctx.lineWidth = selected ? 3 : 1.5; ctx.strokeStyle = selected ? '#ffd76a' : '#6d5a2e'; ctx.stroke();
    const glow = s.glow?.(t) || 0;
    if (glow > 0) { ctx.save(); ctx.globalAlpha = glow; ctx.strokeStyle = '#fff6c0'; ctx.lineWidth = 5; roundRect(ctx, s.x - 2, Y0 - 2, S + 4, S + 4, 12); ctx.stroke(); ctx.restore(); }
    const seek = s.seek?.() || 0;
    if (seek > 0) seekGlow(ctx, s, seek, t);
    if (s.icon) { ctx.save(); if (s.dim) ctx.globalAlpha = .3; ctx.translate(s.center.x, s.center.y + (selected && s.lift ? -2 : 0)); s.icon(ctx); ctx.restore(); }
  }
  // name whatever the pointer is on, or else whatever is held
  const named = under(slots, mx, my) || slots.find(s => s.hold && held && held.type === s.hold.type && held.id === s.hold.id);
  if (named?.filled && named.name) {
    ctx.save(); ctx.font = '18px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(named.name).width + 20;
    ctx.fillStyle = 'rgba(14,9,28,.92)'; roundRect(ctx, named.center.x - w / 2, Y0 - 34, w, 28, 8); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#6d5a2e'; ctx.stroke();
    ctx.fillStyle = '#f3e6c4'; ctx.fillText(named.name, named.center.x, Y0 - 19);
    ctx.restore();
  }
  const act = actionOf(game, slots);
  if (act) {
    ctx.save(); ctx.font = '18px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(14,9,28,.92)'; roundRect(ctx, act.x, act.y, act.w, act.h, 8); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffd76a'; ctx.stroke();
    ctx.fillStyle = '#f3e6c4'; ctx.fillText(act.label, act.x + act.w / 2, act.y + act.h / 2);
    ctx.restore();
  }
  // the held thing follows the cursor
  if (held && mx >= 0) {
    ctx.save(); ctx.translate(mx + 20, my + 22); ctx.scale(.8, .8); ctx.globalAlpha = .95;
    game.mod[held.type].drawHeld(ctx, held.id);
    ctx.restore();
  }
}

// A lasting white edge glow on a slot, level 1-3: brighter and faster with each level, and at 3 small sparks drift off it.
const SEEK_HZ = [0, .8, 1.4, 2.2], SEEK_ALPHA = [0, .45, .7, .95];
function seekGlow(ctx, s, level, t) {
  const pulse = .65 + .35 * Math.sin(t * Math.PI * 2 * SEEK_HZ[level]);
  ctx.save();
  ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 8 + level * 6;
  ctx.globalAlpha = SEEK_ALPHA[level] * pulse; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 + level;
  roundRect(ctx, s.x - 1, Y0 - 1, S + 2, S + 2, 11); ctx.stroke();
  if (level === 3) {
    ctx.shadowBlur = 6; ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const u = (t * .9 + i / 6) % 1, a = i * 2.4 + Math.floor(t * .9 + i / 6) * 1.7;
      const x = s.center.x + Math.cos(a) * (S / 2 + u * 10), y = s.center.y + Math.sin(a) * (S / 2 + u * 10);
      ctx.globalAlpha = (1 - u) * .9; ctx.beginPath(); ctx.arc(x, y, 1.5 + (1 - u) * 1.5, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}
