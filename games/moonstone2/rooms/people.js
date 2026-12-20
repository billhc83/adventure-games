// What the people and small things of the Larkhollow trail share (docs/build/larkhollow-trail.md).
import { makeFlat } from '../../../engine/core/props.js';
import { toScreen } from '../../../engine/core/proj.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { nudgeOf } from '../story.js';

// A small thing standing on something (a jar on a counter): found by a ring round its point on screen, drawn by the game.
// `x, y, z` is where it stands, `sortY` where it is drawn among the things in front and behind (just in front of what it stands on),
// and `draw(ctx, a, room, p)` paints it with `a` the screen point.
// placeholder: art to come (these are drawn in code)
export function smallThing({ id, name, x, y, z = 0, r = 22, sortY = y, shown, use, onUse, onItem, draw }) {
  const p = makeFlat({ id, name, x, y, w: .4, d: .4, use, onUse, onItem }, (ctx, q, room) => { if (q.shown) draw(ctx, toScreen(x, y, z), room, q); });
  p.flat = false; p.sortY = sortY; p.shown = true;
  if (shown) { p.shown = false; p.interactive = false; }
  if (shown) p.update = (dt, room) => { p.shown = shown(room.game); p.interactive = p.shown && !!onUse; };     // `shown(game)`: only there while it is true
  p.hit = (sx, sy) => { const a = toScreen(x, y, z); return Math.hypot(sx - a.x, sy - a.y + r / 2) < r; };
  return p;
}

// Button, who comes along into every room it is put in and gives the one nudge for the step the player is on.
export function button(sprites, at = { x: 2.2, y: 3.6 }) {
  return makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', ...at,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    hints: room => [nudgeOf(room.game.flags)],
  });
}

// Somewhere Button croaks at, once a visit, when the player comes within `range` and `when(game)` holds (the ring of trees).
export function croakAt({ x, y, range, line, when }) {
  let done = false;
  return { id: 'croak-at', x, y, solid: false, interactive: false, flat: true, sortY: -1, rect: { x: 0, y: 0, w: 0, h: 0 }, hit: () => false, draw() {},
    update(dt, room) {
      if (done || room.say || !when(room.game)) return;
      const p = room.player;
      if (Math.hypot(p.x - x, p.y - y) < range) { done = true; room.speak(line); }
    } };
}
