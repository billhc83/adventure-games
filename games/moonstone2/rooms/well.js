// The cellar under the garden's well, as in the first story. Empty for now; the vine rope climbs back up to the garden.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { doorstep, passage } from './school.js';

const ROOM = { w: 9, d: 5.6, wallH: 2.6, spawn: { x: 2.2, y: 3.5 } };
const ROPE = { x: 1.2, y: 4.5 }, SPRITE = { x: 5.6, y: 3.8 }, ICE = { x: 7.7, y: 2.0 };
const RING = { x: 3.4, y: 1.9, rx: 0.8, ry: 0.55 };

const WALL = {
  face(g, w, h) {
    const r = rng(71);
    stonework(g, 0, 0, w, h, r, 215);
    for (const [x, sx, n] of [[60, 60, 80], [w - 40, 50, 60]]) ivy(g, x, h - 20, sx, 24, n, r);
    for (let i = 0; i < 46; i++) {                                          // damp running down
      const x = r() * w, len = 20 + r() * 80;
      g.fillStyle = 'rgba(120,180,220,.14)'; g.fillRect(x, r() * (h - len), 2, len);
    }
    const foot = g.createLinearGradient(0, h - 30, 0, h); foot.addColorStop(0, 'rgba(4,6,20,0)'); foot.addColorStop(1, 'rgba(4,6,20,.55)');
    g.fillStyle = foot; g.fillRect(0, h - 30, w, 30);
  },
  sideFace(g, quad) {                                                       // the same stone, seen edge on
    const r = rng(72);
    quad(0, 1, 0, 1, '#1a1f30');
    for (let row = 0; row < 14; row++) for (let s = -(row % 2) * .06; s < 1; s += .12)
      quad(Math.max(0, s + .006), Math.min(1, s + .114), row / 14 + .006, (row + 1) / 14 - .006, `hsl(${210 + r() * 20},16%,${18 + r() * 9}%)`);
  },
};

// Big wet flagstones, with the ring of frost where something round and cold rested.
const FLOOR = {
  paint(g, w, h) {
    const r = rng(73), k = h / (ROOM.d * PPU), row = 0.7 * PPU * k;
    g.fillStyle = '#10131f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += row) {
      for (let x = -r() * 70, len; x < w; x += len) {
        len = 60 + r() * 70;
        g.fillStyle = `hsl(${212 + r() * 22},${12 + r() * 8}%,${20 + r() * 9}%)`;
        g.beginPath(); g.roundRect(x + 2, y + 2, len - 4, row - 4, 8); g.fill();
      }
    }
    for (let i = 0; i < 16; i++) {                                          // puddles
      g.fillStyle = 'rgba(90,150,215,.16)'; g.beginPath(); g.ellipse(r() * w, r() * h, 12 + r() * 30, (6 + r() * 12) * k, 0, 0, 7); g.fill();
    }
    const cx = RING.x * PPU, cy = h * (1 - RING.y / ROOM.d), rx = RING.rx * PPU, ry = RING.ry * PPU * k;
    const haze = g.createRadialGradient(cx, cy, rx * .4, cx, cy, rx * 1.35);
    haze.addColorStop(0, 'rgba(210,240,255,0)'); haze.addColorStop(.55, 'rgba(210,240,255,.45)'); haze.addColorStop(1, 'rgba(210,240,255,0)');
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.translate(-cx, -cy); g.fillStyle = haze; g.fillRect(cx - rx * 1.4, cy - rx * 1.4, rx * 2.8, rx * 2.8); g.restore();
    g.strokeStyle = 'rgba(232,248,255,.85)';
    for (let i = 0; i < 90; i++) {                                          // needles of frost round the edge
      const a = r() * 6.28, d = .86 + r() * .28, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, len = 3 + r() * 9;
      g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * k); g.stroke();
    }
  },
};

// The dark above the cellar.
function backdrop(g) {
  const top = toScreen(0, ROOM.d, ROOM.wallH).y, sky = g.createLinearGradient(0, 0, 0, top + 40);
  sky.addColorStop(0, '#04050c'); sky.addColorStop(1, '#12162a');
  g.fillStyle = sky; g.fillRect(0, 0, 1280, top + 40);
}


export const buildWell = sprites => makeRoom({
  ...ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast },
  entries: { garden: { x: 2.2, y: 3.5, dir: 0 } },
  wallLook: WALL,
  floorLook: FLOOR,
  backdrop,
  window: { x: ROPE.x + 0.4 },                           // moonlight falling down the shaft
  lights: [{ x: ROPE.x, y: 4.0, z: 1.0, r: 250 }, { x: 3.2, y: 4.9, z: 1.0, r: 190 }, { x: 7.9, y: 4.4, z: 0.6, r: 170 }],
}, () => {
  return [
    passage(sprites, 'vineRope', 'rope', 'Vine rope', ROPE, { w: 0.8, d: 0.6, h: 2.6 }, { x: 1.9, y: 3.9 }, 'garden'),
  ];
});
