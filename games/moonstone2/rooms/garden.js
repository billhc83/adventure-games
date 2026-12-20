// The night garden, through the garden gate off the Fountain Court, as in the first story. Empty for now: the well and the greenhouse are the ways on.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { doorstep, passage } from './school.js';

const ROOM = { w: 11.5, d: 6, wallH: 2.6, spawn: { x: 5.75, y: 0.9 } };
const WALL_H = 0.9;                                  // the garden wall is low: the night shows over it
const GATE = { x: 5.75, y: 0.32 };
const SHED = { x: 1.35, y: 5.2 }, WELL = { x: 6.0, y: 2.9 }, ARCH = { x: 5.15, y: 5.3 }, GREENHOUSE = { x: 9.55, y: 5.25 };

const WALL = {
  face(g, w, h) {
    const r = rng(51), top = h - WALL_H * PPU * COS;
    stonework(g, 0, top, w, h, r, 225);
    g.fillStyle = '#6a6788'; g.fillRect(0, top, w, 9);                       // coping stones
    g.fillStyle = '#9995b4'; g.fillRect(0, top, w, 2);
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, top + 9, w, 3);
    for (const [x, sx, n] of [[20, 45, 120], [w * .37, 40, 90], [w * .62, 55, 110], [w - 25, 45, 120]]) ivy(g, x, top + 16, sx, 26, n, r);
    const foot = g.createLinearGradient(0, h - 22, 0, h); foot.addColorStop(0, 'rgba(8,6,25,0)'); foot.addColorStop(1, 'rgba(8,6,25,.45)');
    g.fillStyle = foot; g.fillRect(0, h - 22, w, 22);
  },
  sideFace: hedges,
};

// Dewy grass, with stepping stones from the gate to the well and on to the shed and the greenhouse.
const LAWN = {
  paint(g, w, h) {
    const r = rng(52), at = (x, y) => [x * PPU, h * (1 - y / ROOM.d)], k = h / (ROOM.d * PPU);
    g.fillStyle = '#142b24'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {                                        // soft patches
      g.fillStyle = `hsla(${135 + r() * 45},${28 + r() * 18}%,${11 + r() * 13}%,.5)`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 40, 10 + r() * 18, 0, 0, 7); g.fill();
    }
    g.lineWidth = 1.5;
    for (let i = 0; i < 2600; i++) {                                       // blades
      const x = r() * w, y = r() * h;
      g.strokeStyle = `hsl(${120 + r() * 45},${30 + r() * 25}%,${17 + r() * 20}%)`;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y - 4 - r() * 5); g.stroke();
    }
    const path = (...pts) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / .48);
        for (let j = 0; j < n; j++) {
          const [x, y] = at(ax + (bx - ax) * j / n + r() * .12 - .06, ay + (by - ay) * j / n + r() * .12 - .06);
          const rx = 19 + r() * 7;
          g.fillStyle = 'rgba(5,10,18,.45)'; g.beginPath(); g.ellipse(x + 2, y + 3, rx, rx * .62 * k, 0, 0, 7); g.fill();
          g.fillStyle = `hsl(${225 + r() * 30},${10 + r() * 8}%,${28 + r() * 11}%)`; g.beginPath(); g.ellipse(x, y, rx, rx * .62 * k, 0, 0, 7); g.fill();
        }
      }
    };
    path([5.75, .75], [4.7, 1.9], [4.55, 3.4], [5.15, 4.7]);
    path([4.5, 3.7], [3.0, 4.2], [1.2, 4.2]);
    path([4.9, 4.4], [7.6, 4.0], [9.55, 4.4]);
    for (let i = 0; i < 150; i++) {                                        // moonflowers in the grass
      const x = r() * w, y = r() * h;
      g.fillStyle = r() > .7 ? 'rgba(255,236,170,.7)' : 'rgba(190,215,255,.6)';
      g.beginPath(); g.arc(x, y, 1 + r() * 1.6, 0, 7); g.fill();
    }
  },
};

// Night sky and hills, the trees past the wall and the school with its clock tower.
function backdrop(g) {
  const r = rng(53), ground = toScreen(0, ROOM.d, 0).y;
  nightSky(g, r, ground, 7.7);
  const x0 = toScreen(0, 0).x;
  for (let i = 0; i < 110; i++) {
    g.fillStyle = `hsl(${150 + r() * 30},30%,${8 + r() * 6}%)`;
    g.beginPath(); g.arc(x0 + r() * ROOM.w * PPU, ground - 36 - r() * 34, 10 + r() * 18, 0, 7); g.fill();
  }
  const tx = toScreen(4.0, 0).x;                        // the clock tower, one window lit
  g.fillStyle = '#1a1533'; g.fillRect(tx - 26, 62, 52, ground - 62);
  g.beginPath(); g.moveTo(tx - 34, 64); g.lineTo(tx, 14); g.lineTo(tx + 34, 64); g.fill();
  g.strokeStyle = 'rgba(150,140,200,.35)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = 'rgba(255,210,130,.85)'; g.beginPath(); g.arc(tx, 86, 10, 0, 7); g.fill();
  g.fillStyle = '#0f2019'; g.fillRect(x0 - 10, ground - 40, ROOM.w * PPU + 20, 44);
}


export const buildGarden = sprites => makeRoom({
  ...ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast },
  entries: { court: { x: GATE.x, y: 0.9, dir: 4 }, greenhouse: { x: GREENHOUSE.x, y: 4.35, dir: 0 }, well: { x: WELL.x + .7, y: 1.8, dir: 0 } },
  wallLook: WALL,
  floorLook: LAWN,
  backdrop,
  window: { x: 7.0 },                                    // moonlight on the lawn
  lights: [{ x: 1.8, y: 4.3, z: 0.8, r: 210 }, { x: WELL.x, y: WELL.y, z: 0.8, r: 220 }, { x: 9.5, y: 4.8, z: 0.9, r: 250 }, { x: GATE.x, y: 0.4, z: 0.2, r: 170 }],
}, () => {
  return [
    doorstep(sprites, 'gate-step', 'Garden gate', GATE.x, 'court', 'gateStep'),
    passage(sprites, 'well', 'well', 'Well', WELL, { w: 1.45, d: 1.15, h: 1.8 }, { x: WELL.x, y: 1.85 }, 'well'),
    passage(sprites, 'greenhouse', 'greenhouse', 'Greenhouse', GREENHOUSE, { w: 2.9, d: 1.0, h: 2.4 }, { x: GREENHOUSE.x, y: 4.35 }, 'greenhouse'),
  ];
});
