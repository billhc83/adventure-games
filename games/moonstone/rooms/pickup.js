// The soft things for the little bird's nest, which lie about the school once the bird has asked.
import { pickup } from '../../../engine/rooms/pickup.js';

export const LININGS = ['straw', 'moss', 'wool', 'feather'];          // bottom of the nest to top
export const lined = flags => LININGS.every(id => flags[`got-${id}`]);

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
