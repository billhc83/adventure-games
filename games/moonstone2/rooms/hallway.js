// The school's hallway: the bedroom, the library (under the tower) and the court all open off it, as in the first story. Empty for now.
import { makeRoom } from '../../../engine/core/room.js';
import { inWall } from '../../../engine/core/walldecor.js';
import { panelled, doorway, furniture } from './school.js';

const ROOM = { w: 9, d: 6, wallH: 2.6, spawn: { x: 1.2, y: 4.8 } };
const BEDROOM = { x: 1.2, w: 1.3, h: 2.2 }, TOWER = { x: 4.7, w: 1.35, h: 2.25 }, COURT = { x: 7.5, w: 1.6, h: 2.3 };
const WALLS = panelled({ wallH: ROOM.wallH, seed: 61, plaster: '#b09b72', hue: 22 });

export const buildHallway = sprites => makeRoom({
  ...ROOM, player: sprites.juniper, actions: { cast: sprites.cast },
  entries: { bedroom: { x: BEDROOM.x, y: 4.8, dir: 0 }, court: { x: COURT.x, y: 4.8, dir: 0 }, library: { x: TOWER.x, y: 4.8, dir: 0 } },
  wallLook: WALLS,
  decor: [inWall(sprites.doorJuniper, BEDROOM.x), inWall(sprites.doorTower, TOWER.x), inWall(sprites.doorCourt, COURT.x),
    { sprite: sprites.banner, x: 3.58, z0: .55 }, { sprite: sprites.pictures, x: 6.02, z0: 1.18 }, { sprite: sprites.portrait, x: 2.8, z0: 1.0 },
    { sprite: sprites.sconce, x: 0.3, z0: 1.4 }, { sprite: sprites.sconce, x: 8.7, z0: 1.4 }],
  glows: [{ x: 0.15, y: 5.9, z: 1.9, r: 80 }, { x: 8.55, y: 5.9, z: 1.9, r: 80 }],
  lights: [{ x: 0.9, y: 5.2, z: 1.2, r: 220 }, { x: 8.1, y: 5.2, z: 1.2, r: 220 }, { x: 4.6, y: 2.2, z: 0.3, r: 240 }],
}, () => {
  return [
    ...furniture(sprites, [['rug', 4.6, 2.9, 2.8, 2.9, .07, 1], ['sideTable', 2.8, 5.7, .78, .46, 1.1], ['gemLamp', 6.0, 5.55, .4, .4, 1.45],
      ['armour', .6, 2.9, .9, .56, 2.2], ['plant', 8.35, 3.4, .56, .54, .92]]),
    doorway(ROOM, 'bedroom-door', 'Your room', BEDROOM, 'bedroom'),
    doorway(ROOM, 'library-door', 'Library door', TOWER, 'library'),
    doorway(ROOM, 'court-door', 'Court door', COURT, 'court'),
  ];
});
