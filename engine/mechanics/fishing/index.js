// Fishing: a cast onto water that already exists (a makePond, or any water a game draws), a dip to catch, and nothing
// else. There are no swimming fish; a fishing spot is a patch of faint rings, and the fish exist only as the items the
// game hands out. The tool knows no item names, fish names or places. See docs/toolbox.md and games/moonstone2/docs/build/fishing.md.
//
//   const [water, line] = makeFishing({ id, region: { x, y, rx, ry }, spots, rod, onCatch, ...options });
//
// It returns two props, to be spread into the room's props after the water: `water` is flat (the spots' rings and the
// range ring shown with the rod in hand) and `line` is drawn over everyone (the bobber, the line, the fish lifted).
//
// region    { x, y, rx, ry }: the water that can be cast onto. A click outside it is not a cast.
// range     how far from the player a cast can land (default 4.5). Further, she first walks to ground within range.
// scatter   radius of the random offset a cast lands with, uniform in a disk (default .7).
// spots     [{ x, y, r, fish: [{ id, weight }], when?(game) }]. The hook must land within `r` of x, y to get bites; `when`
//           hides a spot (no rings, no bites). Where spots overlap, the one whose centre is nearest the hook counts.
// wait      [3, 7] seconds from landing to a bite; window: 2 seconds it lasts. Both random each time.
// rod(held) true if the thing in the hand is the rod. The game says: the engine knows no item names.
// enabled(game)  optional, default always: false means the rod does nothing at the water (no ring, no cast) and
//           onDisabled(room) is said instead. The game reads its own flag here; the rod itself is never changed by it.
// onCatch(room, spot, fishId)  the game gives the item and speaks. onNothing(room): the hook landed outside every spot and
//           the line came in after a while. onFar(room): no ground within range of the click.
// sounds    { cast, land, bite, reel }: names from the game's own sounds, all optional.
// actions   { cast: 'fishcast', reel: 'fishreel' }: the room actions to play, held on their last frame; a room without
//           them plays `fallback` ('swing') and without that no motion at all.
// water     the pond prop, if it has splash(room, at): rings go out where the hook lands.
// icon(ctx, fishId)  draws a fish (centred on 0, 0) as it is lifted; random: a () => 0-1 for tests. Nothing is saved.
import { toScreen, toGround, PPU, SIN } from '../../core/proj.js';

const FLIGHT = .5, SHOW = 1.1, GIVE_UP = 6, NO_CLIP = .35;      // seconds: the bobber's flight, the fish shown, an unbitten line, a cast with no clip
const TAU = Math.PI * 2;

export function makeFishing({ id = 'fishing', region, range = 4.5, scatter = .7, spots = [], wait = [3, 7], window: bite = 2, rod, enabled = () => true,
  onCatch, onNothing, onFar, onDisabled, sounds = {}, actions = {}, fallback = 'swing', water, icon, random = () => Math.random() }) {
  const names = { cast: 'fishcast', reel: 'fishreel', ...actions };
  const inWater = (x, y) => ((x - region.x) / region.rx) ** 2 + ((y - region.y) / region.ry) ** 2 <= 1;
  const live = (room, s) => !s.when || s.when(room.game);
  const between = ([lo, hi]) => lo + random() * (hi - lo);
  let st = null;                                  // the line, when there is one: { phase, t, ... }
  let walk = null;                                // a cast waiting for her to arrive
  const play = (room, n) => sounds[n] && room.game.sound.play(sounds[n]);
  const clip = (room, n) => [names[n], fallback].find(c => room.def.actions?.[c]);

  const spotAt = (room, p) => {
    let best = null, bd = Infinity;
    for (const s of spots) {
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (live(room, s) && d <= s.r && d < bd) { best = s; bd = d; }
    }
    return best;
  };
  const pickFish = spot => {
    const total = spot.fish.reduce((n, f) => n + f.weight, 0);
    let at = random() * total;
    return (spot.fish.find(f => (at -= f.weight) < 0) ?? spot.fish.at(-1)).id;
  };
  const landing = click => {                      // the click plus a random offset, kept on the water
    for (let i = 0; i < 12; i++) {
      const a = random() * TAU, d = Math.sqrt(random()) * scatter, p = { x: click.x + Math.cos(a) * d, y: click.y + Math.sin(a) * d };
      if (inWater(p.x, p.y)) return p;
    }
    return click;
  };
  const end = room => { st = walk = null; room.release(); };            // the line comes in

  function start(room, click) {
    const pl = room.player, c = clip(room, 'cast');
    walk = null;
    st = { phase: 'cast', t: 0, land: landing(click) };
    play(room, 'cast');
    if (!c) return;
    room.act(c, click, null, { hold: true });
    pl.act.land = () => release(room);
  }
  function release(room) {                        // the rod is thrown: the bobber flies from its tip
    if (st?.phase !== 'cast') return;
    st.from = room.tipPoint(); st.phase = 'fly'; st.t = 0;
  }
  function landed(room) {
    const at = st.land, spot = spotAt(room, at);
    st.phase = 'float'; st.t = 0; st.spot = spot; st.wait = spot ? between(wait) : GIVE_UP;
    play(room, 'land'); water?.splash?.(room, at);
  }
  function reel(room) {                           // the dip was clicked: lift the fish
    const c = clip(room, 'reel');
    st.phase = 'lift'; st.t = 0; st.fish = pickFish(st.spot);
    play(room, 'reel');
    if (!c) return;
    room.act(c, st.land, null, { hold: true });
    room.player.act.land = () => { if (st?.phase === 'lift') { st.phase = 'show'; st.t = 0; } };
  }

  const water_ = {
    id, x: region.x, y: region.y, w: 0, d: 0, solid: false, interactive: false, flat: true, sortY: 0,
    get phase() { return st?.phase ?? null; },       // for the playthroughs: null, cast, fly, float, bite, lift or show
    update(dt, room) {
      const pl = room.player;
      if (walk && !pl.path.length && !pl.act) {                 // arrived
        const g = walk; walk = null;
        if (Math.hypot(g.x - pl.x, g.y - pl.y) <= range + .3) start(room, g);
      }
      if (!st) return;
      if (clip(room, 'cast') && !pl.act?.hold) { st = null; return; }      // walked away, or used another thing: the line is in
      st.t += dt;
      if (st.phase === 'cast' && !clip(room, 'cast') && st.t >= NO_CLIP) release(room);
      if (st.phase === 'fly' && st.t >= FLIGHT) landed(room);
      else if (st.phase === 'float' && st.t >= st.wait) {
        if (!st.spot) { onNothing?.(room); end(room); return; }
        st.phase = 'bite'; st.t = 0; play(room, 'bite'); water?.splash?.(room, st.land);
      } else if (st.phase === 'bite') {
        if (Math.floor(st.t * 1.4) !== Math.floor((st.t - dt) * 1.4)) water?.splash?.(room, st.land);
        if (st.t >= bite) { st.phase = 'float'; st.t = 0; st.wait = between(wait); }      // missed: it settles, and another comes
      } else if (st.phase === 'lift' && !clip(room, 'reel') && st.t >= NO_CLIP) { st.phase = 'show'; st.t = 0; }
      else if (st.phase === 'show' && st.t >= SHOW) { const { spot, fish } = st; end(room); onCatch(room, spot, fish); }
    },
    // Every click in the room comes here first; true means it was taken.
    grab(room, x, y) {
      const a = room.toArea(x, y), g = toGround(a.x, a.y), pl = room.player;
      walk = null;
      if (st) {
        if (st.phase === 'bite') { reel(room); return true; }
        if (st.phase === 'lift' || st.phase === 'show') return true;
        end(room);                                  // too early (or the bobber still in the air): in empty
        return inWater(g.x, g.y);
      }
      if (!rod(room.game.held) || !inWater(g.x, g.y)) return false;
      if (!enabled(room.game)) { onDisabled?.(room); return true; }
      if (Math.hypot(g.x - pl.x, g.y - pl.y) <= range) { start(room, g); return true; }
      // beyond range: walk to the nearest free ground within range of the click, then cast
      let best = null, bd = Infinity;
      for (let i = 0; i < 24; i++) for (const k of [.9, .7, .5]) {
        const s = { x: g.x + Math.cos(i / 24 * TAU) * range * k, y: g.y + Math.sin(i / 24 * TAU) * range * k }, d = Math.hypot(s.x - pl.x, s.y - pl.y);
        if (d < bd && room.grid.isFree(s.x, s.y) && !inWater(s.x, s.y)) { best = s; bd = d; }
      }
      if (!best) { onFar?.(room); return true; }
      room.walkTo(best.x, best.y, null);
      walk = g;
      return true;
    },
    draw(ctx, room) {
      const t = room.t;
      for (const [i, s] of spots.entries()) {
        if (!live(room, s)) continue;
        const a = toScreen(s.x, s.y);
        for (let k = 0; k < 2; k++) {
          const u = ((t * .5 + i * .37 + k * .5) % 1), w = (.25 + u * .6) * s.r * PPU;
          ctx.strokeStyle = `rgba(200,230,245,${.32 * (1 - u)})`; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(a.x, a.y, w, w * SIN, 0, 0, TAU); ctx.stroke();
        }
      }
      if (rod(room.game.held) && enabled(room.game) && !st) {              // how far a cast reaches from here
        const pl = room.player, a = toScreen(pl.x, pl.y);
        ctx.strokeStyle = 'rgba(255,240,190,.45)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.ellipse(a.x, a.y, range * PPU, range * PPU * SIN, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
    },
  };

  const over = {
    id: `${id}-line`, x: region.x, y: region.y, w: 0, d: 0, solid: false, interactive: false, flat: false, sortY: -2,
    draw(ctx, room) {
      if (!st || st.phase === 'cast') return;
      const land = toScreen(st.land.x, st.land.y);
      const hook = st.phase === 'fly' ? st.from : room.tipPoint();
      let b = land, dip = 0;                         // the bobber: sits and bobs, is pulled under at a bite, flies at first
      if (st.phase === 'fly') {
        const u = Math.min(1, st.t / FLIGHT);
        b = { x: hook.x + (land.x - hook.x) * u, y: hook.y + (land.y - hook.y) * u - Math.sin(u * Math.PI) * 70 };
      } else if (st.phase === 'bite') dip = Math.abs(Math.sin(st.t * 9)) * 7 * (st.t < bite ? 1 : 0);
      else b = { x: land.x, y: land.y + Math.sin(room.t * 2.2) * 1.2 };
      const live_ = st.phase === 'lift' || st.phase === 'show';
      const up = live_ ? Math.min(1, st.phase === 'show' ? st.t / SHOW : 0) : 0;
      if (st.phase === 'show') b = { x: land.x, y: land.y - up * 46 };
      const tipNow = st.phase === 'fly' ? room.tipPoint() : hook;
      ctx.strokeStyle = 'rgba(235,235,225,.75)'; ctx.lineWidth = 1;     // the line, with a little sag
      const sag = st.phase === 'fly' ? 6 : 14;
      ctx.beginPath(); ctx.moveTo(tipNow.x, tipNow.y); ctx.quadraticCurveTo((tipNow.x + b.x) / 2, Math.max(tipNow.y, b.y) + sag, b.x, b.y + dip); ctx.stroke();
      if (st.phase === 'show') {                    // the fish, lifted from the hook with a soft glow
        ctx.save(); ctx.translate(b.x, b.y - 8); ctx.shadowColor = 'rgba(255,245,200,.95)'; ctx.shadowBlur = 14; ctx.globalAlpha = Math.min(1, st.t * 4);
        (icon ?? ((c, fid) => { c.fillStyle = '#c9d3dc'; c.beginPath(); c.ellipse(0, 0, 14, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(12, 0); c.lineTo(20, -6); c.lineTo(20, 6); c.fill(); }))(ctx, st.fish);
        ctx.restore();
        return;
      }
      ctx.save(); ctx.translate(b.x, b.y + dip);   // the float: red above, white below
      ctx.fillStyle = '#f4f1e8'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#d63a30'; ctx.beginPath(); ctx.arc(0, 0, 4.5, Math.PI, TAU); ctx.fill();
      ctx.restore();
    },
  };
  return [water_, over];
}
