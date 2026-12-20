// The library on the ground floor of the tower, as in the first story. Empty for now, until the story
// settles what goes in it: the way in is from the hallway, and the stair up is closed off.
import { makeRoom } from '../../../engine/core/room.js';
import { inWall } from '../../../engine/core/walldecor.js';
import { panelled, doorway, furniture } from './school.js';

const ROOM = { w: 9, d: 6, wallH: 2.6, spawn: { x: 1.1, y: 4.8 } };
const HALL = { x: 1.1, w: 1.2, h: 2.15 }, STAIR = { x: 7.85, w: 1.5, h: 2.25 };
const SCONCES = [.25, 6.55];
const WALLS = panelled({ wallH: ROOM.wallH, seed: 71, plaster: '#8d9a8a', hue: 28 });

export const buildLibrary = sprites => makeRoom({
  ...ROOM, player: sprites.juniper, actions: { cast: sprites.cast },
  entries: { towerstairs: { x: STAIR.x, y: 4.8, dir: 0 }, hallway: { x: HALL.x, y: 4.8, dir: 0 } },
  wallLook: WALLS,
  decor: [inWall(sprites.doorTower, HALL.x), inWall(sprites.stairDoor, STAIR.x), ...SCONCES.map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
  glows: [...SCONCES.map(x => ({ x: x - .15, y: 5.9, z: 1.9, r: 80 }))],
  lights: [{ x: 0.9, y: 5.2, z: 1.2, r: 200 }, { x: 4.4, y: 4.8, z: 1.0, r: 230 }, { x: STAIR.x, y: 5.9, z: 1.1, r: 120 }],
}, () => {
  return [
    ...furniture(sprites, [['rug', 4.4, 2.7, 2.8, 2.9, .07, 1], ['libraryShelf', 2.66, 5.5, 1.68, .5, 2.3], ['libraryShelf', 4.5, 5.5, 1.68, .5, 2.3],
      ['ladder', 5.9, 5.56, .95, .85, 2.19], ['readingDesk', 6.6, 2.3, 1.3, .7, 1.09], ['readingChair', 3.5, 2.6, .7, .6, 1.33], ['globe', 1.2, 2.4, .63, .55, 1.2]]),
    doorway(ROOM, 'hall-door', 'Hallway door', HALL, 'hallway'),
    doorway(ROOM, 'stairs', 'Spiral stair', { ...STAIR, z0: -.4, h: STAIR.h + .5, use: { x: STAIR.x, y: 5.3 } }, 'towerstairs'),
  ];
});
