// The generator for the outer map's cells nobody built by hand. `fill(type, seed, sprites, cell)` returns an area (a look is the
// grid's; props, backdrop and sky here) and no exits: the grid makes those. A hand-built cell is the same shape.
// Only plains and light forest have art. The other types use the plains kit, thinner or thicker, until theirs is made
// (docs/build/region-looks.md); `PLACEHOLDER` lists them.
import { makeSprite } from '../../../engine/core/props.js';
import { scatter } from '../../../engine/rooms/scatter.js';
import { nightSky } from '../../../engine/rooms/outdoors.js';
import { rng } from '../../../engine/core/util.js';

// Props per floor unit squared for each kind of thing, and how thick the forest is along the edges. The numbers live here.
export const DENSITY = {
  plai: { oak: .002, birch: .0015, pine: .001, bush: .004, rocks: .002, fern: .006, longgrass: .008, edge: .012 },
  tree: { oak: .006, birch: .004, pine: .006, bush: .005, rocks: .002, fern: .008, longgrass: .008, edge: .03 },
  heav: { oak: .012, birch: .003, pine: .012, bush: .003, rocks: .0015, fern: .01, longgrass: .004, edge: .045 },
};
DENSITY.deep = DENSITY.heav; DENSITY.mnt = { ...DENSITY.plai, boulder: .006, oak: .0005 }; DENSITY.sand = { rocks: .003, longgrass: .002, edge: 0 };
DENSITY.beac = DENSITY.sand;
export const PLACEHOLDER = ['heav', 'deep', 'mnt', 'sand', 'beac'];

// footprint w, d, height h, solid
const KIND = {
  oak: [.7, .6, 3], birch: [.4, .4, 3], pine: [.9, .8, 3], bush: [1.1, .7, .8], rocks: [.9, .6, .5], boulder: [1.4, 1, 1.2],
  fern: [.5, .4, .4, false], longgrass: [.6, .4, .5, false],
};

// cell: { w, d, sides: ['north','east',..] that are open, margin (kept clear of solids along the edges, the seam's strip and
// `inset`), front (the ground the bar hides), lanes (width of the clear lanes across), clear (more to keep empty: landmarks) }
export function fill(type, seed, sprites, { w, d, sides = [], margin = 4.8, front = 1.7, lane = 4.5, clear = [], zoom = .7 } = {}) {
  const dens = DENSITY[type] || DENSITY.plai, r = rng(seed ^ 0x5eed);
  const mid = { x: w / 2, y: (front + d) / 2 };
  const keep = [
    { x: w / 2, y: d - margin / 2, w, d: margin }, { x: w / 2, y: (front + margin) / 2, w, d: front + margin },      // north, south
    { x: margin / 2, y: d / 2, w: margin, d }, { x: w - margin / 2, y: d / 2, w: margin, d },                         // west, east
    { x: mid.x, y: mid.y, w, d: lane }, { x: mid.x, y: mid.y, w: lane, d },                                           // a lane each way
    ...clear,
  ];
  const kinds = Object.entries(KIND).filter(([k]) => dens[k]).map(([k, [kw, kd, h, solid]]) => ({
    density: dens[k], minGap: k === 'longgrass' || k === 'fern' ? .1 : .5,
    make: (x, y, rand) => makeSprite({ id: `${k}${Math.floor(rand() * 1e6)}`, x, y, w: kw, d: kd, h, ...(solid === false && { solid: false }) }, sprites[k]),
  }));
  // trees stand thicker just inside the margin, so the forest reads as a wall with the lane through it
  const edges = dens.edge ? ['north', 'east', 'south', 'west'].map(side => ({ side, depth: margin + 3, density: dens.edge })) : [];
  const props = scatter({ w, d, seed, kinds, clear: keep, edges }).sort((a, b) => b.y - a.y);
  return { zoom, headroom: 720, backdrop: g => nightSky(g, rng(seed), 420, 10), sky: 'night', lights: [], props };
}
