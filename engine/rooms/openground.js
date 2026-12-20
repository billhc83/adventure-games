// Making an open area (a `scroll: true` room): grass with a path across it (painted, or from rendered tiles), trees
// that close off the edges, and runs of hedge or fence.
// A path is a list of [x, y] floor points. Where it meets an edge the tree line leaves a gap, for an exit.
import { PPU, SIN } from '../core/proj.js';
import { makeSprite } from '../core/props.js';
import { makeCanvas, rng } from '../core/util.js';

// How far a point on the floor is from the path.
export const offPath = (path, x, y) => Math.min(...path.slice(1).map(([bx, by], i) => {
  const [ax, ay] = path[i], dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}));

// A `floorLook.paint`: grass of hues from `hue` up, with the path worn into it.
export const pathGround = (path, { base = '#2f5a38', hue = 95, seed = 21 } = {}) => (g, w, h) => {
  const r = rng(seed), at = (x, y) => [x * PPU, h - y * PPU * SIN];
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 500; i++) {
    g.fillStyle = `hsla(${hue + r() * 45}, ${30 + r() * 20}%, ${20 + r() * 22}%, .7)`;
    g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 9);
  }
  g.strokeStyle = 'rgba(200,170,110,.5)'; g.lineWidth = 60; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); path.forEach(([x, y]) => g.lineTo(...at(x, y))); g.stroke();
};

// A `floorLook.paint` from rendered ground tiles (seamless sprites, made with tools/pipeline/render_tile.sh): `base`
// all over, then each layer's `tile` worn into it with a soft, ragged edge, along a `path` of `width` floor units or
// as round `patches` [[x, y, radius]]. `mottle` shades broad areas lighter and darker, which hides the repeat. `tint` ('r,g,b,a')
// lays a colour over the whole ground first: the same tile in another mood (leafy, dry).
export const tiledGround = (base, layers = [], { seed = 21, mottle = .16, wrap = false, tint = null } = {}) => (g, w, h) => {
  const r = rng(seed), at = (x, y) => [x * PPU, h - y * PPU * SIN];
  const cover = (into, tile) => {
    const k = PPU / tile.meta.ppu, img = tile.dirs[0].img;
    // `wrap`: a whole number of tiles each way (stretched a little to fit), so the ground runs on seamlessly into a copy of itself
    const kx = wrap ? w / (Math.max(1, Math.round(w / (img.width * k))) * img.width) : k, ky = wrap ? h / (Math.max(1, Math.round(h / (img.height * k))) * img.height) : k;
    into.save(); into.scale(kx, ky);
    into.fillStyle = into.createPattern(img, 'repeat'); into.fillRect(0, 0, w / kx, h / ky);
    into.restore();
  };
  // a soft round spot lying flat on the floor, `radius` in floor units
  const spot = (into, [x, y], radius, colour, clear) => {
    into.save(); into.translate(x, y); into.scale(radius * PPU, radius * PPU * SIN);
    const fade = into.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, colour); fade.addColorStop(.55, colour); fade.addColorStop(1, clear);
    into.fillStyle = fade; into.beginPath(); into.arc(0, 0, 1, 0, 7); into.fill();
    into.restore();
  };
  cover(g, base);
  if (tint) { g.fillStyle = `rgba(${tint})`; g.fillRect(0, 0, w, h); }       // a colour laid over the whole ground: the same tile in a darker, leafier mood
  for (const { tile, path, width = 1, patches = [] } of layers) {
    const mask = makeCanvas(w, h), m = mask.getContext('2d');
    // a disc of the layer, and crumbs scattered round its rim so the edge is uneven
    const dab = (x, y, radius) => {
      spot(m, at(x, y), radius * (.85 + r() * .3), 'rgba(0,0,0,1)', 'rgba(0,0,0,0)');
      for (let i = 0; i < 3; i++) {
        const a = r() * 7, far = radius * (.75 + r() * .3);
        spot(m, at(x + Math.cos(a) * far, y + Math.sin(a) * far), .05 + r() * .1, 'rgba(0,0,0,.8)', 'rgba(0,0,0,0)');
      }
    };
    path?.slice(1).forEach(([bx, by], i) => {
      const [ax, ay] = path[i], steps = Math.ceil(Math.hypot(bx - ax, by - ay) / .25);
      for (let j = 0; j <= steps; j++) dab(ax + (bx - ax) * j / steps, ay + (by - ay) * j / steps, width / 2);
    });
    for (const [x, y, radius] of patches) {
      dab(x, y, radius * .7);
      for (let i = 0; i < 12; i++) dab(x + Math.cos(i * .52) * radius * .5, y + Math.sin(i * .52) * radius * .5, radius * .45);
    }
    m.globalCompositeOperation = 'source-in';
    cover(m, tile);
    g.drawImage(mask, 0, 0);
  }
  for (let i = 0; i < w * h / 90000; i++) {
    const colour = r() < .6 ? `6,14,30,${mottle}` : `220,215,120,${mottle * .5}`, x = r() * w, y = r() * h, size = 1 + r() * 2.2;
    for (const ox of wrap ? [-w, 0, w] : [0]) for (const oy of wrap ? [-h, 0, h] : [0])        // wrapped: the part past an edge comes in at the other
      spot(g, [x + ox, y + oy], size, `rgba(${colour})`, `rgba(${colour.replace(/[^,]+$/, '0')})`);
  }
};

// Adds a tree to `trees`. w and d are the floor it blocks.
export const planter = (trees, sprite) => (x, y, w = .6, d = .5) =>
  trees.push(makeSprite({ id: `tree${trees.length}`, name: 'Tree', x, y, w, d, h: 2.4 }, sprite));

// Thick rows along the far and side edges of `area`, so it looks to carry on past them.
// An edge tree blocks as far as the next one, so nobody slips between them.
export function treeLine(area, path, plant, r) {
  for (const [y, from] of [[area.d - .5, .4], [area.d - 1.6, 1.2]]) for (let x = from; x < area.w; x += 1.6) if (offPath(path, x, y) >= 1.2) plant(x + r() * .4 - .2, y, 1.6);
  for (const x of [.5, area.w - .5]) for (let y = 4.2; y < area.d - 2; y += 1.3) if (offPath(path, x, y) >= 1.2) plant(x + r() * .3 - .15, y, .6, 1.3);
}

// Where the pieces go to run from one point to another (a hedge, a fence, a wall): the centres of lengths `length`
// laid end to end, overlapping where they do not fit exactly. An end piece or post on each point hides the joins.
export const run = ([ax, ay], [bx, by], length) => {
  const far = Math.hypot(bx - ax, by - ay), n = Math.ceil(far / length - .01);
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? .5 : (length / 2 + (far - length) * i / (n - 1)) / far;
    return [ax + (bx - ax) * t, ay + (by - ay) * t];
  });
};
