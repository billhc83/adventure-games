// Seeded scatter: props placed over a floor from a seed, the same every time and on every machine.
//
//   scatter({ w, d, seed, kinds, clear, edges }) -> props
//
// `kinds`: [{ make(x, y, rng) -> prop, weight, density, minGap }]. The game supplies what to place; this only places it.
//   `density` is props per floor unit squared over the whole floor, `weight` (default 1) shares the attempts out, `minGap`
//   (default .4) is the space kept between this kind and anything already placed, beyond their footprints.
// `clear`: rectangles `{ x, y, w, d }` (centred, as exits are) and circles `{ x, y, r }` that solid props never touch.
// `edges`: [{ side: 'north'|'east'|'south'|'west', depth, density? }] thickens the scatter in a strip along a side
//   (`density` is the extra, for every kind).
// A prop with `solid: false` may stand in a clear area; every other prop is kept out of it, footprint and all.
import { rng } from '../core/util.js';

const hits = (c, x, y, hw, hd) => c.r != null
  ? Math.hypot(Math.max(0, Math.abs(x - c.x) - hw), Math.max(0, Math.abs(y - c.y) - hd)) < c.r
  : Math.abs(x - c.x) < c.w / 2 + hw && Math.abs(y - c.y) < c.d / 2 + hd;

export function scatter({ w, d, seed, kinds, clear = [], edges = [] }) {
  const r = rng(seed), out = [];
  const strip = ({ side, depth }) => ({ north: [0, d - depth, w, depth], south: [0, 0, w, depth], west: [0, 0, depth, d], east: [w - depth, 0, depth, d] })[side];
  const place = (kind, [x0, y0, rw, rd]) => {
    const want = Math.round(kind.density * rw * rd);
    for (let n = 0, tries = 0; n < want && tries < want * 10 + 10; tries++) {
      const p = kind.make(x0 + r() * rw, y0 + r() * rd, r);
      if (!p) continue;
      const hw = (p.w || 0) / 2, hd = (p.d || 0) / 2, gap = kind.minGap ?? .4;
      if (p.x - hw < 0 || p.x + hw > w || p.y - hd < 0 || p.y + hd > d) continue;
      if (p.solid !== false && clear.some(c => hits(c, p.x, p.y, hw, hd))) continue;
      if (out.some(o => Math.abs(o.x - p.x) < hw + (o.w || 0) / 2 + gap && Math.abs(o.y - p.y) < hd + (o.d || 0) / 2 + gap)) continue;
      out.push(p); n++;
    }
  };
  const total = kinds.reduce((s, k) => s + (k.weight ?? 1), 0);
  for (const k of kinds) place({ ...k, density: k.density * (k.weight ?? 1) / total * kinds.length }, [0, 0, w, d]);
  for (const e of edges) for (const k of kinds) place({ ...k, density: (e.density ?? .1) * (k.weight ?? 1) / total }, strip(e));
  return out;
}

// For a check that runs on data alone: is there a way across the floor from `a` to `b` that solid props leave open?
// A coarse flood fill (cells of `step` units), the walker taken as a disc of radius `walker`. With `within` (a centred rectangle)
// the way must stay inside it: is a lane that is meant to be clear, clear.
export function laneOpen({ w, d, props, from, to, step = .5, walker = .3, within }) {
  const nx = Math.ceil(w / step), ny = Math.ceil(d / step), shut = new Uint8Array(nx * ny);
  if (within) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++)
    if (Math.abs((i + .5) * step - within.x) > within.w / 2 || Math.abs((j + .5) * step - within.y) > within.d / 2) shut[i + j * nx] = 1;
  for (const p of props) if (p.solid !== false) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++)
    if (Math.abs((i + .5) * step - p.x) < (p.w || 0) / 2 + walker && Math.abs((j + .5) * step - p.y) < (p.d || 0) / 2 + walker) shut[i + j * nx] = 1;
  const at = ({ x, y }) => Math.min(nx - 1, Math.floor(x / step)) + Math.min(ny - 1, Math.floor(y / step)) * nx;
  const seen = new Uint8Array(nx * ny), todo = [at(from)], goal = at(to);
  if (shut[todo[0]] || shut[goal]) return false;
  seen[todo[0]] = 1;
  while (todo.length) {
    const c = todo.pop();
    if (c === goal) return true;
    const i = c % nx, j = (c - i) / nx;
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]])
      if (a >= 0 && b >= 0 && a < nx && b < ny && !seen[a + b * nx] && !shut[a + b * nx]) { seen[a + b * nx] = 1; todo.push(a + b * nx); }
  }
  return false;
}
