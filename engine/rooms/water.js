// Still water lying in an open area: a pond. It is flat (everything stands in front of it), nobody can walk into it,
// ripples move over it, and it reflects the player and whatever stands along its far shore.
//
//   makePond({ id, name, x, y, rx, ry, seed?, bank?, onUse?, onStruck? })
//
// x, y is its middle and rx, ry how far it reaches, in floor units; `seed` picks the shape of the shore. `bank` is a
// ground tile (see openground.js tiledGround) for the earth round the edge. Put lily pads and the like after it in
// the room's props, and reeds and stones round it.
import { toScreen, toGround, PPU, SIN } from '../core/proj.js';
import { makeFlat } from '../core/props.js';
import { makeCanvas, rng } from '../core/util.js';

const POINTS = 72, BANK = .45, PAD = 1;          // round the shore; how wide the bank is; spare canvas round it
const MIRROR = .34;                              // how strongly things show in the water
const TAU = Math.PI * 2;

// How far out the shore lies in each direction, as a share of rx, ry.
function shore(seed) {
  const r = rng(seed), waves = [[2, .09], [3, .07], [5, .045]].map(([n, size]) => ({ n, size: size * (.6 + r() * .6), at: r() * TAU }));
  return a => waves.reduce((k, w) => k + Math.sin(a * w.n + w.at) * w.size, 1);
}

export function makePond({ id = 'pond', x, y, rx, ry, seed = 5, bank, ...def }) {
  const edge = shore(seed);
  const inside = (px, py, margin = 0) => {
    const dx = (px - x) / rx, dy = (py - y) / ry;
    return Math.hypot((px - x) / (rx + margin), (py - y) / (ry + margin)) < edge(Math.atan2(dy, dx));
  };
  // the outline on screen, `grow` floor units outside the shore, from (ox, oy)
  const trace = (g, grow = 0, ox = 0, oy = 0) => {
    g.beginPath();
    for (let i = 0; i < POINTS; i++) {
      const a = i / POINTS * TAU, k = edge(a);
      const at = toScreen(x + Math.cos(a) * (rx * k + grow), y + Math.sin(a) * (ry * k + grow));
      g.lineTo(at.x - ox, at.y - oy);
    }
    g.closePath();
  };

  const mid = toScreen(x, y);
  const box = { x: mid.x - (rx * 1.25 + PAD) * PPU, y: mid.y - (ry * 1.25 + PAD) * PPU * SIN };
  let still = null;                              // the bank and the water at rest, painted once
  const paint = () => {
    const c = makeCanvas((mid.x - box.x) * 2, (mid.y - box.y) * 2), g = c.getContext('2d');
    const path = grow => trace(g, grow, box.x, box.y);

    // the bank: earth thinning out into the grass, made of the tile if there is one
    const soil = makeCanvas(c.width, c.height), s = soil.getContext('2d');
    for (let i = 0; i < 12; i++) { trace(s, BANK * (1 - i / 12), box.x, box.y); s.fillStyle = `rgba(0,0,0,${.14 + i * .012})`; s.fill(); }
    s.globalCompositeOperation = 'source-in';
    if (bank) {
      const k = PPU / bank.meta.ppu;
      s.scale(k, k); s.fillStyle = s.createPattern(bank.dirs[0].img, 'repeat'); s.fillRect(0, 0, c.width / k, c.height / k);
    } else { s.fillStyle = '#4a3a28'; s.fillRect(0, 0, c.width, c.height); }
    g.drawImage(soil, 0, 0);
    g.lineJoin = 'round';
    path(.07); g.fillStyle = 'rgba(20,24,20,.5)'; g.fill();                       // wet mud at the lip

    // the water: shallow and greenish at the edge, deep in the middle
    g.save(); path(0); g.clip();
    g.translate(mid.x - box.x, mid.y - box.y); g.scale(rx * PPU, ry * PPU * SIN);
    const deep = g.createRadialGradient(0, .12, 0, 0, 0, 1.15);
    deep.addColorStop(0, '#0a1834'); deep.addColorStop(.55, '#122a4a'); deep.addColorStop(1, '#2c5560');
    g.fillStyle = deep; g.fillRect(-1.4, -1.4, 2.8, 2.8);
    g.restore();
    // the far bank stands a little above the water and shades it
    g.save(); path(0); g.clip();
    for (let i = 1; i <= 7; i++) { trace(g, 0, box.x, box.y - i * 4); g.strokeStyle = 'rgba(2,6,14,.16)'; g.lineWidth = 9; g.stroke(); }
    g.restore();
    path(0); g.strokeStyle = 'rgba(170,215,225,.22)'; g.lineWidth = 2; g.stroke();
    return c;
  };

  const r = rng(seed + 1);
  // places on the water for the slow rings and the drifting streaks of light
  const spot = k => { const a = r() * TAU, d = Math.sqrt(r()) * k; return { x: x + Math.cos(a) * rx * d, y: y + Math.sin(a) * ry * d }; };
  const rings = Array.from({ length: 6 }, () => ({ ...spot(.7), p: r() * 9, every: 3.5 + r() * 4, size: .3 + r() * .45 }));
  const streaks = Array.from({ length: Math.round(rx * ry * 7) }, () => ({ ...spot(.95), p: r() * TAU, s: .4 + r() * .8, len: 8 + r() * 26 }));
  const splashes = [];                           // rings set off by hand

  const draw = (ctx, p, room) => {
    ctx.drawImage(still ||= paint(), box.x, box.y);
    ctx.save(); trace(ctx); ctx.clip();
    const t = room.t;

    // reflections: whatever stands at the water, flipped about its foot
    const mirror = (foot, drawIt) => {
      ctx.save(); ctx.globalAlpha = MIRROR;
      ctx.translate(Math.sin(t * 1.3 + foot.x * .03) * 1.5, foot.y * 2); ctx.scale(1, -1);
      drawIt();
      ctx.restore();
    };
    for (const q of room.props) if (!q.flat && q.rect && q.y > y && q.y < y + ry + 1.1 && Math.abs(q.x - x) < rx + 1.5) mirror(toScreen(q.x, q.y), () => q.draw(ctx, room));
    const pl = room.player;
    if (inside(pl.x, pl.y, 1.6)) mirror(toScreen(pl.x, pl.y), () => room.drawPlayer(ctx));

    // the moon, broken up by the ripples
    const moon = toScreen(x - rx * .3, y + ry * .1);
    for (let i = -5; i <= 5; i++) {
      const w = (1 - Math.abs(i) / 6) * 30 * (.65 + .35 * Math.sin(t * 2.3 + i * 1.7));
      ctx.fillStyle = `rgba(215,232,255,${.34 - Math.abs(i) * .045})`;
      ctx.beginPath(); ctx.ellipse(moon.x + Math.sin(t * 1.6 + i) * 4, moon.y + i * 5, w, 1.6, 0, 0, TAU); ctx.fill();
    }
    ctx.lineCap = 'round'; ctx.lineWidth = 1.5;
    for (const s of streaks) {
      const a = toScreen(s.x, s.y), glow = Math.max(0, Math.sin(t * s.s + s.p));
      const dx = Math.sin(t * s.s * .5 + s.p) * 9;
      ctx.strokeStyle = `rgba(160,200,235,${.05 + .22 * glow * glow})`;
      ctx.beginPath(); ctx.moveTo(a.x + dx - s.len / 2, a.y); ctx.lineTo(a.x + dx + s.len / 2, a.y); ctx.stroke();
    }
    const ring = (at, k, size, strength) => {
      const a = toScreen(at.x, at.y), w = (.05 + k * size) * PPU;
      ctx.strokeStyle = `rgba(180,215,240,${strength * (1 - k)})`;
      ctx.beginPath(); ctx.ellipse(a.x, a.y, w, w * SIN, 0, 0, TAU); ctx.stroke();
    };
    for (const g of rings) { const k = ((t + g.p) % g.every) / 2.4; if (k < 1) ring(g, k, g.size, .4); }
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i], k = (t - s.at) / 1.6;
      if (k >= 1) splashes.splice(i, 1); else if (k >= 0) ring(s, k, s.size, .8);
    }
    ctx.restore();
  };

  const p = makeFlat({ id, x, y, w: rx * 2, d: ry * 2, use: { x, y: y - ry - .55 }, ...def, interactive: !!def.onUse }, draw);
  p.sortY = y + ry;                              // anything standing over it is clicked first
  p.blocks = inside;
  p.center = { ...toScreen(x, y), world: true };
  p.hit = (sx, sy) => { const g = toGround(sx, sy); return inside(g.x, g.y); };
  // rings spreading from a floor point, for something that lands in it
  p.splash = (room, at = { x, y }) => [0, .25, .5].forEach((later, i) => splashes.push({ x: at.x, y: at.y, at: room.t + later, size: 1.3 - i * .25 }));
  return p;
}
