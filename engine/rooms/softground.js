// A patch of soft ground (mud, bog, wet silt): the player wades through it slowly, but whoever follows them will not enter
// it while it is wet. A thing the game names dries it, a few uses at a time, and then everyone walks it as usual.
// Nothing is saved here: the game's flags are the state (`wet` reads one, `onDry` sets it). See docs/toolbox.md.
//
//   makeSoftGround({ id, name?, x, y, w, d, shape?, slow?, wet, dryWith, onDry, act?, swings?, miss?, look?, use?, seed? }) -> prop
//
//   x, y, w, d    the patch, a rectangle of ground centred on x, y; or `shape`: a list of { x, y, w, d } for a ragged patch
//   slow .45      the share of the usual walking pace on it while wet (the room's `pace` hook)
//   wet(game)     true while it is still wet: slows the player and is held to a follower (the follower's `holds` hook)
//   dryWith(held, game)   true if the held thing dries it (the game says which; this never names one)
//   act 'swing'   the room action played when it is used, unless the held thing's own gesture already is
//   swings 3      how many uses it takes; the patch lightens a step each time
//   onDry(room)   the game sets its flag; then the room works its grid out again, so a follower's path updates
//   miss          { powerId: 'line.id' }: said when that power is used on it and does not dry it
//   look          { wet, dry }: each a draw function (ctx, patch, room) or a sprite; a drawn, ragged-edged stand-in by default
//   use           where the player stands to use it (default: just off its near edge)
// While nothing is held it is not clickable, so the player can always walk across it.
import { toScreen, toGround, PPU } from '../core/proj.js';
import { makeFlat } from '../core/props.js';

const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// the edge of one rectangle as a ragged ring of points
function ring(r, seed) {
  const pts = [], n = Math.max(8, Math.round((r.w + r.d) * 4)), per = n / 4;
  for (let i = 0; i < n; i++) {
    const side = Math.floor(i / per), t = (i % per) / per, j = (hash(i, seed) - .5) * .5, k = .3 + hash(seed, i) * .2;
    const [x, y] = [[r.x - r.w / 2 + t * r.w, r.y - r.d / 2], [r.x + r.w / 2, r.y - r.d / 2 + t * r.d],
      [r.x + r.w / 2 - t * r.w, r.y + r.d / 2], [r.x - r.w / 2, r.y + r.d / 2 - t * r.d]][side];
    pts.push([x + (side % 2 ? (side === 1 ? -k : k) : j), y + (side % 2 ? j : (side === 0 ? k : -k))]);
  }
  return pts;
}

const stand = (ctx, rings, fill, edge) => {
  ctx.fillStyle = fill; ctx.strokeStyle = edge; ctx.lineWidth = 2;
  for (const pts of rings) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => { const a = toScreen(x, y); i ? ctx.lineTo(a.x, a.y) : ctx.moveTo(a.x, a.y); });
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
};

export function makeSoftGround({ id, name = 'Soft ground', x, y, w, d, shape, slow = .45, wet, dryWith, onDry, act = 'swing', swings = 3,
  miss = {}, look = {}, use, seed = 1 }) {
  const rects = shape || [{ x, y, w, d }];
  const rings = rects.map((r, i) => ring(r, seed + i));
  const lo = { x: Math.min(...rects.map(r => r.x - r.w / 2)), y: Math.min(...rects.map(r => r.y - r.d / 2)) };
  const hi = { x: Math.max(...rects.map(r => r.x + r.w / 2)), y: Math.max(...rects.map(r => r.y + r.d / 2)) };
  const on = (px, py) => rects.some(r => Math.abs(px - r.x) <= r.w / 2 && Math.abs(py - r.y) <= r.d / 2);
  let room = null, done = 0;                                   // the room it stands in; uses so far (not saved: only the game's flag is)

  const paint = (what, fallback) => (ctx, p, rm) => {
    if (typeof what === 'function') return what(ctx, p, rm);
    if (what?.dirs) {                                          // a sprite, placed as makeSprite places one
      const m = what.meta, k = PPU / m.ppu, f = toScreen(p.x, p.y, 0);
      return ctx.drawImage(what.dirs[0].img, f.x - m.anchorX * k, f.y - m.anchorY * k, m.size * k, m.size * k);
    }
    fallback(ctx);
  };
  const drawWet = paint(look.wet, ctx => { stand(ctx, rings, 'rgba(52,38,26,.92)', 'rgba(30,22,16,.7)'); });
  const drawDry = paint(look.dry, ctx => { stand(ctx, rings, 'rgba(150,126,92,.85)', 'rgba(120,98,70,.5)'); });

  const p = makeFlat({ id, name, x: (lo.x + hi.x) / 2, y: (lo.y + hi.y) / 2, w: hi.x - lo.x, d: hi.y - lo.y }, (ctx, patch, rm) => {
    room = rm;
    const f = wet(rm.game) ? Math.min(done, swings - 1) / swings : 1;       // how dry: 0 wet through, 1 dry
    if (f > 0) drawDry(ctx, patch, rm);
    if (f < 1) { ctx.save(); ctx.globalAlpha = 1 - f; drawWet(ctx, patch, rm); ctx.restore(); }
  });
  p.use = use || { x: (lo.x + hi.x) / 2, y: hi.y + .6 };
  p.update = (dt, rm) => { room = rm; };
  p.hit = (ax, ay) => { const g = toGround(ax, ay); return on(g.x, g.y); };
  // only a thing in the hand makes it clickable, so it never gets in the way of walking over it
  Object.defineProperty(p, 'interactive', { get: () => !!(room && room.game.held && wet(room.game)), set() {} });
  const isWet = () => !!room && wet(room.game);
  p.pace = (px, py) => isWet() && on(px, py) ? slow : 1;
  p.holds = (px, py) => isWet() && on(px, py);

  p.onItem = (rm, held) => {
    room = rm;
    if (!wet(rm.game)) return false;
    if (!dryWith(held, rm.game)) {
      if (held.type !== 'powers' || !miss[held.id]) return false;
      rm.speak(miss[held.id]);
      return true;
    }
    if (!rm.player.act && rm.def.actions?.[act]) rm.act(act, { x: p.x, y: p.y });     // the motion, unless the held thing's gesture already plays one
    if (++done >= swings) { onDry?.(rm); rm.regrid(); }
    return true;
  };
  return p;
}
