// The top of the tower, under the rafters, as in the first story. Empty for now.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { doorstep, passage } from './school.js';
import { STONE, floor, BOARDS } from './towerlook.js';

const ROOM = { w: 8.5, d: 5, wallH: 2.6, spawn: { x: 4.2, y: 0.9 } };
const DOOR = { x: 4.2, y: 0.32 }, POST = { x: 2.6, y: 4.1 }, NEST = { x: 6.3, y: 3.6 };
const HEAP = { x: 1.3, y: 3.1 };
const REPLAY = 5;

export const buildRafters = sprites => makeRoom({
  ...ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast },
  entries: { clockroom: { x: DOOR.x, y: 0.9, dir: 4 } },
  wallLook: BOARDS,
  floorLook: floor(ROOM, 91, 16, 36, 15, 0.4),
  window: { x: 4.4 },
  decor: [{ sprite: sprites.window, x: 4.4, z0: 1.0 }],
  lights: [{ x: POST.x, y: 3.8, z: 1.0, r: 220 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 160 }],
}, () => {
  return [
    doorstep(sprites, 'stairs-down', 'Stairs down', DOOR.x, 'clockroom'),
  ];
});
