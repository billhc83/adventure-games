// A test for the walking follower (docs/build/walking-follower.md), on the open ground east of the paddock: a stand-in figure
// (the player's own sheet, until the real cave dweller is drawn) to walk with, a rail pen whose one gap a crate can shut, and a
// marked spot to walk it to and leave it. The cave settlement itself is not designed yet; this only shows the tool works.
// flags.escort is 0 (stays), 1 (follows), 2 (home); flags.escortOpen says whether the pen's gap is open.
import { makeBox, makeFlat, makeSprite } from '../../../engine/core/props.js';
import { toScreen } from '../../../engine/core/proj.js';
import { makeFollower } from '../../../engine/mechanics/follower/index.js';
import { run } from '../../../engine/rooms/openground.js';

const PEN = { left: 31, right: 34.1, front: 10.2, back: 13.3, gap: [11.75, 13.3] };      // the gap is in the east rail, at the back
const FIGURE = { x: 29.4, y: 13 };
const MARK = { x: 38.5, y: 11.6, dir: 6 };
const R = .6;
const escort = room => room.game.flags.escort ?? 0;

// `at` shifts the whole test from where the numbers above lay it out.
export function escortPieces(sprites, at = { x: 0, y: 0 }) {
  const out = [];
  const HOME = { ...MARK, x: MARK.x + at.x, y: MARK.y + at.y };
  const rail = (from, to) => run(from, to, 1.55).forEach(([x, y]) => out.push(makeSprite(from[0] === to[0]
    ? { id: `rail${out.length}`, x, y, w: .2, d: 1.55, h: .8, dir: 1 } : { id: `rail${out.length}`, x, y, w: 1.55, d: .2, h: .8 }, sprites.fence)));
  const left = PEN.left + at.x, right = PEN.right + at.x, front = PEN.front + at.y, back = PEN.back + at.y, gap = PEN.gap.map(y => y + at.y);
  rail([left, back], [right, back]); rail([left, front], [left, back]); rail([left, front], [right, front]); rail([right, front], [right, gap[0]]);
  for (const [x, y] of [[left, front], [left, back], [right, front], [right, back], [right, gap[0]]])
    out.push(makeSprite({ id: `post${out.length}`, x, y, w: .2, d: .2, h: .8 }, sprites.fencepost));

  // The crate: in the gap while it is shut, stood beside it while it is open. Clicking either swaps them, and only the one in
  // the gap blocks the ground; the room works its grid out again.
  let room = null, seen = false;
  const open = () => !!room?.game.flags.escortOpen;
  const swap = r => { r.game.flags.escortOpen = !r.game.flags.escortOpen; r.regrid(); r.speak(r.game.flags.escortOpen ? 'escort.crate.open' : 'escort.crate.shut'); };
  const crateAt = (id, x, y, w, d, shown) => {
    const c = makeBox({ id, name: 'Crate', color: '#9a6a3c', x, y, w, d, h: .6, onUse: swap });
    const draw = c.draw, hit = c.hit, update = c.update;
    Object.defineProperty(c, 'solid', { get: () => shown(open()) });
    c.draw = (ctx, r) => { if (shown(open())) draw(ctx, r); };
    c.hit = (sx, sy) => shown(open()) && hit(sx, sy);
    c.update = (dt, r) => { room = r; if (!seen) { seen = true; r.regrid(); } update?.(dt, r); };       // known only once the room runs
    return c;
  };
  const mid = (gap[0] + gap[1]) / 2;
  const shut = crateAt('escort-crate', right, mid, .5, gap[1] - gap[0] - .2, o => !o);
  const aside = crateAt('escort-crate-aside', right + 1.3, 12.7 + at.y, .5, .6, o => o);
  Object.defineProperty(shut, 'use', { get: () => ({ x: right + (room?.player.x > right ? .9 : -.9), y: mid }) });   // from whichever side she is on
  out.push(shut, aside);

  // the marked spot, where it is walked to and left
  const spot = makeFlat({ id: 'escort-mark', name: 'Marked spot', x: HOME.x, y: HOME.y, w: R * 2, d: R * 2, use: { x: HOME.x - 1.6, y: HOME.y },
    onUse: r => {
      if (escort(r) !== 1) return r.speak('escort.mark');
      r.speak('escort.mark.go');
      figure.settle(r, HOME, rr => { rr.game.flags.escort = 2; rr.speak('follow.home'); });
    } }, (ctx, p) => {
    const a = toScreen(p.x, p.y);
    ctx.strokeStyle = 'rgba(255,230,150,.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.ellipse(a.x, a.y, R * 78, R * 78 * .6, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  });
  spot.hit = (sx, sy) => { const a = toScreen(HOME.x, HOME.y); return Math.hypot(sx - a.x, (sy - a.y) / .6) < R * 90; };

  const figure = makeFollower(sprites.juniper, {
    id: 'figure', name: 'Stranger', x: FIGURE.x + at.x, y: FIGURE.y + at.y, speed: .7, gap: 1.3,
    mode: r => escort(r) === 1 ? 'follow' : 'stay',
    stay: r => escort(r) === 2 ? HOME : null,
    lines: r => ['follow.stay', 'follow.come', 'follow.home'][escort(r)],
    onTalk: r => { if (!escort(r)) r.game.flags.escort = 1; },
    onItem: r => { r.speak('follow.item'); return true; },
    onBlocked: r => { r.game.flags.escortTold = (r.game.flags.escortTold ?? 0) + 1; r.speak('follow.blocked'); },
  });
  out.push(spot, figure);
  return out;
}
