// What the rooms under the open sky are painted with: stone walls, ivy, clipped hedges and the night itself.
import { W, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';

// Courses of stone in the rectangle, each block its own shade.
export function stonework(g, x0, y0, x1, y1, r, hue = 250) {
  g.fillStyle = `hsl(${hue},14%,14%)`; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let y = y0, row = 0; y < y1; y += 19, row++) {
    for (let x = x0 - (row % 2) * 21, len; x < x1; x += len) {
      len = 34 + r() * 30;
      const a = Math.max(x0, x + 1), b = Math.min(x1, x + len - 1);
      if (b <= a) continue;
      g.fillStyle = `hsl(${hue + r() * 20 - 10},${13 + r() * 8}%,${25 + r() * 9}%)`;
      g.fillRect(a, y + 1, b - a, Math.min(17, y1 - y - 1));
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(a, y + 1, b - a, 2);
    }
  }
}

export function ivy(g, x, y, sx, sy, n, r) {
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()), px = x + Math.cos(a) * d * sx, py = y + Math.sin(a) * d * sy;
    g.fillStyle = `hsl(${120 + r() * 40},${34 + r() * 20}%,${14 + r() * 18}%)`;
    g.beginPath(); g.ellipse(px, py, 3 + r() * 3, 2 + r() * 2, r() * 3, 0, 7); g.fill();
  }
}

// Tall clipped hedges on a side wall (a wallLook.sideFace).
export function hedges(g, quad) {
  const r = rng(33);
  quad(0, 1, 0, 1, '#10261c');
  for (let i = 0; i < 1100; i++) {
    const s = r() * .97, v = r() * .97;
    quad(s, s + .02 + r() * .025, v, v + .015 + r() * .025, `hsla(${125 + r() * 35},${30 + r() * 20}%,${10 + r() * 18}%,.9)`);
  }
}

// Sky, stars, the moon over world x `moonX` and two ranges of hills, down to the screen height `ground`.
export function nightSky(g, r, ground, moonX) {
  const sky = g.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, '#0b0d26'); sky.addColorStop(1, '#2a3566');
  g.fillStyle = sky; g.fillRect(0, 0, W, ground + 4);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(235,240,255,${.25 + r() * .65})`; const s = r() > .95 ? 2.5 : 1.3; g.fillRect(r() * W, r() * ground * .75, s, s); }
  const moon = { x: toScreen(moonX, 0).x, y: 46 };
  const halo = g.createRadialGradient(moon.x, moon.y, 8, moon.x, moon.y, 110);
  halo.addColorStop(0, 'rgba(255,244,200,.35)'); halo.addColorStop(1, 'rgba(255,244,200,0)');
  g.fillStyle = halo; g.fillRect(moon.x - 110, moon.y - 110, 220, 220);
  g.fillStyle = '#fbf1c9'; g.beginPath(); g.arc(moon.x, moon.y, 25, 0, 7); g.fill();
  g.fillStyle = 'rgba(190,175,130,.35)';
  for (const [x, y, s] of [[-8, -6, 6], [9, 4, 4], [-3, 11, 3]]) { g.beginPath(); g.arc(moon.x + x, moon.y + y, s, 0, 7); g.fill(); }
  const hill = (base, amp, wave, colour) => {
    g.fillStyle = colour; g.beginPath(); g.moveTo(0, ground);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, base + Math.sin(x / wave) * amp + Math.sin(x / (wave * .37)) * amp * .35);
    g.lineTo(W, ground); g.fill();
  };
  hill(128, 14, 110, '#1b2850'); hill(160, 10, 70, '#14213c');
}
