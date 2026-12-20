// Juniper's bedroom, off the hallway, as in the first story. Empty for now: a window and the door out.
import { makeRoom } from '../../../engine/core/room.js';
import { inWall } from '../../../engine/core/walldecor.js';
import { doorway, furniture } from './school.js';

const SCONCES = [.32, 7.68];
const ROOM = { w: 8, d: 6, wallH: 2.6, window: { x: 1.35, z0: 1.2 }, door: { x: 6.7, w: 1.3, h: 2.2 }, spawn: { x: 4, y: 1.2 } };

export const buildBedroom = sprites => makeRoom({
  ...ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast },
  entries: { hallway: { x: ROOM.door.x, y: 5.0, dir: 0 } },
  decor: [{ sprite: sprites.window, x: ROOM.window.x, z0: ROOM.window.z0 }, inWall(sprites.doorInside, ROOM.door.x),
    ...SCONCES.map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
  glows: SCONCES.map(x => ({ x: x - .15, y: 5.9, z: 1.9, r: 80 })),
  lights: [{ x: 2.85, y: 5.2, z: 1.0, r: 190 }, { x: 0.9, y: 4.7, z: 1.1, r: 140 }, { x: 6.5, y: 2.2, z: 0.3, r: 200 }, { x: 7.4, y: 5.4, z: 1.7, r: 260 }],
}, () => [
  ...furniture(sprites, [['rug', 4.1, 2.9, 2.8, 2.9, .07, 1], ['bed', 1.35, 4.6, 1.77, 1.9, 1.4], ['bedsideTable', 2.85, 5.65, .68, .54, .75],
    ['bookshelf', 5.0, 5.6, 1.73, .7, 1.9], ['desk', 6.6, 2.0, 1.4, .77, 1.0], ['chest', 1.35, 2.95, 1.0, .7, .8]]),
  doorway(ROOM, 'door', 'Door', ROOM.door, 'hallway'),
]);
