// The Sleeping Lark, Larkhollow's inn, off the square: Barley Quince behind the bar, and Mr. Keel at a table
// (docs/build/larkhollow-trail.md, Part C). Dressed with the shop's furniture until the inn has its own.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { inWall } from '../../../engine/core/walldecor.js';
import { panelled, doorstep } from './school.js';
import { button } from './people.js';
import { makeBarley, makeKeel } from './folk.js';

const ROOM = { w: 10, d: 5.6, wallH: 2.6, spawn: { x: 5, y: .9 } };
const DOOR = { x: 5 };
const WALLS = panelled({ wallH: ROOM.wallH, seed: 53, plaster: '#7a6a52', hue: 20 });

// placeholder: art to come (the shop's furniture stands in)
function things(sprites) {
  const thing = (id, name, kind, x, y, w, d, h, use, line) =>
    makeSprite({ id, name, x, y, w, d, h, use, ...(line && { onUse: room => room.speak(line) }) }, sprites[kind]);
  return [
    doorstep(sprites, 'door', 'Door to the square', DOOR.x, 'square'),
    thing('bar', 'Bar', 'workTable', 3, 4.2, 2.2, .9, 1.02, { x: 3, y: 3.1 }),
    thing('table', 'Table', 'workTable', 7.4, 3.4, 1.7, .9, 1.02, { x: 6.2, y: 2.7 }),
    thing('barrels', 'Barrels', 'sacks', 9, 4.9, 1.4, .7, .65, { x: 8.2, y: 4.2 }),
    thing('shelves', 'Shelves', 'shelves', 1, 5.2, 1.45, .45, 1.7, { x: 1, y: 4.4 }),
    makeBarley(sprites),
    makeKeel(sprites),
    button(sprites, { x: 4.6, y: 2.2 }),
  ];
}

export const buildInn = sprites => makeRoom({
  ...ROOM, player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
  entries: { square: { x: DOOR.x, y: .9, dir: 4 } },
  wallLook: WALLS,
  decor: [{ ...inWall(sprites.window, 7.4), z0: .95 }, { sprite: sprites.herbs, x: 3.3, z0: 1.5 },
    ...[.5, 9.2].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
  glows: [.5, 9.2].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 85 })),
  lights: [{ x: 3, y: 3.6, z: 1, r: 280 }, { x: 7.4, y: 3.4, z: 1, r: 260 }, { x: DOOR.x, y: .5, z: .2, r: 180 }],
}, () => things(sprites));
