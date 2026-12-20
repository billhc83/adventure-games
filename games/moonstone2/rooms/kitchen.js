// The kitchen, off the Fountain Court, as in the first story. Empty for now; the hatch by the pantry goes down to the boiler room.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { doorstep, passage, furniture } from './school.js';
import { button } from './people.js';
import { makeCook } from './folk.js';

const ROOM = { w: 10, d: 5.6, wallH: 2.6, spawn: { x: 5, y: 0.9 } };
const DOOR = { x: 5, y: 0.32 };
const STOVE = { x: 3.5, y: 4.95 }, COOK = { x: 5.9, y: 3.6 }, HATCH = { x: 8.6, y: 2.4 };
const RING = { x: 4.3, y: 3.9, rx: 0.55, ry: 0.4 };

// Warm plaster under dark beams, with a band of tiles where the splashes go.
const WALL = {
  face(g, w, h) {
    const r = rng(81), tiles = h - 0.95 * PPU * COS;
    g.fillStyle = '#6b4a42'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,220,180' : '30,12,10'},${r() * .07})`; g.beginPath(); g.ellipse(r() * w, r() * tiles, 3 + r() * 20, 2 + r() * 9, 0, 0, 7); g.fill(); }
    const size = 30;
    for (let y = tiles, row = 0; y < h; y += size, row++) for (let x = 0; x < w; x += size) {
      g.fillStyle = (row + Math.round(x / size)) % 2 ? `hsl(${196 + r() * 14},30%,${30 + r() * 7}%)` : `hsl(36,30%,${58 + r() * 8}%)`;
      g.fillRect(x + 1, y + 1, size - 2, size - 2);
    }
    g.fillStyle = '#3a2016';
    g.fillRect(0, 0, w, 16); g.fillRect(0, tiles - 7, w, 9);
    for (let x = 0; x < w; x += w / 5) g.fillRect(x - 7, 0, 14, tiles);
    g.fillRect(w - 14, 0, 14, tiles);
    g.fillStyle = 'rgba(255,220,170,.18)'; g.fillRect(0, tiles - 7, w, 2);
    const foot = g.createLinearGradient(0, h - 24, 0, h); foot.addColorStop(0, 'rgba(20,6,6,0)'); foot.addColorStop(1, 'rgba(20,6,6,.5)');
    g.fillStyle = foot; g.fillRect(0, h - 24, w, 24);
  },
  sideFace(g, quad) {                                                       // the same wall, seen edge on
    const r = rng(82), dado = 0.95 / ROOM.wallH;
    quad(0, 1, 0, 1, '#4e342f');
    for (let row = 0; row < 3; row++) for (let s = 0, i = 0; s < .99; s += .055, i++)
      quad(s + .003, Math.min(1, s + .052), row * dado / 3 + .006, (row + 1) * dado / 3, (row + i) % 2 ? `hsl(203,30%,${22 + r() * 6}%)` : `hsl(36,24%,${42 + r() * 8}%)`);
    quad(0, 1, dado, dado + .03, '#2a1610');
    quad(0, 1, .95, 1, '#2a1610');
    for (const s of [0, .5, .975]) quad(s, s + .025, dado, 1, '#2a1610');
  },
  cap: '#8a6450',
};

// Terracotta flags, with the round black scorch by the oven door.
const FLOOR = {
  paint(g, w, h) {
    const r = rng(83), k = h / (ROOM.d * PPU), size = 0.66 * PPU;
    g.fillStyle = '#2b140e'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += size * k, row++) for (let x = -(row % 2) * size / 2; x < w; x += size) {
      g.fillStyle = `hsl(${13 + r() * 10},${38 + r() * 12}%,${25 + r() * 9}%)`;
      g.beginPath(); g.roundRect(x + 2, y + 2, size - 4, size * k - 4, 5); g.fill();
      g.fillStyle = 'rgba(255,210,170,.08)'; g.fillRect(x + 5, y + 4, size - 10, 2);
    }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,236,200,${r() * .12})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 4, 1 + r() * 2, 0, 0, 7); g.fill(); }   // flour
    const cx = RING.x * PPU, cy = h * (1 - RING.y / ROOM.d), rx = RING.rx * PPU, ry = RING.ry * PPU * k;
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
    const soot = g.createRadialGradient(0, 0, rx * .45, 0, 0, rx * 1.3);
    soot.addColorStop(0, 'rgba(15,6,4,.15)'); soot.addColorStop(.5, 'rgba(12,4,2,.85)'); soot.addColorStop(1, 'rgba(12,4,2,0)');
    g.fillStyle = soot; g.fillRect(-rx * 1.4, -rx * 1.4, rx * 2.8, rx * 2.8);
    g.restore();
    for (let i = 0; i < 40; i++) {
      const a = r() * 6.28, d = .7 + r() * .35;
      g.fillStyle = `rgba(255,${90 + r() * 80},30,${.2 + r() * .4})`; g.fillRect(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 2, 2);
    }
  },
};


export const buildKitchen = sprites => makeRoom({
  ...ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast },
  entries: { court: { x: DOOR.x, y: 0.9, dir: 4 }, boiler: { x: 7.6, y: 2.2, dir: 6 } },
  wallLook: WALL,
  floorLook: FLOOR,
  decor: [{ sprite: sprites.potRack, x: 1.9, z0: 1.3 }, { sprite: sprites.herbs, x: 5.6, z0: 1.45 }, ...[0.35, 8.3].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
  glows: [0.35, 8.3].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 85 })),
  lights: [{ x: STOVE.x, y: 4.4, z: 0.7, r: 270 }, { x: 2.2, y: 2.2, z: 0.9, r: 210 }, { x: 8.0, y: 4.8, z: 1.0, r: 210 }, { x: HATCH.x, y: HATCH.y, z: 0.4, r: 170 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 170 }],
}, () => {
  return [
    ...furniture(sprites, [['stove', STOVE.x, STOVE.y, 1.7, .75, 1.95], ['workTable', 2.2, 2.1, 1.7, .85, 1.02], ['spiceShelf', 7.2, 5.25, 1.1, .4, 1.25], ['sacks', 9.0, 4.8, 1.4, .7, .65]]),
    doorstep(sprites, 'court-door', 'Door to the court', DOOR.x, 'court'),
    makeCook(sprites),
    button(sprites, { x: 4.2, y: 2.0 }),
    passage(sprites, 'pantryHatch', 'hatch', 'Cellar hatch', HATCH, { w: 1.25, d: 1.0, h: 0.75 }, { x: 7.6, y: 2.2 }, 'boiler'),
  ];
});
