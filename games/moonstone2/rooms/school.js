// What the school's rooms share: the plastered and panelled walls of the hallway and library, a thing to click on
// that only has something to say, and a door in a wall. These rooms follow the plans of the school in the first
// story, dressed in the warm stone and plaster of Larkhollow.
import { makeSprite, makeWallSpot } from '../../../engine/core/props.js';
import { PPU, COS } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';

// Plaster over a dado of wooden boards, under dark beams. `hue` is the colour of the wood.
export function panelled({ wallH, seed, plaster, hue }) {
  return {
    face(g, w, h) {
      const r = rng(seed), dado = h - .95 * PPU * COS;
      g.fillStyle = plaster; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,240,210' : '50,30,10'},${r() * .07})`; g.beginPath(); g.ellipse(r() * w, r() * dado, 3 + r() * 20, 2 + r() * 9, 0, 0, 7); g.fill(); }
      for (let x = 0; x < w; x += 28) { g.fillStyle = `hsl(${hue},40%,${17 + r() * 7}%)`; g.fillRect(x + 1, dado, 26, h - dado); }
      g.fillStyle = `hsl(${hue},45%,11%)`;
      g.fillRect(0, 0, w, 14); g.fillRect(0, dado - 8, w, 10);
      const foot = g.createLinearGradient(0, h - 24, 0, h); foot.addColorStop(0, 'rgba(20,8,4,0)'); foot.addColorStop(1, 'rgba(20,8,4,.5)');
      g.fillStyle = foot; g.fillRect(0, h - 24, w, 24);
    },
    sideFace(g, quad) {
      const dado = .95 / wallH;
      quad(0, 1, 0, 1, plaster);
      for (let s = 0, i = 0; s < .99; s += .05, i++) quad(s + .002, Math.min(1, s + .048), 0, dado, `hsl(${hue},38%,${i % 2 ? 14 : 17}%)`);
      quad(0, 1, dado, dado + .03, `hsl(${hue},45%,11%)`);
      quad(0, 1, .95, 1, `hsl(${hue},45%,11%)`);
    },
    cap: '#8a6a48',
  };
}

// A thing that only has something to say.
export const thing = sprites => (id, name, kind, x, y, w, d, h, use, line) =>
  makeSprite({ id, name, x, y, w, d, h, use, ...(line && { onUse: room => room.speak(line) }) }, sprites[kind]);

// A way through a wall: through it if it opens, otherwise with a word about why not.
export const doorway = (room, id, name, at, to, shut) =>
  makeWallSpot({ id, name, lean: 0, ...at, onUse: r => to ? r.game.travel(to) : r.speak(shut) }, room.d, room.w, room.wallH);

// Furniture that only stands there: nothing to click, nothing to say. [kind, x, y, w, d, h], with `flat` for a rug.
export const furniture = (sprites, list) => list.map(([kind, x, y, w, d, h, flat], i) =>
  makeSprite({ id: `${kind}-${i}`, x, y, w, d, h, ...(flat && { flat: true, solid: false }) }, sprites[kind]));

// A flat doorstep at the near side of a room, which leads out behind the player.
export const doorstep = (sprites, id, name, x, to, kind = 'hallStep') => {
  const step = makeSprite({ id, name, solid: false, x, y: .32, w: 1.9, d: .6, h: .1, use: { x, y: .4 }, onUse: r => r.game.travel(to) }, sprites[kind]);
  step.sortY = 6;                                    // flat on the ground: anyone standing on it is drawn over it
  return step;
};

// A built thing that is a way through: stairs, a hatch, a rope, a lift. Clicking it walks to `use` and goes to room `to`.
export const passage = (sprites, kind, id, name, at, size, use, to) =>
  makeSprite({ id, name, ...at, ...size, use, onUse: r => r.game.travel(to) }, sprites[kind]);
