// The first part of the tower, above the library, as in the first story: the clock room. Empty for now; stairs go on up to the top of the tower.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { doorstep, passage } from './school.js';
import { STONE, floor, BOARDS } from './towerlook.js';

const ROOM = { w: 10, d: 5.6, wallH: 2.6, spawn: { x: 5, y: 0.9 } };
const DOOR = { x: 5, y: 0.32 }, GEARS = { x: 1.9, y: 4.5 }, LIFT = { x: 8.2, y: 4.0 }, CRADLE = { x: 4.9, y: 2.9 };

export const buildClockRoom = sprites => makeRoom({
  ...ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast },
  entries: { towerstairs: { x: DOOR.x, y: 0.9, dir: 4 }, rafters: { x: 7.6, y: 2.8, dir: 0 } },
  wallLook: STONE(81),
  floorLook: floor(ROOM, 82, 222, 12, 21, 0.55),
  window: { x: 6.7 },
  decor: [{ sprite: sprites.window, x: 6.7, z0: 1.0 }, ...[0.4, 9.6].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
  glows: [0.4, 9.6].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 85 })),
  lights: [{ x: GEARS.x, y: 4.2, z: 1.0, r: 240 }, { x: CRADLE.x, y: CRADLE.y, z: 0.8, r: 260 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 180 }],
}, () => {
  return [
    doorstep(sprites, 'stairs-down', 'Stair down', DOOR.x, 'towerstairs'),
    passage(sprites, 'liftDry', 'lift', 'Stairs up', LIFT, { w: 1.45, d: 1.05, h: 2.6 }, { x: 7.6, y: 2.8 }, 'rafters'),
  ];
});
