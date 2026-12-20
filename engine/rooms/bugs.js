// Small creatures to catch. Each sits at one of its `spots` and takes off if the player comes within `flee` of it,
// twitching first as a warning. The room action named `by` (a net swing) catches it from within `reach`, so it has to be
// got near, but not too near. Clicking one never walks the player at it. Gone or caught, it is back after `back`
// seconds, at a spot the player is not standing over. Drawn in code, so it needs no art; with a `sprite` it shows that
// instead, one picture per pose in place of directions (a butterfly's run from wings shut to flat; a beetle's are two
// steps, then in flight).
import { toScreen, PPU, SIN } from '../core/proj.js';
import { makeFlat } from '../core/props.js';
import { rng } from '../core/util.js';

const WARN = .5;                                   // how far outside `flee` the twitching starts

function butterfly(ctx, color, t, alarm) {
  const open = .35 + .65 * Math.abs(Math.sin(t * (3 + 14 * alarm)));
  ctx.fillStyle = color; ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) for (const [x, y, rx, ry, turn] of [[9, -5, 11, 8, -.5], [7, 7, 7, 6, .5]]) {
    ctx.beginPath(); ctx.ellipse(side * x * open, y, rx * open, ry, side * turn, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.ellipse(0, 1, 2.5, 10, 0, 0, 7); ctx.fill();
}
function beetle(ctx, color, t, alarm) {
  ctx.strokeStyle = '#141018'; ctx.lineWidth = 2;
  for (const side of [-1, 1]) for (const y of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(side * 13, y * 1.6 + Math.sin(t * 25 + y) * 2 * alarm); ctx.stroke(); }
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(0, 1, 8, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 11); ctx.stroke();
  ctx.fillStyle = '#141018'; ctx.beginPath(); ctx.arc(0, -10, 5, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-3, -2, 2, 4, .4, 0, 7); ctx.fill();
}
// The drawing for each, and which pose of a sprite to show.
const KINDS = {
  butterfly: { draw: butterfly, pose: (t, alarm, flying, n) => Math.round(Math.abs(Math.sin(t * (3 + 14 * (flying ? 1 : alarm)))) * (n - 1)) },
  beetle: { draw: beetle, pose: (t, alarm, flying, n) => flying ? n - 1 : alarm ? Math.floor(t * 14) % (n - 1) : 0 },
};

// `onUse` is what clicking it does; `onCatch`, and `onShort` for a swing that did not reach, are told (room, bug).
export function makeBug({ id, name, kind = 'butterfly', color = '#f2a53a', sprite, spots, z = 0, flee, reach, by = 'swing', back = 6, onUse, onCatch, onShort }) {
  let at = 0, t = 0, gone = 0, alarm = 0, state = 'sitting', vx = 0, vy = 0;
  const p = { id, name, solid: false, interactive: true, stays: true, flee, reach, onUse };
  const far = room => Math.hypot(room.player.x - p.x, room.player.y - p.y);
  const settle = () => { Object.assign(p, spots[at], { z, sortY: spots[at].y }); state = 'sitting'; alarm = 0; };
  const screen = () => toScreen(p.x, p.y, p.z);
  settle();
  Object.defineProperties(p, {
    state: { get: () => state },
    center: { get: () => ({ ...screen(), world: true }) },
  });
  p.hit = (sx, sy) => { const a = screen(); return state === 'sitting' && Math.hypot(sx - a.x, sy - a.y) < 30; };
  p.update = (dt, room) => {
    t += dt;
    if (state === 'sitting') {
      const d = far(room);
      alarm = Math.max(0, Math.min(1, (flee + WARN - d) / WARN));
      if (d >= flee) return;
      state = 'flying'; gone = 0;
      vx = (p.x - room.player.x) / (d || 1) * 2.2; vy = (p.y - room.player.y) / (d || 1) * 2.2;
    } else if (state === 'flying') {
      gone += dt; p.x += vx * dt; p.y += vy * dt; p.z += 1.6 * dt; p.sortY = p.y;
      if (gone > 1.2) { state = 'away'; gone = 0; }
    } else if ((gone += dt) > back) {
      const next = spots.map((_, i) => (at + 1 + i) % spots.length)
        .find(i => Math.hypot(room.player.x - spots[i].x, room.player.y - spots[i].y) > flee + WARN);
      if (next !== undefined) { at = next; settle(); }
    }
  };
  p.onStruck = (room, action) => {
    if (action !== by || state !== 'sitting') return;
    if (far(room) > reach) return onShort?.(room, p);
    const a = screen();
    state = 'caught'; gone = 0;
    room.burst(a.x, a.y, 24);
    onCatch?.(room, p);
  };
  p.draw = ctx => {
    if (state !== 'sitting' && state !== 'flying') return;
    const floor = toScreen(p.x, p.y), a = screen(), flying = state === 'flying';
    ctx.save();
    ctx.globalAlpha = flying ? Math.max(0, 1 - gone / 1.2) : 1;
    ctx.fillStyle = 'rgba(0,0,10,.3)'; ctx.beginPath(); ctx.ellipse(floor.x, floor.y, 11, 5, 0, 0, 7); ctx.fill();
    ctx.translate(a.x + Math.sin(t * 40) * 1.5 * alarm, a.y + (kind === 'butterfly' ? Math.sin(t * 2.5) * 2 : 0));
    if (sprite) {
      const m = sprite.meta, k = PPU / m.ppu, img = sprite.dirs[KINDS[kind].pose(t, alarm, flying, sprite.dirs.length)].img;
      ctx.drawImage(img, -m.anchorX * k, -m.anchorY * k, m.size * k, m.size * k);
    } else KINDS[kind].draw(ctx, color, t, flying ? 1 : alarm);
    ctx.restore();
  };
  return p;
}

// A patch of little flowers for them to sit among.
export function flowers({ x, y, w, d, seed = 3, count = 60 }) {
  return makeFlat({ id: `flowers-${x}-${y}`, x, y, w, d }, ctx => {
    const r = rng(seed), colors = ['#e8e4f4', '#f4d35e', '#d97a9a', '#9a8ce0'];
    for (let i = 0; i < count; i++) {
      const a = r() * 6.28, k = Math.sqrt(r()), f = toScreen(x + Math.cos(a) * k * w / 2, y + Math.sin(a) * k * d / 2);
      ctx.strokeStyle = '#2f4a22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x, f.y - 8 * SIN); ctx.stroke();
      ctx.fillStyle = colors[Math.floor(r() * colors.length)]; ctx.beginPath(); ctx.ellipse(f.x, f.y - 7, .05 * PPU, .04 * PPU, 0, 0, 7); ctx.fill();
    }
  });
}
