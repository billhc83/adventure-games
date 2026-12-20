// The foot of the clock tower: a stone stair climbing to a high door, with three steps fallen out, and a little wall clock that stopped,
// set in gem, the moment the Heartstone left its cradle.
import { makeSprite, makeWallSpot, stamp } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { STONE, floor } from './towerlook.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 8.5, d: 5, wallH: 3.75, spawn: { x: 4.2, y: 0.9 } };
const DOOR = { x: 4.2, y: 0.32 }, STAIR = { x: 6.062, y: 4.555 };
const TOP = { x: 5.14, z: 3.0 };                     // the lit door at the head of the stair

const SCONCES = [[0.5, 1.4], [7.9, 2.3]];             // the right-hand one hangs higher, clear of the landing

export const buildTowerStairs = sprites => makeRoom(definition(sprites), () => {
  const props = [];

  const step = makeSprite({ id: 'library-door', name: 'Door to the library', solid: false, ...DOOR, w: 1.9, d: 0.6, h: 0.1,
    use: { x: DOOR.x, y: 0.45 },
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('library'); } }, sprites.hallStep);
  step.sortY = ROOM.d;
  props.push(step);

  const stair = makeSprite({ id: 'stair', name: 'Tower stair', ...STAIR, w: 4.5, d: 0.95, h: 3.6,
    use: { x: 3.9, y: 3.0 },
    onUse: (room) => {
      if (!room.game.flags.stairGrown) return room.speak('tower.stair.broken');
      room.game.sound.play('step');
      room.game.travel('clockroom');
    },
    onItem: (room, h, p) => {
      if (room.game.flags.stairGrown || h.type !== 'powers' || h.id !== 'bloom') return false;
      room.game.flags.stairGrown = true;
      room.game.sound.play('grow');
      room.burst(p.center.x, p.center.y, 80, '140,255,170');
      room.speak('tower.stair.grown');
      return true;
    } }, sprites.towerStair);
  const broken = stair.draw;
  stair.draw = (ctx, room) => {
    if (!room.game.flags.stairGrown) return broken(ctx, room);
    ctx.drawImage(sprites.towerStairGrown.dirs[0].img, stair.rect.x, stair.rect.y, stair.rect.w, stair.rect.h);
  };
  props.push(stair);

  props.push(makeWallSpot({ id: 'gem-clock', name: 'Little clock', lean: 0, x: 1.4, w: 0.8, z0: 0.9, h: 1.0, use: { x: 1.4, y: 4.3 },
    onUse: (room) => room.speak('tower.gemclock'),
    paint: (ctx, p) => stamp(ctx, sprites.gemClock, p.center.x, p.center.y, { scale: 1.25, shadow: .5 }) }, ROOM.d, ROOM.w, ROOM.wallH));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 2.4, y: 1.6,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('towerstairs'),
    hints: (room) => [room.game.flags.stairGrown ? 'frog.tower.up' : 'frog.tower.stair'],
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-tower',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { library: { x: DOOR.x, y: 0.9, dir: 4 }, clockroom: { x: 3.9, y: 3.0, dir: 0 } },
    wallLook: STONE(71),
    floorLook: floor(ROOM, 72, 225, 10, 20, 0.6),
    window: { x: 2.9 },
    decor: [{ sprite: sprites.window, x: 2.9, z0: 1.0 }, ...SCONCES.map(([x, z0]) => ({ sprite: sprites.sconce, x, z0 }))],
    glows: [...SCONCES.map(([x, z0]) => ({ x: x - .15, y: ROOM.d - .1, z: z0 + .5, r: 85 })), { x: TOP.x, y: 4.9, z: TOP.z, r: 120 }],
    lights: [{ x: TOP.x, y: 4.8, z: TOP.z - .1, r: 230 }, { x: STAIR.x, y: 3.6, z: 1.0, r: 280 }, { x: 1.8, y: 4.4, z: 1.2, r: 190 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 180 }],
    onArrive(room) {
      if (room.game.flags.seenTower) return;
      room.game.flags.seenTower = true;
      room.speak('tower.enter');
    },
  };
}
