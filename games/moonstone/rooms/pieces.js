// The hunt for the broken china nest. A piece lies where Willow tried to sleep it: the greenhouse, the well, the
// kitchen and the archive. Nothing shows until the nest has been looked at in the study; then each place glints,
// and the right spell brings its piece out.
import { makeFlat, stamp } from '../../../engine/core/props.js';
import { toScreen } from '../../../engine/core/proj.js';

export const PLACES = ['greenhouse', 'well', 'kitchen', 'archive'];
export const SPELL = { greenhouse: 'bloom', well: 'flow', kitchen: 'kindle', archive: 'recall' };
const BURST = { greenhouse: '140,255,170', well: '150,210,255', kitchen: '255,150,90', archive: '200,140,255' };

export const taken = (flags, place) => !!flags[`shard-${place}`];
const hunting = (flags, place) => !!flags.mendHunt && !flags[`shardOut-${place}`];

// Button's hint while this room's piece is still to be had, or nothing.
export const huntHint = (flags, place) => flags.mendHunt && !taken(flags, place) ? [`frog.hunt.${place}`] : null;

function glint(ctx, at, t) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const [dx, dy, lag] of [[0, 0, 0], [-19, 7, 2.1], [17, -6, 4.2]]) {
    const s = Math.max(0, Math.sin(t * 2.4 + lag)) * 9;
    ctx.strokeStyle = 'rgba(235,245,255,.95)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(at.x + dx - s, at.y + dy); ctx.lineTo(at.x + dx + s, at.y + dy);
    ctx.moveTo(at.x + dx, at.y + dy - s); ctx.lineTo(at.x + dx, at.y + dy + s); ctx.stroke();
  }
  ctx.restore();
}

// `host` is the thing the piece is hidden in; `spot` is where the piece appears, `use` where Juniper stands to take
// it. `found(ctx, room, seconds)` may draw something for a few moments after the spell. Returns the piece's prop.
export function hide(sprites, host, { place, spot, use, found }) {
  const at = () => toScreen(spot.x, spot.y, spot.z);
  const out = `shardOut-${place}`, got = `shard-${place}`;
  let since = null;

  const { onItem, onUse, draw } = host;
  host.onItem = (room, h, p) => {
    if (hunting(room.game.flags, place) && h.type === 'powers' && h.id === SPELL[place]) {
      room.game.flags[out] = true;
      since = room.t;
      room.game.sound.play('shard');
      const a = at();
      room.burst(a.x, a.y, 70, BURST[place]);
      room.speak(`shard.${place}.out`);
      return true;
    }
    return onItem?.(room, h, p) ?? false;
  };
  host.onUse = (room, p) => hunting(room.game.flags, place) ? room.speak(`shard.${place}.look`) : onUse?.(room, p);
  let sparkling = false;
  host.draw = (ctx, room) => {
    draw(ctx, room);
    sparkling = hunting(room.game.flags, place);
    if (sparkling) glint(ctx, at(), room.t);
  };
  const solid = host.hit;                                 // a spell aimed at the sparkle counts, even just off its host
  host.hit = (sx, sy) => solid(sx, sy) || (sparkling && Math.hypot(sx - at().x, sy - at().y) < 32);

  const piece = makeFlat({ id: `shard-${place}`, name: 'Piece of china', x: spot.x, y: spot.y, w: .5, d: .4, use,
    onUse: (room) => {
      const f = room.game.flags;
      f[got] = true;
      room.game.mod.inventory.add('porcelain');
      room.game.sound.play('select');
      room.speak(PLACES.every(id => taken(f, id)) ? 'shard.last' : 'shard.take');
    } }, (ctx, p, room) => {
    const f = room.game.flags;
    p.gone = !f[out] || !!f[got];
    if (p.gone) return;
    if (since !== null) found?.(ctx, room, room.t - since);
    const a = at();
    stamp(ctx, sprites.porcelainShard, a.x, a.y + Math.sin(room.t * 2) * 2, { scale: 1.25, shadow: .5 });
    glint(ctx, a, room.t + 1);
  });
  piece.flat = false;                                     // sorted with what stands, not painted under it
  piece.sortY = host.flat ? spot.y : host.y - host.d / 2 - .05;       // in front of what it came out of
  piece.hit = (sx, sy) => !piece.gone && Math.hypot(sx - at().x, sy - at().y) < 28;
  return piece;
}
