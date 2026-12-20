// The spiral stair from the library up into the tower, as in the first story. Empty for now.
import { makeSprite, stamp } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { makeWallSpot } from '../../../engine/core/props.js';
import { doorstep, passage } from './school.js';
import { STONE, floor, BOARDS } from './towerlook.js';
import { button, smallThing } from './people.js';

const ROOM = { w: 8.5, d: 5, wallH: 4.3, spawn: { x: 4.2, y: 0.9 } };
const DOOR = { x: 4.2, y: 0.32 }, STAIR = { x: 6.062, y: 4.7 };
const TOP = { x: 5.02, z: 3.4 };                     // the lit door at the head of the stair

// Up the stair: along the treads, which lie against the back wall, rising as she goes, and into the lit door at the head.
// (The same distance from the camera all the way, so she stays the same size, and the door is made tall enough for her.) Heights are the model's: 7 risers of .15 to the
// landing, then 6 of .15 back along the upper flight.
const FOOT = { x: 3.9, y: 4.3 };
const CLIMB = [
  { ...FOOT, z: 0 },
  ...Array.from({ length: 7 }, (_, i) => ({ x: 4.0 + i * .4, y: 4.72, z: (i + 1) * .15 })),
  { x: 7.4, y: 4.75, z: 1.05 }, { x: 8.0, y: 4.82, z: 1.05 },
  ...Array.from({ length: 6 }, (_, i) => ({ x: 7.86 - i * .38, y: 4.84, z: 1.05 + (i + 1) * .15 })),
  { x: 5.5, y: 4.86, z: 1.95 }, { x: TOP.x, y: 4.98, z: 1.95, fade: 'out' },
];
// Coming down is the same way back: out of the door, and down.
const DESCEND = [{ ...CLIMB.at(-1), fade: 'in' }, ...CLIMB.slice(0, -1).reverse().map(p => ({ ...p, fade: null }))];

const ARCH = { x: 7.38, w: 1.32, h: .94 };            // the arch under the landing, bricked in when the tower was rebuilt (the model's own: art/stairs.py)
const SCONCES = [[0.5, 1.4], [7.9, 2.3]];             // the right-hand one hangs higher, clear of the landing


export const buildTowerStairs = sprites => makeRoom({
  ...ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
  entries: { library: { x: DOOR.x, y: 0.9, dir: 4 }, clockroom: { ...DESCEND[0], ride: DESCEND.slice(1), dir: 0 } },
  wallLook: STONE(71),
  floorLook: floor(ROOM, 72, 225, 10, 20, 0.6),
  window: { x: 2.9 },
  decor: [{ sprite: sprites.window, x: 2.9, z0: 1.0 }, ...SCONCES.map(([x, z0]) => ({ sprite: sprites.sconce, x, z0 }))],
  glows: SCONCES.map(([x, z0]) => ({ x: x - .15, y: ROOM.d - .1, z: z0 + .5, r: 85 })),
  lights: [{ x: TOP.x, y: 4.8, z: TOP.z - .1, r: 230 }, { x: STAIR.x, y: 3.6, z: 1.0, r: 280 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 180 }],
  onArrive(room) {
    if (room.game.flags.seeking && !room.game.flags.scroll_found) room.game.flags.arch_seen = true;     // the glow ends here: the arch is in this room
  },
}, () => {
  return [
    doorstep(sprites, 'library-door', 'Door to the library', DOOR.x, 'library'),
    ...archAndScroll(sprites),
    button(sprites, { x: 2.6, y: 2.6 }),
    stair(sprites),
  ];
});

// The stair, in two states: the arch under the landing bricked in, or open on its dark recess (art/stairs.py).
// Everything else in the two sprites is identical, so the stair does not move when the arch opens.
function stair(sprites) {
  const def = { id: 'stair', name: 'Tower stair', ...STAIR, w: 4.5, d: 0.6, h: 3.95, use: { x: FOOT.x, y: 3.7 },
    onUse: room => { room.game.sound.play('step'); room.ride(CLIMB, r => r.game.travel('clockroom')); } };
  const filled = makeSprite(def, sprites.towerstairFilled), open = makeSprite(def, sprites.towerstairOpen);
  const draw = filled.draw;
  filled.draw = (ctx, room) => (room.game.flags.arch_open ? open.draw : draw)(ctx, room);
  return filled;
}

// The arch's click spot (the picture is the stair's); the scroll lies in the dark behind it until it is taken.
function archAndScroll(sprites) {
  const scrollArt = sprites.towerScroll;                // named here, while the room is built, so art.js knows the room uses it
  const arch = makeWallSpot({ id: 'arch', name: 'Arch', lean: 0, x: ARCH.x, w: ARCH.w, h: ARCH.h, z0: 0, use: { x: ARCH.x, y: 3.9 } }, ROOM.d, ROOM.w, ROOM.wallH);
  const scroll = smallThing({ id: 'scroll', name: 'Scroll', x: ARCH.x, y: 4.82, z: .02, r: 26, sortY: 4.3, shown: g => g.flags.arch_open && !g.flags.scroll_found, use: { x: ARCH.x, y: 3.6 },
    onUse: room => {
      const f = room.game.flags;
      if (!f.arch_open || f.scroll_found) return;
      f.scroll_found = true;
      room.game.mod.inventory.add('scroll');
      room.speak('scroll.take');
    },
    draw: (ctx, a, room) => {
      stamp(ctx, scrollArt, a.x, a.y);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,220,140,${.15 + .08 * Math.sin(room.t * 3)})`; ctx.beginPath(); ctx.ellipse(a.x, a.y - 4, 34, 14, 0, 0, 7); ctx.fill(); ctx.restore();
    } });
  return [arch, scroll];
}
