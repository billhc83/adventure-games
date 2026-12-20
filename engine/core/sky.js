// Outdoor light, for a room under the open sky: `sky: 'night'` (or 'dusk', 'day', or an object of changes to one of
// them, `{ like: 'night', clouds: .4 }`). The whole area is lit evenly by the sky instead of by pools, clouds shade it
// as they drift over, and the far edge fades into haze. The room's `lights` then add to the sky's light, so use them
// only for what really shines (a fire, a lantern, a lit window): `{ x, y, z, r, col?: 'r,g,b', power? }`.
import { W, H, toScreen } from './proj.js';
import { makeCanvas, rng } from './util.js';

export const SKIES = {
  // tint: the colour everything is lit with. clouds: how dark their shadows. haze: [colour, strength] at the far edge.
  // edge: darkening at the screen's corners. lamp: how strongly lights tell. fireflies: how many to an area 40 by 16.
  night: { tint: '152,174,226', clouds: .48, haze: ['70,96,158', .34], edge: .42, lamp: .8, fireflies: 70 },
  dusk: { tint: '240,190,166', clouds: .36, haze: ['196,124,150', .3], edge: .3, lamp: .45, fireflies: 30 },
  day: { tint: '255,250,238', clouds: .3, haze: ['186,210,236', .22], edge: .14, lamp: .1, fireflies: 0 },
};

const TILE = 512, SPREAD = 3.2, DRIFT = 14;      // the cloud tile; area pixels to one of its pixels; area pixels a second

// Soft patches of shade that repeat without a seam: each one is stamped again across every edge.
function clouds() {
  const c = makeCanvas(TILE, TILE), g = c.getContext('2d'), r = rng(41);
  for (let i = 0; i < 26; i++) {
    const x = r() * TILE, y = r() * TILE, size = 40 + r() * 80;
    for (const dx of [-TILE, 0, TILE]) for (const dy of [-TILE, 0, TILE]) {
      const fill = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, size);
      fill.addColorStop(0, 'rgba(10,14,36,.75)'); fill.addColorStop(1, 'rgba(10,14,36,0)');
      g.fillStyle = fill; g.fillRect(x + dx - size, y + dy - size, size * 2, size * 2);
    }
  }
  return c;
}

export function makeSky(def) {
  const sky = typeof def.sky === 'string' ? SKIES[def.sky] : { ...SKIES[def.sky.like || 'night'], ...def.sky };
  const map = makeCanvas(W, H), m = map.getContext('2d'), shade = clouds(), r = rng(8);
  const flies = Array.from({ length: Math.round(sky.fireflies * def.w * def.d / 640) }, () =>
    ({ x: 1 + r() * (def.w - 2), y: 1 + r() * (def.d - 3), z: .2 + r() * 1.1, p: r() * 9, s: .3 + r() * .7 }));
  let pattern = null;

  // `v` is the camera: the area pixel at the screen's top left, and the zoom. `who` is the floor point of the player,
  // lifted a little out of the dark so that they are not lost in it.
  return function draw(ctx, v, t, who) {
    const area = g => { g.scale(v.z, v.z); g.translate(-v.x, -v.y); };
    const spot = (g, at, radius, inner, outer) => {       // a round glow flattened a little, in area pixels
      g.save(); g.translate(at.x, at.y); g.scale(1, .8);
      const fill = g.createRadialGradient(0, 0, 0, 0, 0, radius); fill.addColorStop(0, inner); fill.addColorStop(1, outer);
      g.fillStyle = fill; g.fillRect(-radius, -radius, radius * 2, radius * 2);
      g.restore();
    };
    const flick = 1 + Math.sin(t * 9) * .03 + Math.sin(t * 23) * .02;

    // the light map: the sky's colour, less the clouds, plus whatever shines; then everything is multiplied by it
    m.globalCompositeOperation = 'source-over';
    m.fillStyle = `rgb(${sky.tint})`; m.fillRect(0, 0, W, H);
    m.save(); area(m);
    pattern ||= m.createPattern(shade, 'repeat');
    const ox = t * DRIFT, oy = t * DRIFT * .3;
    m.translate(ox, oy); m.scale(SPREAD, SPREAD);
    m.globalAlpha = sky.clouds; m.fillStyle = pattern;
    m.fillRect((v.x - ox) / SPREAD, (v.y - oy) / SPREAD, W / v.z / SPREAD, H / v.z / SPREAD);
    m.restore();
    m.save(); area(m); m.globalCompositeOperation = 'lighter';
    for (const l of def.lights || []) {
      const col = l.col || '255,170,90';
      spot(m, toScreen(l.x, l.y, l.z || 0), l.r * flick, `rgba(${col},${(l.power ?? 1) * sky.lamp})`, `rgba(${col},0)`);
    }
    if (who) spot(m, toScreen(who.x, who.y, .7), 120, `rgba(190,200,230,${sky.lamp * .4})`, 'rgba(190,200,230,0)');
    m.restore();
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(map, 0, 0);

    ctx.save(); area(ctx);
    const [colour, strength] = sky.haze, far = toScreen(0, def.d).y;
    const haze = ctx.createLinearGradient(0, far - (def.headroom || 0), 0, far + 420);
    haze.addColorStop(0, `rgba(${colour},${strength})`); haze.addColorStop(1, `rgba(${colour},0)`);
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = haze; ctx.fillRect(v.x, v.y, W / v.z, H / v.z);

    ctx.globalCompositeOperation = 'lighter';
    for (const f of flies) {
      const lit = Math.max(0, Math.sin(t * f.s * 2 + f.p * 3)) ** 3;
      if (!lit) continue;
      const at = toScreen(f.x + Math.sin(t * f.s + f.p) * .5, f.y + Math.cos(t * f.s * .7 + f.p) * .4, f.z + Math.sin(t * f.s * 1.6 + f.p) * .15);
      spot(ctx, at, 11, `rgba(220,255,140,${.55 * lit})`, 'rgba(220,255,140,0)');
      ctx.fillStyle = `rgba(250,255,200,${lit})`; ctx.fillRect(at.x - 1.5, at.y - 1.5, 3, 3);
    }
    ctx.restore();

    ctx.globalCompositeOperation = 'source-over';
    const edge = ctx.createRadialGradient(W / 2, H / 2, H * .5, W / 2, H / 2, H);
    edge.addColorStop(0, 'rgba(0,0,10,0)'); edge.addColorStop(1, `rgba(0,0,10,${sky.edge})`);
    ctx.fillStyle = edge; ctx.fillRect(0, 0, W, H);
  };
}
