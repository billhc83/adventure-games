// The hunt for the broken china nest. A piece lies where Willow tried to sleep it: the greenhouse, the well, the
// kitchen and the archive. Nothing shows until the replay at her bed has shown where they fell; then each place glints,
// and the right spell brings its piece out.
import { hide as hidden } from '../../../engine/rooms/hidden.js';

export const PLACES = ['greenhouse', 'well', 'kitchen', 'archive'];
export const SPELL = { greenhouse: 'bloom', well: 'flow', kitchen: 'kindle', archive: 'recall' };
const BURST = { greenhouse: '140,255,170', well: '150,210,255', kitchen: '255,150,90', archive: '200,140,255' };

export const taken = (flags, place) => !!flags[`shard-${place}`];

// Button's hint while this room's piece is still to be had, or nothing.
export const huntHint = (flags, place) => flags.replaySeen && !taken(flags, place) ? [`frog.hunt.${place}`] : null;

// `host` is the thing the piece is hidden in; `spot` is where the piece appears, `use` where Juniper stands to take
// it. `found(ctx, room, seconds)` may draw something for a few moments after the spell. Returns the piece's prop.
export function hide(sprites, host, { place, spot, use, found }) {
  return hidden(host, {
    id: `shard-${place}`, name: 'Piece of china', sprite: sprites.porcelainShard, spot, use, found,
    flags: { out: `shardOut-${place}`, got: `shard-${place}` },
    hunting: f => !!f.replaySeen, power: SPELL[place],
    reveal: { sound: 'shard', burst: BURST[place], line: `shard.${place}.out` }, look: `shard.${place}.look`,
    take: room => {
      room.game.mod.inventory.add('porcelain');
      room.game.sound.play('select');
      room.speak(PLACES.every(id => taken(room.game.flags, id)) ? 'shard.last' : 'shard.take');
    },
  });
}
