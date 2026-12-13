// The hunt for the broken china nest. A piece lies where Willow tried to sleep it: the greenhouse, the well, the
// kitchen and the archive. Nothing shows until the replay at her bed has shown where they fell; then each place glints,
// and the right spell brings its piece out.
import { makeFlat, stamp } from '../../../engine/core/props.js';
import { toScreen } from '../../../engine/core/proj.js';

export const PLACES = ['greenhouse', 'well', 'kitchen', 'archive'];
export const SPELL = { greenhouse: 'bloom', well: 'flow', kitchen: 'kindle', archive: 'recall' };
const BURST = { greenhouse: '140,255,170', well: '150,210,255', kitchen: '255,150,90', archive: '200,140,255' };

export const taken = (flags, place) => !!flags[`shard-${place}`];
const hunting = (flags, place) => !!flags.replaySeen && !flags[`shardOut-${place}`];

// Button's hint while this room's piece is still to be had, or nothing.
export const huntHint = (flags, place) => flags.replaySeen && !taken(flags, place) ? [`frog.hunt.${place}`] : null;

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
