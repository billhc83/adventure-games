// A thing hidden in something in a room, brought out by one of the player's powers. While it is being looked for,
// its hiding place glints. See docs/toolbox.md.
import { makeFlat, stamp } from '../core/props.js';
import { toScreen } from '../core/proj.js';

// Big enough to be seen from across the room: a gold glow that never goes out, with stars turning round it.
function star(ctx, x, y, r) {
  ctx.beginPath(); ctx.moveTo(x, y - r);
  for (const [px, py] of [[r, 0], [0, r], [-r, 0], [0, -r]]) ctx.quadraticCurveTo(x, y, x + px, y + py);
  ctx.fill();
}
function glint(ctx, at, t) {
  const beat = .5 + .5 * Math.sin(t * 3), r = 48 + beat * 14;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, r);
  glow.addColorStop(0, `rgba(255,225,130,${.6 + beat * .25})`); glow.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = glow; ctx.fillRect(at.x - r, at.y - r, r * 2, r * 2);
  ctx.fillStyle = '#fff6cc';
  star(ctx, at.x, at.y, 15 + beat * 9);
  for (let i = 0; i < 3; i++) {
    const a = t * 1.3 + i * 2.1;
    star(ctx, at.x + Math.cos(a) * 30, at.y + Math.sin(a) * 18, 6 + 4 * Math.abs(Math.sin(t * 2.7 + i)));
  }
  ctx.restore();
}

// `host` is the thing it is hidden in; `spot` is where it appears, `use` where the player stands to take it.
//   id       of the prop it becomes; flags `<id>-out` and `got-<id>` unless `flags` names others
//   hunting  (flags): the player is looking for it, so the host glints
//   power    id of the power that brings it out
//   reveal   { sound, burst: 'r,g,b', line } what happens then
//   look     line said when the host is clicked while it glints
//   take     (room) what picking it up does, after it is marked as taken
// `found(ctx, room, seconds)` may draw something for a few moments after it comes out. Returns the piece's prop.
export function hide(host, { id, name, sprite = null, spot, use, found, power, reveal, look, take,
  hunting = () => true, flags = { out: `${id}-out`, got: `got-${id}` }, scale = 1.25 }) {
  const at = () => toScreen(spot.x, spot.y, spot.z || 0);
  const { out, got } = flags;
  const looking = f => hunting(f) && !f[out];
  let since = null;

  const { onItem, onUse, draw } = host;
  host.onItem = (room, h, p) => {
    if (looking(room.game.flags) && h.type === 'powers' && h.id === power) {
      room.game.flags[out] = true;
      since = room.t;
      room.game.sound.play(reveal.sound);
      const a = at();
      room.burst(a.x, a.y, 70, reveal.burst);
      room.speak(reveal.line);
      return true;
    }
    return onItem?.(room, h, p) ?? false;
  };
  host.onUse = (room, p) => looking(room.game.flags) ? room.speak(look) : onUse?.(room, p);
  let sparkling = false;
  host.draw = (ctx, room) => {
    draw(ctx, room);
    sparkling = looking(room.game.flags);
    if (sparkling) glint(ctx, at(), room.t);
  };
  const solid = host.hit;                                 // a power aimed at the sparkle counts, even just off its host
  host.hit = (sx, sy) => solid(sx, sy) || (sparkling && Math.hypot(sx - at().x, sy - at().y) < 32);

  const piece = makeFlat({ id, name, x: spot.x, y: spot.y, w: .5, d: .4, use,
    onUse: (room) => {
      room.game.flags[got] = true;
      take(room);
    } }, (ctx, p, room) => {
    const f = room.game.flags;
    p.gone = !f[out] || !!f[got];
    if (p.gone) return;
    if (since !== null) found?.(ctx, room, room.t - since);
    const a = at(), y = a.y + Math.sin(room.t * 2) * 2;
    if (sprite) stamp(ctx, sprite, a.x, y, { scale, shadow: .5 });
    else { ctx.fillStyle = '#e8e4f0'; ctx.beginPath(); ctx.arc(a.x, y, 12, 0, 7); ctx.fill(); }
    glint(ctx, a, room.t + 1);
  });
  piece.flat = false;                                     // sorted with what stands, not painted under it
  piece.sortY = host.flat ? spot.y : host.y - host.d / 2 - .05;       // in front of what it came out of
  piece.hit = (sx, sy) => !piece.gone && Math.hypot(sx - at().x, sy - at().y) < 28;
  return piece;
}
