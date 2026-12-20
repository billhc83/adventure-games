// Larkhollow's square, through the gate from the south: stone houses along the back and turned in at the sides, a well
// in the middle, and along the near side only rooftops, so there is a street's other side that hides nobody. The shop
// door leads indoors. A lane at the back leads to Ottoline's tower, and walking up toward it the view draws back to
// take in the whole of it.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { planter, tiledGround } from '../../../engine/rooms/openground.js';
import { rng } from '../../../engine/core/util.js';
import { nightSky } from '../../../engine/rooms/outdoors.js';

const AREA = { w: 22, d: 15.5, wallH: 2.6, spawn: { x: 11, y: 3 } };
const BACK = 11.6, ROAD = [[11, 0], [11, 10.6]];
const OUT = { x: 11, y: 1.9, r: .6 };                      // the way back out: the item bar hides the floor below
const SHOP = { x: 7.9, door: .95 };
const TOWER = { x: 11, y: 12.8 };
export const SHOP_STEP = { x: SHOP.x + SHOP.door, y: BACK - 1.55 };
const INN_STEP = { x: 14.5, y: BACK - 1.55 };                          // the Sleeping Lark     // where one stands to go in
const SCHOOL_GATE = { x: 11, y: BACK }, SCHOOL_STEP = { x: 11, y: BACK - 1.5 };
const LAMPS = [[6.8, 8.8], [15.8, 8.8]];

function things(sprites) {
  const out = [], r = rng(31);
  const put = (kind, x, y, w, d, h, name, more) => {
    const p = makeSprite({ id: `${kind}${out.length}`, name, x, y, w, d, h,
      ...more }, sprites[kind]);
    if (name) p.onStruck = room => room.burst(p.center.x, p.center.y, 30, '160,215,255');
    out.push(p);
    return p;
  };
  // a house is clicked anywhere, and she walks to its door
  const house = (kind, x, y, w, d, door, name, onUse) =>
    put(kind, x, y, w, d, 2.8, name, { use: door, onUse: onUse ?? (room => room.speak('square.shut')) });

  house('cottage', 4.2, BACK, 3.2, 1.8, { x: 3.6, y: BACK - 1.4 }, 'Cottage');
  house('shop', SHOP.x, BACK, 3.5, 1.9, SHOP_STEP, 'Shop', room => room.game.travel('shop'));
  house('inn', 14.5, BACK, 4.4, 2.1, INN_STEP, 'Inn', room => room.game.travel('inn'));
  house('cottage', 18.6, BACK, 3.2, 1.8, { x: 18, y: BACK - 1.4 }, 'Cottage');
  house('housewest', 2, 6.6, 2.8, 2.4, { x: 4, y: 5.4 }, 'House');
  house('houseeast', 20, 6.6, 2.8, 2.4, { x: 18, y: 5.4 }, 'House');
  [1.2, 4.5, 7.6, 14.4, 17.5, 20.8].forEach((x, i) => put(i % 2 ? 'rooftopred' : 'rooftop', x, i % 3 ? .7 : .45, 2.8, 2, 1.6, null));

  put('tower', TOWER.x, TOWER.y, 2.2, 2.2, 10, 'Tower', { use: SCHOOL_STEP });

  // the school's gate, in the row of houses between the shop and the inn; the Fountain Court is through it
  put('gatearch', SCHOOL_GATE.x, SCHOOL_GATE.y, 2.7, 1, 3, 'School gate', { use: SCHOOL_STEP, onUse: room => room.game.travel('court') });

  put('well', 11, 7.4, 1.45, 1.15, 1.8, 'Well');
  for (const [x, y] of LAMPS) put('lamppost', x, y, .4, .4, 2.4, 'Lamp post');
  put('sacks', 6.6, 10.1, 1.3, .6, .65, 'Sacks and apples');
  put('bench', 14.8, 6.2, 1.3, .55, .5, 'Stone bench');
  put('flowerbush', 15.8, 10.4, 1.1, .6, .8, 'Flowering bush'); put('berrybush', 2.4, 9.8, 1.1, .6, .8, 'Berry bush');
  put('bush', 20, 9.8, 1.2, .7, .8, 'Bush');

  // trees behind the houses and at the corners, so the town sits in the forest
  const trees = [], kinds = ['oak', 'pine', 'pine', 'birch'].map(k => planter(trees, sprites[k]));
  const plant = (x, y) => kinds[Math.floor(r() * kinds.length)](x, y);
  for (const [y, from] of [[AREA.d - .5, .4], [AREA.d - 1.7, 1.2]]) for (let x = from; x < AREA.w; x += 1.6)
    if (y > TOWER.y + 2 || Math.abs(x - TOWER.x) > 1.8) plant(x + r() * .4 - .2, y);     // none through the tower
  for (const x of [.5, AREA.w - .5]) for (const y of [3.4, 9.4, 11]) plant(x, y);
  return [...trees, ...out].sort((a, b) => a.x - b.x);       // shadows fall to the right: draw the left one first
}

export const buildSquare = sprites => makeRoom({
  ...AREA, scroll: true, zoom: .7, headroom: 610, backdrop: g => nightSky(g, rng(7), 420, 7), player: sprites.juniper, actions: { cast: sprites.cast },
  floorLook: { paint: tiledGround(sprites.cobble, [
    { tile: sprites.turf, patches: [[.5, 3.4, 1.6], [21.5, 3.4, 1.6], [1, 11, 2.2], [21, 11, 2.2], [.5, 14, 3], [4, 14.4, 2.5],
      [8, 14.6, 2.5], [12, 14.6, 2.5], [16, 14.6, 2.5], [20, 14.4, 3], [2.4, 9.8, 1.2], [19.8, 9.8, 1.2]] },
    { tile: sprites.cobble, path: ROAD, width: 2 }]) },
  exits: [{ ...OUT, to: 'approach' }],
  entries: { approach: { x: OUT.x, y: 3, to: { x: 11, y: 4.4 } }, shop: { x: SHOP_STEP.x, y: SHOP_STEP.y }, inn: { x: INN_STEP.x, y: INN_STEP.y }, court: { x: SCHOOL_STEP.x, y: SCHOOL_STEP.y, to: { x: 11, y: 8.6 } } },
  sky: 'night',
  lights: [...LAMPS.map(([x, y]) => ({ x, y, z: 2, r: 300, col: '255,180,90' })),
    { x: TOWER.x, y: TOWER.y - .9, z: 5, r: 230, col: '255,185,120' },          // the stone in its cradle
    { x: TOWER.x, y: TOWER.y - 1.2, z: 1, r: 150, col: '255,190,100' },
    ...[4.2, SHOP.x, 14.5, 18.6].map(x => ({ x, y: BACK - 1.3, z: .9, r: 170, col: '255,190,100' }))],   // from the windows
}, () => things(sprites));
