// The testing ground, out on the plains: what stood in the old grounds room, rebuilt as three hand-built cells of the outer
// map (world/world.js HAND). `testField` (1,4), the first cell out of Larkhollow: the test doors, the fishing pond, the hedge
// garden and the paddock. `testYard` (2,4): the escort pen, the crooked tree and the ledge. `hushbellRing` (1,6): the flower in
// its circle of trees. Each is filled like any other cell, kept clear where these things stand.
import { makeFlat, makeSprite } from '../../../engine/core/props.js';
import { toGround, toScreen } from '../../../engine/core/proj.js';
import { run } from '../../../engine/rooms/openground.js';
import { makeLedge } from '../../../engine/rooms/ledge.js';
import { makePond } from '../../../engine/rooms/water.js';
import { makeNearSource } from '../../../engine/rooms/near.js';
import { makeFishing } from '../../../engine/mechanics/fishing/index.js';
import { nightSky } from '../../../engine/rooms/outdoors.js';
import { rng } from '../../../engine/core/util.js';
import { fill } from '../world/fill.js';
import { cellAt } from '../world/cells.js';
import { escortPieces } from './escort.js';
import { button, croakAt } from './people.js';
import { bloomKit } from './bloomhall.js';
import { waterTestDoors } from './waterhall.js';

const W = 60, D = 30;
// the test doors stand in a row north of the clear lane
const door = x => ({ x, y: 20.6 });
const GEMTEST = door(6), BLOOMTEST = door(9), ROOTTEST = door(12), CAVETEST = door(15), LOOKSTEST = door(18), WATERTEST = door(21), LOFTTEST = door(24);
const POND = { x: 43, y: 8.4, rx: 2.7, ry: 1.6 }, TACKLE = { x: 39.4, y: 6.4 };
const TREE = { x: 45, y: 21.5 };                          // the middle of the hollow under its roots
const LEDGE_Y = 22.5, STEPS = 14;                         // where the ledge's face stands, and its way up
const PEN_AT = { x: 5, y: -4 };                           // the escort pen, shifted from where escort.js lays it out
// The hushbell, found by ear (docs/build/near-sound.md), in its clearing. Heard from about 14 units away.
const RING = { x: 18, y: 8, rx: 5, ry: 3.8 };
const HUSHBELL = { x: RING.x, y: RING.y, range: 14 };

// a point each cell must be walkable to (tools/check-world.mjs)
export const SPOTS = { 'test-field': { x: LOOKSTEST.x, y: LOOKSTEST.y - 1.4 }, 'test-yard': { x: 40, y: 7 }, 'hushbell-ring': { x: HUSHBELL.x - .8, y: HUSHBELL.y + .3 } };

// The things of one cell: `put` a model, then `cell()` for the filled ground round them.
function maker(sprites) {
  const out = [];
  // w and d are the floor it blocks; `more` can turn it (dir) or let her walk through it (solid: false)
  const put = (kind, x, y, w, d, h, name, more) => {
    const p = makeSprite({ id: `t-${kind}${out.length}`, name, x, y, w, d, h, ...more }, sprites[kind]);
    if (name) p.onStruck = room => room.burst(p.center.x, p.center.y, 30, '160,215,255');   // sparks where she points
    out.push(p);
  };
  return { out, put };
}
function cell(col, row, sprites, clear, out, { under = [], lights = [] } = {}) {
  const c = cellAt(col, row);
  const ground = fill(c.type, c.seed, sprites, { w: W, d: D, clear });
  // shadows fall to the right, so among things equally far back the left one is drawn first
  return { ...ground, lights, props: [...under, ...[...ground.props, ...out].sort((a, b) => a.x - b.x)] };
}
const box = (west, east, south, north) => ({ x: (west + east) / 2, y: (south + north) / 2, w: east - west, d: north - south });

// The flower itself, a small pale bell on a stem, and the sound and shimmer that lead her to it. Taking it ends both.
function hushbell(HUSHBELL) {
  const at = () => toScreen(HUSHBELL.x, HUSHBELL.y);
  const source = makeNearSource({ id: 'hushbell-near', x: HUSHBELL.x, y: HUSHBELL.y, z: .35, range: HUSHBELL.range, sound: 'hushbell', gone: f => f.hushbell_found, shimmer: (ctx, x, y, level) => {
    const t = performance.now() / 1000;                       // a few tiny white-gold sparks over the bell, brighter and bigger as she nears
    for (let i = 0; i < 6; i++) {
      const a = i * 2.1 + t * (.6 + i * .11), r = 10 + (i % 3) * 7, tw = .5 + .5 * Math.sin(t * 3 + i * 1.7);
      ctx.fillStyle = `rgba(255,${236 - i * 6},${190 - i * 12},${(.1 + level * .85) * tw})`;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y - 6 + Math.sin(a) * r * .6, .8 + level * 1.8, 0, 7); ctx.fill();
    }
  } });
  const flower = makeFlat({ id: 'hushbell', name: 'Hushbell', x: HUSHBELL.x, y: HUSHBELL.y, w: .5, d: .4, use: { x: HUSHBELL.x - .8, y: HUSHBELL.y + .3 },
    onUse: room => { room.game.flags.hushbell_found = true; source.off(); room.game.mod.inventory.add('hushbell'); room.speak('hushbell.take'); } }, (ctx, p, room) => {
    p.gone = !!room.game.flags.hushbell_found;
    if (p.gone) return;
    const a = at();
    ctx.strokeStyle = '#4f7a46'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(a.x + 2, a.y - 8, a.x - 1, a.y - 15); ctx.stroke();
    ctx.fillStyle = '#d8e6f4'; ctx.beginPath(); ctx.moveTo(a.x - 6, a.y - 12); ctx.quadraticCurveTo(a.x - 1, a.y - 24, a.x + 5, a.y - 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(a.x - .5, a.y - 11, 1.6, 0, 7); ctx.fill();
  });
  flower.flat = false; flower.sortY = HUSHBELL.y; flower.gone = false;
  flower.hit = (sx, sy) => !flower.gone && Math.hypot(sx - at().x, sy - at().y + 12) < 24;
  return [source, flower];
}

export function testField(col, row, sprites) {
  const { out, put } = maker(sprites), r = rng(12);
  const soft = { solid: false };
  // lengths of hedge or fence from one corner to another, and the pieces that stand on the corners
  const hedgeRow = (from, to) => run(from, to, 1.55).forEach(([x, y]) =>
    from[0] === to[0] ? put('hedge', x, y, .45, 1.55, .8, null, { dir: 1 }) : put('hedge', x, y, 1.55, .45, .8));
  const railRow = (from, to) => run(from, to, 1.55).forEach(([x, y]) =>
    from[0] === to[0] ? put('fence', x, y, .2, 1.55, .8, null, { dir: 1 }) : put('fence', x, y, 1.55, .2, .8));

  // the hedge garden: hedges on three sides, a way in from the south
  const [west, east, south, north] = [9, 16.2, 5.2, 10], [gapW, gapE] = [11.6, 13.6];
  hedgeRow([west, north], [east, north]); hedgeRow([west, south], [west, north]); hedgeRow([east, south], [east, north]);
  hedgeRow([west, south], [gapW, south]); hedgeRow([gapE, south], [east, south]);
  for (const x of [west, east]) for (const y of [south, north]) put('hedgeend', x, y, .45, .45, .8);
  for (const x of [gapW, gapE]) put('hedgeend', x, south, .45, .45, .8);
  put('flowerbush', 10, 9, 1.2, .7, .8, 'Flowering bush'); put('flowerbush', 15.2, 9, 1.2, .7, .8, 'Flowering bush');
  put('berrybush', 10, 6.2, 1.2, .7, .8, 'Berry bush'); put('flatstone', 12.6, 7.6, 1, .7, .2, 'Flat stone');
  put('seedgrass', 14.8, 6.6, .8, .6, .8, null, soft);

  // the paddock: rails round it, a shut gate at the front and a gap beside it
  const [left, right, front, back] = [35, 42.75, 20, 24.65], [gate, gapEnd] = [38.87, 41.3];       // whole lengths of rail apart
  railRow([left, back], [right, back]); railRow([left, front], [left, back]); railRow([right, front], [right, back]);
  railRow([left, front], [gate - .77, front]); railRow([gapEnd, front], [right, front]);
  put('gate', gate, front, 1.6, .2, 1, 'Gate');
  for (const [x, y] of [[left, front], [left, back], [right, front], [right, back], [gapEnd, front]]) put('fencepost', x, y, .2, .2, .8);
  for (const [x, y] of [[36.6, 23.4], [37.4, 22.8], [41, 21.2], [41.6, 23.6], [40.2, 23.4]]) put('longgrass', x, y, .8, .6, .5, null, soft);
  put('stump', 39.4, 22.2, .8, .7, .5, 'Stump');

  // the pond: reeds along the far shore and the sides, stones at the near corners, lilies on the water
  const pond = makePond({ ...POND, bank: sprites.sand, name: 'Pond', onUse: () => {},
    onStruck: (room) => { pond.splash(room); room.burst(pond.center.x, pond.center.y, 30, '160,215,255'); } });
  out.push(pond);
  // a test fishing spot, to prove the tool (the real spots, fish and lines come with the lake town): the stick, string and hook lie in a bundle; the hook sets the has_hook flag by the pond
  const bundle = makeFlat({ id: 'tackle', name: 'Bundle', x: TACKLE.x, y: TACKLE.y, w: .6, d: .5, use: { x: TACKLE.x, y: TACKLE.y - .7 }, onUse: room => {
    const inv = room.game.mod.inventory, get = ['stick', 'string', 'hook'].filter(i => !inv.has(i));
    get.forEach(i => inv.add(i)); room.game.flags.has_hook = true; room.speak(get.length ? 'tackle.take' : 'tackle.empty');
  } }, (ctx, p) => { const a = toScreen(p.x, p.y); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(a.x - 10, a.y - 8, 20, 9); ctx.strokeStyle = '#d8d4c4'; ctx.strokeRect(a.x - 10, a.y - 8, 20, 9); });
  bundle.flat = false; bundle.sortY = TACKLE.y;
  bundle.hit = (sx, sy) => { const a = toScreen(TACKLE.x, TACKLE.y); return Math.abs(sx - a.x) < 16 && Math.abs(sy - a.y + 4) < 14; };
  out.push(bundle, ...makeFishing({
    id: 'fishing', region: POND, water: pond, sounds: { bite: 'bite' },
    spots: [
      { x: POND.x - 1, y: POND.y + .2, r: .8, fish: [{ id: 'sprat', weight: 1 }] },
      { x: POND.x + 1, y: POND.y - .3, r: .7, fish: [{ id: 'mullet', weight: 2 }, { id: 'gurnard', weight: 1 }], when: g => g.flags.hushbell_found },
    ],
    rod: h => h?.type === 'combine' && h.id === 'pole',
    enabled: g => !!g.flags.has_hook || g.mod.inventory.has('hook'),      // an older save that holds the hook has it
    onDisabled: room => room.speak('fishing.nohook'),
    onCatch: (room, spot, id) => {
      const inv = room.game.mod.inventory;
      if (inv.has(id)) return room.speak('fishing.already', { fish: id });
      inv.add(id); room.speak('fishing.caught', { fish: id });
    },
    onNothing: room => room.speak('fishing.nothing'),
    onFar: room => room.speak('fishing.far'),
  }));
  for (const [x, y] of [[-2.5, 1.1], [-1.6, 1.8], [1.7, 1.7], [2.5, 1.2], [-2.9, -.5], [3, -.4]]) put('cattail', POND.x + x, POND.y + y, .8, .6, 1.3, null, soft);
  for (const [kind, x, y] of [['waterlily', -1.2, .5], ['lilypad', 1.3, .5], ['lilypad', .9, -.6], ['lilypad', -1.5, -.5]]) put(kind, POND.x + x, POND.y + y, .8, .6, .1, null, soft);
  put('rocks', POND.x - 2.6, POND.y - 1.4, 1, .7, .4, 'Rocks'); put('flatstone', POND.x + 2.3, POND.y - 1.2, 1, .7, .2, 'Flat stone');

  // a test door to the Gem Hall (docs/heartwood-gem.md), until the Heartwood has its way in; it also hands over what the hall needs:
  // a stick and a sail (to make the scrubber), the sea-gem (`gem_taken`, as the Water Hall will set it) and Seek. placeholder: art to come
  const gemDoor = makeFlat({ id: 'gem-test-door', name: 'Gem Hall (test)', x: GEMTEST.x, y: GEMTEST.y, w: 1.2, d: .8, use: { x: GEMTEST.x, y: GEMTEST.y - 1 }, onUse: room => {
    const f = room.game.flags, inv = room.game.mod.inventory, first = !f.gem_test_taken;
    f.gem_test_taken = true; f.gem_taken = true;
    for (const i of ['stick', 'sail']) inv.add(i);
    room.game.mod.powers.learn('seek');
    room.speak(first ? 'gemtest.enter' : 'gemtest.again');
    room.next = [r => r.game.travel('gemgate')];
  } }, (ctx, p) => { const a = toScreen(p.x, p.y); ctx.fillStyle = '#34344e'; ctx.fillRect(a.x - 22, a.y - 40, 44, 40); ctx.strokeStyle = '#a566e0'; ctx.lineWidth = 3; ctx.strokeRect(a.x - 22, a.y - 40, 44, 40);
    ctx.fillStyle = '#3fd0c8'; ctx.beginPath(); ctx.arc(a.x, a.y - 22, 8, 0, 7); ctx.fill(); });
  gemDoor.flat = false; gemDoor.sortY = GEMTEST.y;
  gemDoor.hit = (sx, sy) => { const a = toScreen(GEMTEST.x, GEMTEST.y); return Math.abs(sx - a.x) < 26 && sy > a.y - 44 && sy < a.y + 4; };
  out.push(gemDoor);
  // a test door to the Bloom Hall (docs/heartwood-bloom.md), until the Heartwood has its way in; it hands over the pole net, Gust and the four seed packets
  const bloomDoor = makeFlat({ id: 'bloom-test-door', name: 'Bloom Hall (test)', x: BLOOMTEST.x, y: BLOOMTEST.y, w: 1.2, d: .8, use: { x: BLOOMTEST.x, y: BLOOMTEST.y - 1 }, onUse: room => {
    const f = room.game.flags, first = !f.bloom_test_taken;
    f.bloom_test_taken = true; bloomKit(room.game);
    room.speak(first ? 'bloomtest.enter' : 'bloomtest.again');
    room.next = [r => r.game.travel('bloomhall')];
  } }, (ctx, p) => { const a = toScreen(p.x, p.y); ctx.fillStyle = '#2e4a2a'; ctx.fillRect(a.x - 22, a.y - 40, 44, 40); ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.strokeRect(a.x - 22, a.y - 40, 44, 40);
    ctx.fillStyle = '#d8e6f4'; ctx.beginPath(); ctx.arc(a.x, a.y - 22, 8, 0, 7); ctx.fill(); });
  bloomDoor.flat = false; bloomDoor.sortY = BLOOMTEST.y;
  bloomDoor.hit = (sx, sy) => { const a = toScreen(BLOOMTEST.x, BLOOMTEST.y); return Math.abs(sx - a.x) < 26 && sy > a.y - 44 && sy < a.y + 4; };
  out.push(bloomDoor);
  // a test door to the Root Hall (docs/heartwood-root.md), until the Heartwood has its way in: a stick and a sail (for the scrubber), a sack of
  // good earth and Root. placeholder: art to come
  const rootDoor = makeFlat({ id: 'root-test-door', name: 'Root Hall (test)', x: ROOTTEST.x, y: ROOTTEST.y, w: 1.2, d: .8, use: { x: ROOTTEST.x, y: ROOTTEST.y - 1 }, onUse: room => {
    const f = room.game.flags, inv = room.game.mod.inventory, first = !f.root_test_taken;
    f.root_test_taken = true;
    for (const i of ['stick', 'sail', 'sack_earth']) inv.add(i);
    room.game.mod.powers.learn('root');
    room.speak(first ? 'roottest.enter' : 'roottest.again');
    room.next = [r => r.game.travel('rootgate')];
  } }, (ctx, p) => { const a = toScreen(p.x, p.y); ctx.fillStyle = '#2a2014'; ctx.fillRect(a.x - 22, a.y - 40, 44, 40); ctx.strokeStyle = '#6fbf4a'; ctx.lineWidth = 3; ctx.strokeRect(a.x - 22, a.y - 40, 44, 40);
    ctx.strokeStyle = '#8fdc6a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x, a.y - 32); ctx.lineTo(a.x, a.y - 14); ctx.moveTo(a.x, a.y - 14); ctx.lineTo(a.x - 9, a.y - 5); ctx.moveTo(a.x, a.y - 14); ctx.lineTo(a.x + 9, a.y - 5); ctx.stroke(); });
  rootDoor.flat = false; rootDoor.sortY = ROOTTEST.y;
  rootDoor.hit = (sx, sy) => { const a = toScreen(ROOTTEST.x, ROOTTEST.y); return Math.abs(sx - a.x) < 26 && sy > a.y - 44 && sy < a.y + 4; };
  out.push(rootDoor);
  // a test door to the ground sampler (rooms/looks.js)
  const looksAt = LOOKSTEST, looksDoor = makeFlat({ id: 'looks-test-door', name: 'Grounds (test)', ...looksAt, w: 1.2, d: .8, use: { x: looksAt.x, y: looksAt.y - 1 }, onUse: room => room.game.travel('looks') }, (ctx, p) => {
    const a = toScreen(p.x, p.y); ctx.fillStyle = '#2e3a2a'; ctx.fillRect(a.x - 22, a.y - 40, 44, 40); ctx.strokeStyle = '#c8b070'; ctx.lineWidth = 3; ctx.strokeRect(a.x - 22, a.y - 40, 44, 40);
    for (const [i, c] of ['#2c5a22', '#7a5a34', '#c9a86a', '#1c3a1c', '#6f8f4a', '#7c7e84'].entries()) { ctx.fillStyle = c; ctx.fillRect(a.x - 17 + (i % 3) * 12, a.y - 33 + Math.floor(i / 3) * 14, 10, 12); } });
  looksDoor.flat = false; looksDoor.sortY = looksAt.y;
  looksDoor.hit = (sx, sy) => { const a = toScreen(looksAt.x, looksAt.y); return Math.abs(sx - a.x) < 26 && sy > a.y - 44 && sy < a.y + 4; };
  out.push(looksDoor);
  // a test door down to the cave settlement (docs/build/areas/cave-settlement.md), kept until the designer has walked the real way (the split rock, rooms/cavemouth.js). placeholder: art to come
  const caveDoor = makeFlat({ id: 'cave-test-door', name: 'Caves (test)', ...CAVETEST, w: 1.2, d: .8, use: { x: CAVETEST.x, y: CAVETEST.y - 1 }, onUse: room => room.game.travel('cave-waydown') }, (ctx, p) => {
    const a = toScreen(p.x, p.y); ctx.fillStyle = '#2a211a'; ctx.fillRect(a.x - 22, a.y - 40, 44, 40); ctx.strokeStyle = '#e08a3a'; ctx.lineWidth = 3; ctx.strokeRect(a.x - 22, a.y - 40, 44, 40);
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(a.x, a.y - 16, 9, Math.PI, 0); ctx.fill(); });
  caveDoor.flat = false; caveDoor.sortY = CAVETEST.y;
  caveDoor.hit = (sx, sy) => { const a = toScreen(CAVETEST.x, CAVETEST.y); return Math.abs(sx - a.x) < 26 && sy > a.y - 44 && sy < a.y + 4; };
  out.push(caveDoor);
  out.push(...waterTestDoors(WATERTEST, LOFTTEST));             // test doors to the Water Hall and to Whelk's net-loft (rooms/waterhall.js)
  out.push(button(sprites, { x: 6, y: 16 }));
  for (let i = 0; i < 30; i++) {                        // a little more grass round the garden and the pond
    const x = 8 + r() * 40, y = 2.5 + r() * 9;
    if (!out.some(p => Math.hypot(p.x - x, p.y - y) < 1.3) && !pond.blocks(x, y, .7)) put(r() < .7 ? 'longgrass' : 'seedgrass', x, y, .6, .4, .5, null, soft);
  }

  const under = out.filter(p => p === pond);             // the water is flat: everything stands in front of it
  const clear = [box(8, 17.2, 4, 11), box(34, 44, 19, 26), box(38, 47.5, 4.5, 11.5), box(3.5, 26.5, 18, 23.5)];
  const below = p => ({ x: p.x, y: p.y - 1.4 });
  return { ...cell(col, row, sprites, clear, out.filter(p => p !== pond), { under }),
    actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing, fishcast: sprites.fishcast, fishreel: sprites.fishreel },
    entries: { gemgate: below(GEMTEST), bloomhall: below(BLOOMTEST), rootgate: below(ROOTTEST), looks: below(LOOKSTEST), waterquay: below(WATERTEST), netloft: below(LOFTTEST) } };
}

export function testYard(col, row, sprites) {
  const { out, put } = maker(sprites);
  const soft = { solid: false };
  // The crooked tree. What stops her is traced round its roots, leaving a lane up the middle into the hollow between
  // the two legs. It is sorted by the back of the hollow, so she is drawn in front of it while she stands in there.
  put('gemtree', TREE.x, TREE.y, 1, 1, 8, 'Crooked tree', { solid: false, use: { x: TREE.x, y: TREE.y - 1 } });
  const tree = out.at(-1), hit = tree.hit;
  tree.sortY = TREE.y + 1.2;
  tree.hit = (sx, sy) => {                              // a click on the lane is a click on the ground: she walks in
    const g = toGround(sx, sy);
    return !(Math.abs(g.x - TREE.x) < .9 && g.y > TREE.y - 2.5 && g.y < TREE.y + 1) && hit(sx, sy);
  };
  // [west, east, south, north] of each piece, from the middle of the hollow: the legs, their toes, and the back
  for (const [w, e, s, n] of [[-4.2, -1.15, -1.25, 1.1], [1.15, 4.2, -1.25, 1.1], [-2.9, -1.25, -1.8, -1.25], [1.25, 3, -1.8, -1.25], [-2.5, 2.7, 1, 2.2]])
    out.push(makeFlat({ id: `root${out.length}`, x: TREE.x + (w + e) / 2, y: TREE.y + (s + n) / 2, w: e - w, d: n - s, solid: true }, () => {}));

  // up on the ledge
  put('flatstone', 8, 25, 1, .7, .2, 'Flat stone'); put('mushrooms', 19, 24.6, .4, .3, .3, 'Mushrooms');
  for (const [x, y] of [[6, 24.8], [17, 25.4], [22, 24.8]]) put('fern', x, y, .7, .5, .4, null, soft);
  const ledge = makeLedge({ y: LEDGE_Y, from: 5, to: 24, back: D, stairs: [STEPS],
    art: { faces: [sprites.cliff, sprites.cliffb], end: sprites.cliffend, steps: sprites.steps } });
  out.push(...escortPieces(sprites, PEN_AT), button(sprites, { x: 6, y: 16 }));

  const clear = [box(3.5, 26, 19.5, 27), box(40, 50.5, 18.5, 25), box(33, 46, 5, 11)];
  return { ...cell(col, row, sprites, clear, out, { under: ledge, lights: [{ x: TREE.x, y: TREE.y, z: 1, r: 420, col: '255,214,140' }] }),     // only what really shines: the hollow
    actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing } };
}

export function hushbellRing(col, row, sprites) {
  const { out, put } = maker(sprites);
  // the circle of trees, open toward the lane to the north
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    if (Math.abs(a - Math.PI / 2) < .5) continue;
    put(['oak', 'pine', 'birch', 'pine'][i % 4], RING.x + Math.cos(a) * RING.rx, RING.y + Math.sin(a) * RING.ry, .7, .6, 3, 'Tree');
  }
  out.push(...hushbell(HUSHBELL), button(sprites, { x: RING.x - 2, y: 16 }),
    croakAt({ x: HUSHBELL.x, y: HUSHBELL.y, range: HUSHBELL.range * .4, line: 'frog.hushbell', when: g => !g.flags.hushbell_found }));     // Button croaks at the ring as she nears it
  return cell(col, row, sprites, [box(RING.x - 6, RING.x + 6, 3, 14)], out);
}
