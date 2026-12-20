// A raised ledge across an open area, with flights of steps up it. Nothing has a height: the ground above is the same
// floor, farther back, and the face stands on a strip of floor exactly deep enough to reach it on screen. Nobody can
// cross that strip except by the steps, so walking "back" up them reads as climbing; the steps are taken slower. The face looks at the camera, and
// nobody can walk behind it or under it.
//
//   makeLedge({ y, from, to, back, stairs: [x], art: { faces: [sprite], end, steps } })  -> props
//
// y is the floor line the face stands on, running from x `from` to x `to`; `back` is the area's depth; `stairs` are the
// middles of the flights. The art is rendered to the sizes below (games/moonstone2/art/nature.py: cliff, cliffend,
// steps). Put the props first among the room's, in the order given: they are flat, so everything stands in front.
import { toScreen, PPU, SIN } from '../core/proj.js';
import { makeFlat, makeSprite } from '../core/props.js';
import { run } from './openground.js';

export const LEDGE = 1.1;                        // the floor the face covers
const FLIGHT = .85, SHOULDER = 1.3, REACH = .8;  // half the walkable width of steps; where their shoulders stand; how far they come out
const PIECE = 1.55;                              // a length of face
const CLIMB = .5;                                // how fast the steps are walked, as a share of the usual

export function makeLedge({ y, from = 0, to, back, stairs = [], art }) {
  const flat = p => Object.assign(p, { flat: true, interactive: false, solid: false });
  const piece = (id, sprite, x) => flat(makeSprite({ id, x, y, w: PIECE, d: 0, h: 1.3 }, sprite));

  // the shade the face throws on the ground at its foot, and a little more of the sky on the ground above
  const shade = makeFlat({ id: 'ledge', x: (from + to) / 2, y, w: to - from, d: LEDGE }, ctx => {
    const foot = toScreen(from, y), wide = (to - from) * PPU, near = foot.y + .55 * PPU * SIN;
    const dark = ctx.createLinearGradient(0, foot.y - 6, 0, near);
    dark.addColorStop(0, 'rgba(0,0,10,.6)'); dark.addColorStop(1, 'rgba(0,0,10,0)');
    ctx.fillStyle = dark; ctx.fillRect(foot.x, foot.y - 6, wide, near - foot.y + 6);
    const top = toScreen(from, y + LEDGE).y, far = toScreen(from, back).y;
    ctx.fillStyle = 'rgba(150,190,240,.11)'; ctx.fillRect(foot.x, far, wide, top - far);
  });
  // where (px, py) is taken, for someone `margin` wide
  shade.blocks = (px, py, margin = 0) => {
    if (px < from - margin || px > to + margin || py > y + LEDGE + margin) return false;
    const off = Math.min(Infinity, ...stairs.map(x => Math.abs(px - x)));
    if (off < FLIGHT - margin) return false;                                  // on the steps
    return py > y - margin - (off < SHOULDER + .35 ? REACH : 0);              // the steps' sides come out further
  };

  shade.pace = (px, py) => py > y - REACH && py < y + LEDGE && stairs.some(x => Math.abs(px - x) < FLIGHT) ? CLIMB : 1;

  const ends = [from, ...stairs.flatMap(x => [x - SHOULDER, x + SHOULDER]), to];
  const faces = [];
  for (let i = 0; i < ends.length; i += 2) for (const [x] of run([ends[i], y], [ends[i + 1], y], PIECE))
    faces.push(piece(`cliff${faces.length}`, art.faces[faces.length % art.faces.length], x));
  return [shade, ...faces,                                                   // left to right: shadows fall to the right
    ...stairs.flatMap((x, i) => [piece(`steps${i}`, art.steps, x), piece(`shoulderW${i}`, art.end, x - SHOULDER), piece(`shoulderE${i}`, art.end, x + SHOULDER)])];
}
