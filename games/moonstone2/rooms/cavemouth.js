// The cave entrance, hand-built: cell (6,2) of the outer map. A face of rock closes the north of the cell, and in it the split
// rock with a leather blanket hung in the cleft (art/caves.py `splitrock`); behind it is the Way down (rooms/caves.js).
// She will not walk in on strangers empty-handed: a loaf from Cook gets her through, or Tam being home (docs/caves.md).
import { makeFlat, makeSprite } from '../../../engine/core/props.js';
import { nightSky } from '../../../engine/rooms/outdoors.js';
import { rng } from '../../../engine/core/util.js';
import { makeSmoke } from '../../../engine/rooms/smoke.js';
import { fill } from '../world/fill.js';
import { cellAt } from '../world/cells.js';

const W = 60, D = 30;
export const FACE = 18;                                     // the floor line the rock face stands on
export const DOOR = { x: 30, y: FACE - 1.1 };               // where she stands at the blanket
const NEAR = 8;                                             // how close before she smells supper
const L = 'caves.the-cave-rooms-approved-ou.', C = 'caves.chimneys.';

// The chimneys, out of the grass on the tier above the rock, one for each fire in the caves (rooms/caves.js): [x, y, which
// shape, alight before the flint]. The Great kitchen's smokes; the Cold hearth's is cold until Juniper brings good flint
// (docs/caves.md). They stand just behind the face: any further back and the camera cuts them off while she is at the blanket.
const CHIMNEYS = [[27.1, 21, 'a', true], [33.6, 20.7, 'c', false]];
// each shape's mouth: [sideways from the foot, height] (art/caves.py CHIMNEYS)
const MOUTH = { a: [.3, 1.95], c: [-.28, 2.4] };

function chimneys(sprites) {
  return CHIMNEYS.flatMap(([x, y, kind, lit], i) => {
    const alight = game => lit || !!game.flags.flint_given, [dx, z] = MOUTH[kind];
    // out of reach up there: she looks up at it from the foot of the rock, clear of the blanket
    const use = { x, y: FACE - 2.2 };
    const stack = makeSprite({ id: `chimney${i}`, name: 'Chimney', x, y, w: .8, d: .6, h: z, solid: false, use,
      onUse: room => room.speak(C + (room.game.flags.flint_given ? '003' : alight(room.game) ? '001' : '002')) }, sprites[`chimney_${kind}`]);
    return [stack, makeSmoke({ x, y, z, dx, when: alight })];
  });
}

const welcome = (game) => game.flags.cinder_met || game.flags.tam_home || game.mod.inventory.has('loaf');
function knock(room) {
  if (welcome(room.game)) return room.game.travel('cave-waydown');
  room.game.flags.loaf_wanted = true;
  room.speak(L + '002');
}

export function caveMouth(col, row, sprites) {
  const seed = cellAt(col, row).seed, r = rng(seed);
  // the open ground in front, filled as any other cell, kept clear before the rock
  const ground = fill('plai', seed, sprites, { w: W, d: D, clear: [{ x: DOOR.x, y: 12, w: 12, d: 14 }] });
  const front = ground.props.filter(p => p.y < FACE - 2);
  const put = (list, kind, x, y, w, d, h, more) => list.push(makeSprite({ id: `${kind}-mouth${list.length}`, x, y, w, d, h, ...more }, sprites[kind]));

  // the mountain's foot, from edge to edge: it closes the north of the cell
  const face = [];
  for (let x = 1.6, i = 0; x < W + 1.6; x += 3.5, i++) {
    if (Math.abs(x - DOOR.x) < 3.6) continue;
    const at = FACE + .5 + (i % 3) * .2;
    put(face, i % 2 ? 'crags_b' : 'crags', x, at, 4.2, 1.4, 2.6, { interactive: false });
  }
  // and what grows on the slope above it
  const above = [], high = { solid: false, interactive: false };
  for (let x = 1; x < W; x += 2.3) put(above, ['pine', 'pine', 'oak', 'birch'][Math.floor(r() * 4)], x + r() - .5, FACE + 4 + r() * 5, .7, .6, 3, high);
  // no tree standing among the chimneys, or close behind them
  const open = above.filter(p => p.y > FACE + 8 || !CHIMNEYS.some(([x]) => Math.abs(p.x - x) < 1.8));
  open.sort((a, b) => b.y - a.y);

  // fallen stone and fern along the foot of the face, either side of the way in
  for (const [kind, dx, y, w, d, h] of [['boulder', -6.2, FACE - .7, 1.4, 1, 1.2], ['rocks', -4.8, FACE - 1.3, .9, .6, .5],
    ['boulder', 5.6, FACE - .6, 1.4, 1, 1.2], ['rocks', 7.4, FACE - 1.1, .9, .6, .5]]) put(front, kind, DOOR.x + dx, y, w, d, h);
  for (const [dx, y] of [[-3.9, FACE - 1.1], [4.1, FACE - 1.2], [-8, FACE - 1], [9, FACE - .9]])
    put(front, 'fern', DOOR.x + dx, y, .7, .5, .4, { solid: false, interactive: false });

  const rock = makeSprite({ id: 'splitrock', name: 'Split rock', x: DOOR.x, y: FACE, w: 6.4, d: 1.2, h: 3, use: DOOR, onUse: knock }, sprites.splitrock);
  rock.sortY = FACE - .3;
  rock.onItem = (room, h) => h.type === 'inventory' && h.id === 'loaf' ? (knock(room), true) : false;

  // the first time she comes near, before she knows whose supper it is
  const smell = makeFlat({ id: 'supper', x: DOOR.x, y: FACE, w: 0, d: 0, solid: false, interactive: false }, () => {});
  smell.update = (dt, room) => {
    const f = room.game.flags, pl = room.player;
    if (f.supper_smelt || f.cinder_met || f.tam_home || room.say || Math.hypot(pl.x - DOOR.x, pl.y - DOOR.y) > NEAR) return;
    f.supper_smelt = true;
    room.speak(L + '001');
  };

  return { zoom: .7, headroom: 720, backdrop: g => nightSky(g, rng(seed), 420, 10), sky: 'night',
    lights: [{ x: DOOR.x, y: FACE - .7, z: .8, r: 260, col: '255,150,60' }],       // round the blanket's edge
    entries: { 'cave-waydown': { x: DOOR.x, y: DOOR.y - .1, dir: 0, to: { x: DOOR.x, y: DOOR.y - 2.4 } } },
    // shadows fall to the right, so among things equally far back the left one is drawn first
    props: [...open, ...chimneys(sprites), ...face, ...[...front, rock].sort((a, b) => a.x - b.x), smell] };
}
