// A small thing lying in a room that can be picked up once, and the soft things for the little bird's nest,
// which lie about the school once the bird has asked.
import { makeFlat, stamp } from '../../../engine/core/props.js';
import { toScreen } from '../../../engine/core/proj.js';

export const LININGS = ['straw', 'moss', 'wool', 'feather'];          // bottom of the nest to top
export const lined = flags => LININGS.every(id => flags[`got-${id}`]);

// Shown while `there(flags)` is true. `spot` is where it lies, `use` where Juniper stands to take it.
export function pickup({ id, name, sprite, spot, use, there, take, scale = 1, sortY = spot.y }) {
  const at = () => toScreen(spot.x, spot.y, spot.z || 0);
  const prop = makeFlat({ id, name, x: spot.x, y: spot.y, w: .5, d: .4, use, onUse: take }, (ctx, p, room) => {
    p.gone = !there(room.game.flags);
    if (p.gone) return;
    const a = at();
    stamp(ctx, sprite, a.x, a.y - 8, { scale, shadow: .45 });
  });
  prop.flat = false;                                       // sorted with what stands, not painted under it
  prop.sortY = sortY;
  prop.gone = true;                                        // until first drawn
  prop.hit = (sx, sy) => !prop.gone && Math.hypot(sx - at().x, sy - at().y + 8) < 30;
  return prop;
}

export function lining(sprites, which, spot, use) {
  return pickup({
    id: `lining-${which}`, name: which[0].toUpperCase() + which.slice(1), spot, use,
    sprite: sprites[{ straw: 'strawBundle', moss: 'mossTuft', wool: 'woolTuft', feather: 'owlFeather' }[which]],
    scale: 1.35,
    there: f => !!f.birdAsked && !f[`got-${which}`] && !f.nestBuilt,
    take: (room) => {
      room.game.flags[`got-${which}`] = true;
      room.game.mod.inventory.add('linings');
      room.game.sound.play('select');
      room.speak(lined(room.game.flags) ? 'lining.all' : `lining.${which}`);
    },
  });
}

// Button's hint while this room still has a lining to give, or nothing.
export const liningHint = (flags, which) => flags.birdAsked && !flags.nestBuilt && !flags[`got-${which}`] ? [`frog.lining.${which}`] : null;
