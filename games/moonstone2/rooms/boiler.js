// The boiler room under the kitchen, as in the first story. Empty for now; the stair goes up to the kitchen.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { doorstep, passage } from './school.js';

const ROOM = { w: 9, d: 5.4, wallH: 2.6, spawn: { x: 2.2, y: 3.0 } };
const STAIR = { x: 1.1, y: 4.5 }, VALVE = { x: 3.0, y: 4.4 }, BOILER = { x: 4.5, y: 4.55 }, BOARD = { x: 6.9, y: 4.85 };
const PLATE = { x: 8.35, w: 0.8, z0: 1.0, h: 0.75 };
const PAINTING = { x: 5.65, w: 0.7, z0: 1.05, h: 0.8 };
const OLD_PIPE = 3.75;            // the older pipe, out of the boiler and straight up to the Heartstone's cradle

// Old stone, hung with copper pipes, and the brass plate by the gauges.
const WALL = {
  face(g, w, h) {
    const r = rng(91);
    stonework(g, 0, 0, w, h, r, 20);
    const pipe = (pts, wide) => {
      g.lineJoin = 'round'; g.lineCap = 'butt';
      for (const [width, col] of [[wide + 4, '#2a140a'], [wide, '#8a4a22'], [wide * .3, 'rgba(255,200,140,.45)']]) {
        g.strokeStyle = col; g.lineWidth = width; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
      }
    };
    pipe([[0, 30], [w, 30]], 16);
    pipe([[1.9 * PPU, 0], [1.9 * PPU, h * .55], [2.9 * PPU, h * .55]], 11);
    pipe([[5.15 * PPU, 30], [5.15 * PPU, h * .5], [BOILER.x * PPU, h * .5]], 13);
    for (const [width, col] of [[18, '#14201a'], [13, '#4f6b52'], [4, 'rgba(190,230,200,.4)']]) {
      g.strokeStyle = col; g.lineWidth = width; g.beginPath(); g.moveTo(OLD_PIPE * PPU, 0); g.lineTo(OLD_PIPE * PPU, h * .5); g.lineTo(BOILER.x * PPU, h * .5); g.stroke();
    }
    g.fillStyle = '#2f4436'; for (const y of [22, h * .25]) g.fillRect(OLD_PIPE * PPU - 12, y, 24, 7);
    const px = (PLATE.x - PLATE.w / 2) * PPU, ph = PLATE.h * PPU * COS, py = h - (PLATE.z0 + PLATE.h) * PPU * COS, pw = PLATE.w * PPU;
    g.fillStyle = '#a8802f'; g.fillRect(px, py, pw, ph);
    g.strokeStyle = '#e6c66a'; g.lineWidth = 3; g.strokeRect(px + 3, py + 3, pw - 6, ph - 6);
    for (let i = 0; i < 3; i++) {                                           // three little dials
      const x = px + pw * (i + .5) / 3, y = py + ph * .58;
      g.fillStyle = '#f1e2b8'; g.beginPath(); g.arc(x, y, pw * .13, 0, 7); g.fill();
      g.strokeStyle = '#4a3320'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (i - 1) * 5, y - 7); g.stroke();
    }
    g.fillStyle = '#4a3320'; g.fillRect(px + pw * .2, py + 9, pw * .6, 3);
    const foot = g.createLinearGradient(0, h - 30, 0, h); foot.addColorStop(0, 'rgba(10,4,2,0)'); foot.addColorStop(1, 'rgba(10,4,2,.6)');
    g.fillStyle = foot; g.fillRect(0, h - 30, w, 30);
  },
  sideFace(g, quad) {
    const r = rng(92);
    quad(0, 1, 0, 1, '#1d1512');
    for (let row = 0; row < 14; row++) for (let s = -(row % 2) * .06; s < 1; s += .12)
      quad(Math.max(0, s + .006), Math.min(1, s + .114), row / 14 + .006, (row + 1) / 14 - .006, `hsl(${16 + r() * 14},14%,${16 + r() * 9}%)`);
    quad(0, 1, .84, .89, '#7a401e'); quad(0, 1, .875, .887, '#c98a55');
  },
};

// Brick underfoot, black with old coal dust round the firebox.
const FLOOR = {
  paint(g, w, h) {
    const r = rng(93), k = h / (ROOM.d * PPU), size = 0.55 * PPU;
    g.fillStyle = '#170d0a'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += size * k / 2, row++) for (let x = -(row % 2) * size / 2; x < w; x += size) {
      g.fillStyle = `hsl(${10 + r() * 14},${24 + r() * 14}%,${17 + r() * 9}%)`;
      g.fillRect(x + 1.5, y + 1, size - 3, size * k / 2 - 2);
    }
    for (let i = 0; i < 900; i++) {
      const x = BOILER.x * PPU + (r() - .5) * r() * 560, y = h * (1 - BOILER.y / ROOM.d) + r() * r() * h * .6;
      g.fillStyle = `rgba(4,3,4,${.25 + r() * .5})`; g.beginPath(); g.ellipse(x, y, 1 + r() * 5, 1 + r() * 3, 0, 0, 7); g.fill();
    }
  },
};

function backdrop(g) {
  const top = toScreen(0, ROOM.d, ROOM.wallH).y;
  g.fillStyle = '#0c0706'; g.fillRect(0, 0, 1280, top + 40);
}


export const buildBoiler = sprites => makeRoom({
  ...ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast },
  entries: { kitchen: { x: 2.0, y: 3.2, dir: 2 } },
  wallLook: WALL,
  floorLook: FLOOR,
  backdrop,
  decor: [{ sprite: sprites.sconce, x: 0.3, z0: 1.4 }],
  glows: [{ x: 0.15, y: ROOM.d - .1, z: 1.9, r: 85 }],
  lights: [{ x: STAIR.x, y: 4.0, z: 1.0, r: 200 }, { x: BOILER.x, y: 3.8, z: 0.6, r: 280 }, { x: 8.3, y: 4.8, z: 1.3, r: 150 }, { x: 4.0, y: 1.6, z: 0.2, r: 170 }],
}, () => {
  return [
    passage(sprites, 'boilerStairs', 'stairs', 'Stairs', STAIR, { w: 1.2, d: 1.1, h: 2.0 }, { x: 1.9, y: 3.4 }, 'kitchen'),
  ];
});
