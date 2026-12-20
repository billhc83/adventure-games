// A small thing lying in a room that can be picked up once. See docs/toolbox.md.
import { makeFlat, stamp } from '../core/props.js';
import { toScreen } from '../core/proj.js';

// Shown while `there(flags)` is true. `spot` is where it lies, `use` where the player stands to take it, and
// `take(room, prop)` is what taking it does. Without a sprite a plain token is drawn.
export function pickup({ id, name, sprite = null, spot, use, there, take, scale = 1, sortY = spot.y }) {
  const at = () => toScreen(spot.x, spot.y, spot.z || 0);
  const prop = makeFlat({ id, name, x: spot.x, y: spot.y, w: .5, d: .4, use, onUse: take }, (ctx, p, room) => {
    p.gone = !there(room.game.flags);
    if (p.gone) return;
    const a = at();
    if (sprite) stamp(ctx, sprite, a.x, a.y - 8, { scale, shadow: .45 });
    else { ctx.fillStyle = '#e6c66a'; ctx.beginPath(); ctx.arc(a.x, a.y - 8, 12, 0, 7); ctx.fill(); }
  });
  prop.flat = false;                                       // sorted with what stands, not painted under it
  prop.sortY = sortY;
  prop.gone = true;                                        // until first drawn
  prop.hit = (sx, sy) => !prop.gone && Math.hypot(sx - at().x, sy - at().y + 8) < 30;
  return prop;
}
