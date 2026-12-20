// The inside of the clock tower: round stone walls below, old boards and beams up in the rafters.
import { PPU, COS } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { stonework } from '../../../engine/rooms/outdoors.js';

export const STONE = seed => ({
  face(g, w, h) {
    const r = rng(seed);
    stonework(g, 0, 0, w, h, r);
    const round = g.createLinearGradient(0, 0, w, 0);          // darker toward the sides, as a round wall is
    round.addColorStop(0, 'rgba(5,4,20,.6)'); round.addColorStop(.3, 'rgba(5,4,20,0)'); round.addColorStop(.7, 'rgba(5,4,20,0)'); round.addColorStop(1, 'rgba(5,4,20,.6)');
    g.fillStyle = round; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a2416'; g.fillRect(0, 0, w, 12);
  },
  sideFace(g, quad) { quad(0, 1, 0, 1, '#2a2a42'); quad(0, 1, 0, .12, '#1d1c30'); quad(0, 1, .93, 1, '#3a2416'); },
  cap: '#565478',
});

export const BOARDS = {
  face(g, w, h) {
    const r = rng(61);
    for (let x = 0; x < w; x += 46) { g.fillStyle = `hsl(${20 + r() * 8},${32 + r() * 10}%,${11 + r() * 6}%)`; g.fillRect(x, 0, 45, h); }
    g.strokeStyle = '#4a2c18'; g.lineWidth = 20; g.lineCap = 'round';
    for (let x = 40; x < w; x += 260) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 130, -6); g.lineTo(x + 260, h); g.stroke(); }
    g.fillStyle = '#54341c'; g.fillRect(0, h * .42, w, 18);
    g.fillStyle = 'rgba(255,215,170,.14)'; g.fillRect(0, h * .42, w, 3);
  },
  sideFace(g, quad) { quad(0, 1, 0, 1, '#1d120c'); quad(0, 1, .42, .52, '#3a2416'); },
  cap: '#5a3a22',
};

// Worn floor, of flags or of planks.
export const floor = (ROOM, seed, hue, sat, light, row) => ({
  paint(g, w, h) {
    const r = rng(seed), step = row * h / ROOM.d;
    g.fillStyle = '#12101c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += step) {
      for (let x = -r() * 70, len; x < w; x += len) {
        len = 70 + r() * 90;
        g.fillStyle = `hsl(${hue + r() * 14},${sat + r() * 8}%,${light + r() * 8}%)`;
        g.beginPath(); g.roundRect(x + 1.5, y + 1.5, len - 3, step - 3, 4); g.fill();
      }
    }
  },
});

export const wallPx = ROOM => ROOM.wallH * PPU * COS;
