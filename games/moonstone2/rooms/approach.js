// The way into Larkhollow, west of the plains: the forest thins, the paved road runs between field walls, turns north
// past the signpost and ends at the town wall and its gate, with the town's roofs and Ottoline's tower showing over it.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { offPath, planter, run, tiledGround } from '../../../engine/rooms/openground.js';
import { rng } from '../../../engine/core/util.js';
import { nightSky } from '../../../engine/rooms/outdoors.js';
import { worldMap } from '../world/map.js';

const AREA = { w: 28, d: 15, wallH: 2.6, spawn: { x: 24, y: 3 } };
const WALL_Y = 12.6, GATE = 12;
const ROAD = [[28, 3], [20, 3.1], [15, 3.5], [12.6, 5.6], [12, 8], [12, 12.4]];
const TOWER = { x: GATE, y: 14.95 };
const LAMPS = [[9.2, 11.3], [14.8, 11.3], [16.6, 5.2]];

function things(sprites) {
  const out = [], r = rng(21);
  const put = (kind, x, y, w, d, h, name, more) => {
    const p = makeSprite({ id: `${kind}${out.length}`, name, x, y, w, d, h,
      ...more }, sprites[kind]);
    if (name) p.onStruck = room => room.burst(p.center.x, p.center.y, 30, '160,215,255');
    out.push(p);
    return p;
  };

  // the town wall from edge to edge, and the gate standing a little proud of it
  for (const [from, to] of [[0, GATE - 2.2], [GATE + 2.2, AREA.w]])
    run([from, WALL_Y], [to, WALL_Y], 1.6).forEach(([x, y]) => put('townwall', x, y, 1.6, .7, 1.7, 'Town wall'));
  const gate = put('gatearch', GATE, WALL_Y, 4.6, 1, 3.4, 'Town gate', { use: { x: GATE, y: WALL_Y - 1.2 }, onUse: room => room.game.travel('square') });
  gate.sortY = WALL_Y - .05;

  // the town beyond: only what stands over the wall is seen
  for (const [kind, x] of [['cottage', 3], ['inn', 7.4], ['shop', 17], ['cottage', 21.4], ['inn', 26]])
    put(kind, x, AREA.d - .4, 3, .8, 2.8, null, { solid: false });

  put('tower', TOWER.x, TOWER.y, 2.2, 2.2, 10, null, { solid: false });

  for (const [x, y] of LAMPS) put('lamppost', x, y, .4, .4, 2.4, 'Lamp post');
  put('signpost', 15.4, 5.1, 1.4, .4, 1.3, 'Signpost');

  // field walls along the road, tumbled where they give out toward the forest
  const field = (from, to) => run(from, to, 1.55).forEach(([x, y], i) =>
    put(i % 2 ? 'wallb' : 'wall', x, y, 1.55, .35, .9, 'Stone wall'));
  for (const [y, from, to] of [[1.5, 15, 21.2], [5.1, 18, 21.2]]) {
    field([from, y], [to, y]);
    put('wallend', from, y, .45, .45, 1.2); put('wallend', to, y, .45, .45, 1.2);
    put('wallbroken', to + .95, y, 1.55, .5, .8, 'Broken wall');
  }
  for (const x of [10.2, 13.8]) {
    run([x, 6.6], [x, 9.6], 1.55).forEach(([px, py]) => put('wall', px, py, .35, 1.55, .9, 'Stone wall', { dir: 1 }));
    put('wallend', x, 6.6, .45, .45, 1.2); put('wallend', x, 9.6, .45, .45, 1.2);
  }

  for (const [x, y] of [[9, 12], [15.6, 12]]) put('flowerbush', x + (x < GATE ? -1 : 1), y, 1.2, .5, .8, 'Flowering bush');
  put('log', 22.6, 7.4, 1.6, .5, .5, 'Fallen log'); put('stump', 18.6, 8.2, .8, .7, .5, 'Stump');
  put('rocks', 7.4, 3.4, 1, .7, .4, 'Rocks'); put('boulder', 24.4, 5.4, 1.2, .9, .8, 'Boulder');

  // the forest: thick in the east, thinning to a few trees under the wall
  const trees = [], kinds = ['oak', 'pine', 'pine', 'birch'].map(k => planter(trees, sprites[k]));
  const plant = (x, y) => kinds[Math.floor(r() * kinds.length)](x, y);
  for (let y = 4.4; y < WALL_Y - 1.5; y += 1.8) for (let x = 1; x < AREA.w; x += 2) {
    const at = [x + r() * .8 - .4, y + r() * .7 - .35];
    const thick = at[0] > 22 ? 1 : at[0] > 17 ? .55 : at[0] < 2.5 ? .8 : .12;
    if (r() < thick && offPath(ROAD, ...at) > 2.2 && !out.some(p => Math.hypot(p.x - at[0], p.y - at[1]) < 1.6)) plant(...at);
  }
  for (let i = 0; i < 60; i++) {                        // grass and fern wherever there is room
    const x = 1 + r() * (AREA.w - 2), y = 1.8 + r() * (WALL_Y - 2.6);
    if (offPath(ROAD, x, y) > 1.5 && !out.some(p => Math.hypot(p.x - x, p.y - y) < 1.2))
      put(['longgrass', 'seedgrass', 'fern'][Math.floor(r() * 3)], x, y, .6, .4, .5, null, { solid: false });
  }
  // shadows fall to the right, so among things equally far back the left one is drawn first
  return [...trees, ...out].sort((a, b) => a.x - b.x);
}

export const buildApproach = sprites => makeRoom({
  ...AREA, ...worldMap.at(0, 4), scroll: true, zoom: .7, headroom: 720, backdrop: g => nightSky(g, rng(7), 420, 10), player: sprites.juniper, actions: { cast: sprites.cast },
  floorLook: { paint: tiledGround(sprites.turf, [
    { tile: sprites.earth, path: ROAD, width: 2.5 },                                    // worn verges
    { tile: sprites.cobble, path: ROAD, width: 1.9 },
    { tile: sprites.cobble, patches: [[GATE, 11.4, 1.9], [GATE - 1.6, 11.7, 1], [GATE + 1.6, 11.7, 1]] }]) },
  exits: [{ x: AREA.w, y: 3, r: .9, to: 'w_1_4' }],
  entries: { w_1_4: { x: AREA.w - 1.2, y: 3, to: { x: AREA.w - 3.4, y: 3.1 } }, square: { x: GATE, y: WALL_Y - 1.2, to: { x: GATE, y: WALL_Y - 2.6 } } },
  sky: 'night',
  lights: [...LAMPS.map(([x, y]) => ({ x, y, z: 2, r: 300, col: '255,180,90' })),
    { x: TOWER.x, y: TOWER.y - .9, z: 5, r: 230, col: '255,185,120' }],
}, () => things(sprites));
