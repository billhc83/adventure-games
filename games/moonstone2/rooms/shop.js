// Inside the shop on Larkhollow's square: the flower shop of Clover Dibble, who wants a hushbell (docs/build/larkhollow-trail.md, Part A).
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS } from '../../../engine/core/proj.js';
import { inWall } from '../../../engine/core/walldecor.js';
import { rng } from '../../../engine/core/util.js';
import { button, smallThing } from './people.js';
import { makeClover } from './folk.js';

const ROOM = { w: 10, d: 5.6, wallH: 2.6, spawn: { x: 5, y: .9 } };
const DOOR = { x: 5, y: .32 };

// Pale plaster under dark beams, over a wainscot of boards.
const WALL = {
  face(g, w, h) {
    const r = rng(51), dado = h - .9 * PPU * COS;
    g.fillStyle = '#8a7658'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,235,200' : '40,24,10'},${r() * .07})`; g.beginPath(); g.ellipse(r() * w, r() * dado, 3 + r() * 20, 2 + r() * 9, 0, 0, 7); g.fill(); }
    for (let x = 0; x < w; x += 26) { g.fillStyle = `hsl(24,42%,${19 + r() * 8}%)`; g.fillRect(x + 1, dado, 24, h - dado); }
    g.fillStyle = '#35200f';
    g.fillRect(0, 0, w, 16); g.fillRect(0, dado - 8, w, 10);
    for (let x = 0; x < w; x += w / 4) g.fillRect(x - 7, 0, 14, dado);
    g.fillRect(w - 14, 0, 14, dado);
    const foot = g.createLinearGradient(0, h - 24, 0, h); foot.addColorStop(0, 'rgba(20,8,4,0)'); foot.addColorStop(1, 'rgba(20,8,4,.5)');
    g.fillStyle = foot; g.fillRect(0, h - 24, w, 24);
  },
  sideFace(g, quad) {
    const dado = .9 / ROOM.wallH;
    quad(0, 1, 0, 1, '#66563f');
    for (let s = 0, i = 0; s < .99; s += .05, i++) quad(s + .002, Math.min(1, s + .048), 0, dado, `hsl(24,40%,${i % 2 ? 15 : 18}%)`);
    quad(0, 1, dado, dado + .03, '#2a180b');
    quad(0, 1, .95, 1, '#2a180b');
    for (const s of [0, .5, .975]) quad(s, s + .025, dado, 1, '#2a180b');
  },
  cap: '#8a6a48',
};

// On the counter: the empty bell-jar, the order book with a hushbell sketched in it, and the honey pot (nothing in it).
// Each is a sprite of its own (art/shop/), stood on the counter's top, and clicked within `r` of its middle.
const COUNTER = { x: 5.2, y: 3.7 }, TOP = 1.02;

function onCounter(sprites) {
  const item = (id, name, dx, dy, r) => {
    const sprite = sprites[id], x = COUNTER.x + dx, y = COUNTER.y + dy;
    return smallThing({ id, name, x, y, z: TOP, r, sortY: 3.2, use: { x: 5.2, y: 2.8 }, draw: (ctx, a) => {
      const m = sprite.meta, k = PPU / m.ppu;
      ctx.drawImage(sprite.dirs[0].img, a.x - m.anchorX * k, a.y - m.anchorY * k, m.size * k, m.size * k);
    } });
  };
  return [
    item('bell-jar', 'Bell-jar', -.48, .03, 26),
    item('order-book', 'Order book', .04, -.04, 26),
    item('honey-pot', 'Honey pot', .50, -.02, 22),
  ];
}

function things(sprites) {
  const thing = (id, name, kind, x, y, w, d, h, use, line) =>
    makeSprite({ id, name, x, y, w, d, h, use, ...(line && { onUse: room => room.speak(line) }) }, sprites[kind]);
  const door = makeSprite({ id: 'door', name: 'Door to the square', solid: false, ...DOOR, w: 1.9, d: .6, h: .1,
    use: { x: DOOR.x, y: .45 }, onUse: room => room.game.travel('square') }, sprites.hallStep);
  const rug = makeSprite({ id: 'rug', x: 5, y: 2.3, w: 2.4, d: 1.5, h: .07, solid: false }, sprites.rug);
  door.sortY = rug.sortY = ROOM.d;                       // flat on the floor: anyone standing on them is drawn over
  return [
    door, rug,
    thing('counter', 'Counter', 'shop-counter', COUNTER.x, COUNTER.y, 1.7, .85, TOP, { x: 5.2, y: 2.8 }),
    thing('shelves', 'Shelves', 'shelves', 2, 5.2, 1.45, .45, 1.7, { x: 2, y: 4.4 }),
    thing('spices', 'Spice shelf', 'spiceShelf', 7.6, 5.25, 1.1, .4, 1.25, { x: 7.6, y: 4.4 }),
    thing('sacks', 'Sacks and apples', 'sacks', 8.9, 3.4, 1.4, .7, .65, { x: 7.9, y: 3 }),
    makeClover(sprites),
    ...onCounter(sprites),
    button(sprites),
  ];
}

export const buildShop = sprites => makeRoom({
  ...ROOM, player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
  entries: { square: { x: DOOR.x, y: .9, dir: 4 } },
  art: ['cloverGive'],                                   // first asked for in the trade: unpacked with the room, or Clover blinks out
  wallLook: WALL,
  decor: [{ ...inWall(sprites.window, 4.8), z0: .95 }, { sprite: sprites.herbs, x: 3.3, z0: 1.5 },
    ...[.5, 9.2].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
  glows: [.5, 9.2].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 85 })),
  lights: [{ x: 5, y: 3.4, z: 1, r: 300 }, { x: 2, y: 4.6, z: 1, r: 220 }, { x: 8.2, y: 4.4, z: 1, r: 220 }, { x: DOOR.x, y: .5, z: .2, r: 180 }],
}, () => things(sprites));
