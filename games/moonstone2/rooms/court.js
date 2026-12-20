// The Fountain Court, the middle of the school, built like Larkhollow's square: open ground under the sky with real
// buildings standing on it, seen at the same size. Along the back, west to east: the academy (one big building: the
// library and its tower stand off the left edge, out of sight; in view are the hallway with its court door, and the
// headmistress's study; the bedroom wing rises behind), the kitchen, the garden gate with the night garden beyond it,
// and the archive. The way out to the square is the gap at the front. Empty for now.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { planter, tiledGround } from '../../../engine/rooms/openground.js';
import { rng } from '../../../engine/core/util.js';
import { toScreen } from '../../../engine/core/proj.js';
import { scaffoldAndOwl, finishOwl } from './work.js';
import { nightSky } from '../../../engine/rooms/outdoors.js';
import { button } from './people.js';
import { makeTobin } from './folk.js';

const AREA = { w: 22, d: 10, wallH: 2.6, spawn: { x: 11, y: 3 } };
const BACK = 7.4;                                         // where the row of buildings stands
const OUT = { x: 11, y: 1.9, r: .6 };                      // the way back out to the square
const HALL = { x: 3.4 }, STUDY = { x: 8.3 }, KITCHEN = { x: 12.6 }, GARDEN = { x: 16.2 }, ARCHIVE = { x: 19.8 };
const STAND = BACK - 1.4;                                 // how far in front of the buildings one stands at a door

function things(sprites) {
  const out = [], r = rng(41);
  const put = (kind, x, y, w, d, h, name, more) => {
    const p = makeSprite({ id: `${kind}${out.length}`, name, x, y, w, d, h,
      ...more }, sprites[kind]);
    if (name) p.onStruck = room => room.burst(p.center.x, p.center.y, 30, '160,215,255');
    out.push(p);
    return p;
  };
  // a cottage is clicked anywhere, and she walks to its door
  const cottage = ({ x }, name, onUse) => put('cottage', x, BACK, 3.2, 1.8, 2.8, name, { use: { x: x - .6, y: STAND }, onUse });
  // the academy: drawn once, and answering as two parts, each walking to its own door
  put('academy', HALL.x, BACK, 1, 1, 6, null, { solid: false });
  const part = (x0, x1, name, door, onUse) => {
    const p = makeSprite({ id: `academy-${name}`, name, x: HALL.x, y: BACK, w: 1, d: 1, h: 3, use: { x: door, y: STAND }, onUse }, sprites.academy);
    const hit = p.hit, sx0 = toScreen(x0, 0).x, sx1 = toScreen(x1, 0).x;
    p.hit = (sx, sy) => sx >= sx0 && sx < sx1 && hit(sx, sy);
    p.draw = () => {};
    Object.assign(p, { x: (x0 + x1) / 2, w: x1 - x0, d: 2.2, solid: true, sortY: BACK - 1.1 });       // it stands in the way
    out.push(p);
  };
  part(0, 6.0, 'Hallway door', HALL.x, room => room.game.travel('hallway'));
  part(6.0, 10.6, 'Study door', STUDY.x, room => room.game.travel('study'));
  cottage(KITCHEN, 'Kitchen door', room => room.game.travel('kitchen'));
  cottage(ARCHIVE, 'Archive door', room => room.game.travel('archive'));

  // the garden gate between two clipped hedges, and the night garden behind it
  const gate = put('gate', GARDEN.x, BACK, 2.2, .3, 2.0, 'Garden gate', { use: { x: GARDEN.x, y: STAND }, onUse: room => room.game.travel('garden') });
  gate.sortY = BACK - .05;
  for (const x of [GARDEN.x - 1.55, GARDEN.x + 1.55]) put('hedge', x, BACK, 1.1, .7, 1.4, null);
  for (const [kind, x, y] of [['flowerbush', 15.4, 8.3], ['berrybush', 17.1, 8.4], ['flowerbush', 15.6, 9.2], ['flowerbush', 17.0, 9.2], ['bush', 14.8, 8.8], ['bush', 17.6, 8.8]])
    put(kind, x, y, 1.1, .6, .8, null);
  for (const x of [15.2, 17.4]) put('lamppost', x, 8.3, .4, .4, 2.4, null);

  put('lamppost', 4.9, 4.6, .4, .4, 2.4, 'Lamp post'); put('lamppost', 14.4, 4.6, .4, .4, 2.4, 'Lamp post');
  out.push(...scaffoldAndOwl(sprites, { put }));            // the fountain with its unfinished owl, and the sagging scaffold beside it

  // rooftops hide the near side; trees close the back and the sides, so the court sits among the buildings
  [1.2, 4.5, 7.6, 14.4, 17.5, 20.8].forEach((x, i) => put(i % 2 ? 'rooftopred' : 'rooftop', x, i % 3 ? .7 : .45, 2.8, 2, 1.6, null));
  const trees = [], kinds = ['oak', 'pine', 'pine', 'birch'].map(k => planter(trees, sprites[k]));
  const plant = (x, y) => kinds[Math.floor(r() * kinds.length)](x, y);
  for (const [y, from] of [[AREA.d - .5, .4], [AREA.d - 1.7, 1.2]]) for (let x = from; x < AREA.w; x += 1.6) plant(x + r() * .4 - .2, y);
  for (const x of [.5, AREA.w - .5]) for (const y of [2.6, 4.2, 5.8, 7.4, 9]) plant(x, y);
  out.push(button(sprites, { x: 10, y: 3.4 }), makeTobin(sprites));
  return [...trees, ...out].sort((a, b) => a.x - b.x);       // shadows fall to the right: draw the left one first
}

export const buildCourt = sprites => makeRoom({
  ...AREA, scroll: true, zoom: .7, headroom: 450,
  backdrop: g => nightSky(g, rng(7), 330, 7), player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
  floorLook: { paint: tiledGround(sprites.cobble, [
    { tile: sprites.turf, patches: [[GARDEN.x, 8.6, 2.6], [GARDEN.x, 9.6, 2.6], [.5, 3.4, 1.6], [21.5, 3.4, 1.6], [2, 9.8, 2], [20, 9.8, 2]] },
    { tile: sprites.cobble, path: [[GARDEN.x, BACK - 1], [GARDEN.x, 9.6]], width: 1 }]) },
  exits: [{ ...OUT, to: 'square' }],
  entries: { square: { x: OUT.x, y: 3, to: { x: 11, y: 4.4 } }, hallway: { x: HALL.x, y: STAND }, study: { x: STUDY.x, y: STAND }, kitchen: { x: KITCHEN.x - .6, y: STAND },
    archive: { x: ARCHIVE.x - .6, y: STAND }, garden: { x: GARDEN.x, y: STAND } },
  sky: 'night',
  lights: [{ x: 4.9, y: 4.6, z: 2, r: 300, col: '255,180,90' }, { x: 14.4, y: 4.6, z: 2, r: 300, col: '255,180,90' },
    { x: 15.2, y: 8.3, z: 2, r: 160, col: '255,200,120' }, { x: 17.4, y: 8.3, z: 2, r: 160, col: '255,200,120' },
    ...[HALL, KITCHEN, STUDY, ARCHIVE].map(({ x }) => ({ x, y: BACK - 1.3, z: .9, r: 170, col: '255,190,100' }))],
  onArrive(room) {
    const f = room.game.flags;
    if (f.scaffold_braced && !f.owl_done) finishOwl(room);        // braced and then left: the owl is finished, and the stick is back
  },
}, () => things(sprites));
