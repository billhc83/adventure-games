// The Heartwood's Water Hall, wing 2 (docs/heartwood-water.md): the Quay, the Basin Hall (three basins, the Tidecar), the Gallery above it,
// the Silt Pool (the Keeper's Wheel and the sea-gem lie at its bottom) and the Keeper's Room (the case with the Water leaf); and Old Mother
// Whelk's two rain barrels, which teach "pour until full" (the net-loft, in the lake town that is not built yet: a test door reaches it).
// Flags (all in game.flags): water_threshold (Ebb has parted the Quay's pool), basin_a, basin_b, basin_c (levels, saved), tidecar_up (C holds 7),
// silt_parted (Ebb has parted the Silt Pool; not in the doc's list), silt_cleared, wheel_taken, gem_taken (read by the Gem Hall), keeper_door_open
// (the wheel is in the socket; not in the doc's list), case_open, leaf_water, whelk_barrels, seen_water* (first-visit lines).
// Reset (the doc's open question 1, recommended): the Basin Hall empties itself when the player leaves it for the Quay, unless the Tidecar is up
// (C holds 7), so a half-solved hall never traps anyone and a solved one stays solved. The Reset button in the close-up does the same by hand.
// Pour needs Ebb CAST at the basins (hold Ebb, click a basin); emptying needs the drying tool used on them. Both stay turned on for that visit.
// TODO(whelk): Whelk and the sea-script translation are not built: the harbour-keeper's log reads for anyone (the mural shows the same in pictures).
// TODO(ebb): Ebb is given by a test door (rooms/plains.js); the lake town will teach it. The pole route to the wheel is a plain use of the pole
// on the silt (a cast and a catch), not the fishing tool.
// placeholder: art to come (everything here is drawn in code from existing sprites and colours; the basins, the Tidecar, the pool, the mural)
import { makeBox, makeFlat, makeSprite, makeWallSpot } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { toScreen, toGround } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { VesselsScene } from '../../../engine/puzzles/vessels.js';
import { LockScene } from '../../../engine/mechanics/lock/index.js';
import { makeSoftGround } from '../../../engine/rooms/softground.js';
import { doorstep } from './school.js';
import { smallThing } from './people.js';
import { STONE, floor } from './towerlook.js';

// ---- the puzzle's numbers (kept in step with the doc by tools/check-waterhall.mjs) -------------------------------------------------------
const CAPS = [4, 5, 9], TARGET = 7, CASE_CODE = '459';           // basins A, B, C; exactly 7 in C; the case answers to the basins, small to great
const level = f => [f.basin_a ?? 0, f.basin_b ?? 0, f.basin_c ?? 0];
const setLevel = (f, a) => { [f.basin_a, f.basin_b, f.basin_c] = a; f.tidecar_up = a[2] === TARGET; };
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);

// ---- what the player carries ---------------------------------------------------------------------------------------------------------------
const wheelIcon = c => { c.strokeStyle = '#8a6a3a'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 12, 0, 7); c.stroke(); c.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); c.stroke(); } };
const seaGemIcon = c => { c.fillStyle = '#3fd0c8'; c.beginPath(); c.moveTo(0, -14); c.lineTo(13, 10); c.lineTo(-13, 10); c.closePath(); c.fill(); c.strokeStyle = '#e8ffff'; c.lineWidth = 2; c.stroke(); };
const waterLeafIcon = c => { c.fillStyle = '#5fb4d8'; c.beginPath(); c.ellipse(0, 0, 16, 8, -.7, 0, 7); c.fill(); c.strokeStyle = '#1f5a7a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-11, 11); c.lineTo(11, -11); c.stroke(); };
const dryingIcon = c => { c.strokeStyle = '#b5793f'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, 14); c.lineTo(14, -14); c.stroke();
  c.fillStyle = '#9fd0e8'; c.beginPath(); c.ellipse(9, -9, 11, 8, -.8, 0, 7); c.fill(); c.strokeStyle = '#4a7a9a'; c.lineWidth = 2; c.stroke(); };
export const waterItems = {
  keeper_wheel: { name: 'Keeper\'s wheel', icon: wheelIcon },
  sea_gem: { name: 'Sea-gem', icon: seaGemIcon },
  leaf_water: { name: 'Water leaf', icon: waterLeafIcon },
};
export const waterPowers = { ebb: { name: 'Ebb', color: '#7fc4ff', fill: '#7fc4ff' } };            // `fill` is the colour of its disc on the bar
// Ebb cast on the scrubber makes the drying tool (docs/items-spells.md); the Gem Hall's side door already takes it.
export const waterUpgrades = [{ of: 'scrubber', with: 'powers:ebb', makes: 'drying', name: 'Drying tool', line: 'combine.drying', gesture: 'swing', icon: dryingIcon }];

// What the test door on the plains hands over: a stick and a sail, Ebb, and the drying tool already made of them (a scrubber with Ebb on it).
export function giveWaterKit(game) {
  const inv = game.mod.inventory, c = game.state.modules.combine;
  for (const i of ['stick', 'sail']) inv.add(i);
  game.mod.powers.learn('ebb');
  const pair = ['inventory:sail', 'inventory:stick'].join('+');
  if (!c.made.some(parts => parts.map(p => `${p.type}:${p.id}`).sort().join('+') === pair)) c.made.push([{ type: 'inventory', id: 'stick' }, { type: 'inventory', id: 'sail' }]);
  const up = (c.upgraded ??= {})[pair] ??= [];
  if (!up.includes('powers:ebb')) up.push('powers:ebb');
}

// ---- drawing helpers -----------------------------------------------------------------------------------------------------------------------
const arch = (ctx, x, y, w, h) => { const r = w / 2; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); };
const quad = (ctx, x0, y0, x1, y1, z = 0) => {
  const a = toScreen(x0, y0, z), b = toScreen(x1, y0, z), c = toScreen(x1, y1, z), d = toScreen(x0, y1, z);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
};
// A stretch of still water on the floor, with a slow glint and ripples.
function water(ctx, x0, y0, x1, y1, t, alpha = .85, deep = false) {
  if (x1 - x0 < .02) return;
  quad(ctx, x0, y0, x1, y1);
  const a = toScreen(x0, y1), b = toScreen(x1, y0), g = ctx.createLinearGradient(0, a.y, 0, b.y);
  g.addColorStop(0, deep ? '#1a4a78' : '#3a86b8'); g.addColorStop(1, deep ? '#0f2c50' : '#2a6a9c');
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.fill(); ctx.clip();
  ctx.strokeStyle = 'rgba(210,235,255,.28)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const y = y0 + (y1 - y0) * ((i + .5) / 9), s = toScreen(x0, y), e = toScreen(x1, y);
    ctx.beginPath(); for (let k = 0; k <= 16; k++) { const u = k / 16; ctx.lineTo(s.x + (e.x - s.x) * u, s.y + (e.y - s.y) * u + Math.sin(t * 1.4 + u * 9 + i * 1.9) * 1.6); } ctx.stroke();
  }
  ctx.restore();
  quad(ctx, x0, y0, x1, y1); ctx.strokeStyle = 'rgba(180,220,245,.45)'; ctx.lineWidth = 2; ctx.stroke();
}
const wetFloor = (ROOM, seed) => floor(ROOM, seed, 200, 20, 17, .55);
const common = (sprites, ROOM, seed, xs, entries, extra = {}) => ({
  ...ROOM, player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing, fishcast: sprites.fishcast, fishreel: sprites.fishreel },
  wallLook: STONE(seed), floorLook: wetFloor(ROOM, seed + 1),
  decor: xs.map(x => ({ sprite: sprites.sconce, x, z0: 1.4 })), glows: xs.map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 80 })),
  entries, ...extra,
});
const first = (flag, line) => room => { const f = room.game.flags; if (!f[flag]) { f[flag] = true; room.speak(line); } };
const inside = (r, x, y) => Math.abs(x - r.x) <= r.w / 2 && Math.abs(y - r.y) <= r.d / 2;
// A flat patch of floor that can be clicked (the pool, a grating): screen points are turned back into ground ones.
const clickable = (p, r) => { p.hit = (sx, sy) => { const g = toGround(sx, sy); return inside(r, g.x, g.y); }; return p; };

// ---- 1. the Quay ---------------------------------------------------------------------------------------------------------------------------
const QUAY = { w: 9, d: 6.2, wallH: 2.6, spawn: { x: 4.5, y: 0.9 } };
const POOL = { x: 4.5, y: 4.4, w: 9, d: 1.2 };                 // across the whole landing, near the back wall: no way round
const QDOOR = { x: 4.5, w: 1.4, h: 2.1 };

export const buildQuay = sprites => {
  const st = { partAt: null };
  return makeRoom(common(sprites, QUAY, 301, [1.0, 8.0], {
    w_1_4: { x: 4.5, y: 0.9, dir: 4 }, waterbasins: { x: QDOOR.x, y: QUAY.d - 1.2, dir: 0 },
  }, {
    lights: [{ x: 4.5, y: 1.6, z: 1.0, r: 260, col: '200,230,255' }, { x: 4.5, y: 5.4, z: 1.0, r: 200, col: '200,230,255' }],
    onArrive: first('seen_waterquay', 'water.quay.enter'),
  }), () => [
    doorstep(sprites, 'quay-way-out', 'Way out', 4.5, 'w_1_4'),
    quayPool(st),
    makeWallSpot({ id: 'tide-mural', name: 'Mural of tides', lean: 0, x: 2.3, w: 2.6, h: 1.5, z0: .6, use: { x: 2.3, y: 2.9 },
      onUse: room => room.speak('water.mural'), paint: (ctx, p) => tideMural(ctx, p.rect) }, QUAY.d, QUAY.w, QUAY.wallH),
    makeSprite({ id: 'harbour-log', name: 'Harbour-keeper\'s log', x: 7.4, y: 2.0, w: 1.2, d: .7, h: .8, use: { x: 7.4, y: 1.3 },
      onUse: room => room.speakAll('water.log', 'water.log.more') }, sprites.sideTable),
    makeWallSpot({ id: 'basin-door', name: 'Way to the basins', lean: 0, x: QDOOR.x, w: QDOOR.w, h: QDOOR.h, z0: 0, use: { x: QDOOR.x, y: QUAY.d - .55 },
      onUse: room => room.game.flags.water_threshold ? room.game.travel('waterbasins') : room.speak('water.door.far'),     // a way with no path to it counts as reached, so the door asks
      paint: (ctx, p) => doorway(ctx, p.rect, '#0a1626') }, QUAY.d, QUAY.w, QUAY.wallH),
  ]);
};

function doorway(ctx, { x, y, w, h }, dark) {
  ctx.save(); arch(ctx, x, y, w, h); ctx.clip(); ctx.fillStyle = dark; ctx.fillRect(x, y, w, h); ctx.restore();
  ctx.strokeStyle = '#4a5a72'; ctx.lineWidth = 6; arch(ctx, x, y, w, h); ctx.stroke();
}

// The pool across the landing: it will not be waded. Ebb parts it, and it stays parted.
function quayPool(st) {
  const p = makeFlat({ id: 'quay-pool', name: 'Pool', ...POOL, solid: true, use: { x: 4.5, y: POOL.y - POOL.d / 2 - .55 },
    onUse: room => room.speak(room.game.flags.water_threshold ? 'water.pool.parted' : 'water.pool.still'),
    onItem: (room, h) => {
      const f = room.game.flags;
      if (h.type === 'combine' && h.id === 'drying') { room.speak('water.pool.drying'); return true; }
      if (h.type !== 'powers' || h.id !== 'ebb') return false;
      if (f.water_threshold) { room.speak('water.pool.parted'); return true; }
      f.water_threshold = true; st.partAt = room.t;
      room.speak('water.pool.part');
      return true;
    } },
  (ctx, q, room) => {
    const k = room.game.flags.water_threshold ? (st.partAt == null ? 1 : ease((room.t - st.partAt) / 1.6)) : 0, gap = k * 2.4, cx = POOL.x;
    const x0 = POOL.x - POOL.w / 2, x1 = POOL.x + POOL.w / 2, y0 = POOL.y - POOL.d / 2, y1 = POOL.y + POOL.d / 2;
    if (k > 0) { quad(ctx, cx - gap / 2, y0, cx + gap / 2, y1); ctx.fillStyle = '#2a3446'; ctx.fill(); }          // the wet stone floor of the way through
    water(ctx, x0, y0, cx - gap / 2, y1, room.t, .9);
    water(ctx, cx + gap / 2, y0, x1, y1, room.t, .9);
    if (k > 0) {                                                                                                  // the water stands up a little at each wall of the way
      for (const x of [cx - gap / 2, cx + gap / 2]) { const a = toScreen(x, y0, .3), b = toScreen(x, y1, .3), c = toScreen(x, y1, 0);
        ctx.strokeStyle = 'rgba(190,230,255,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(190,230,255,.25)'; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.stroke(); }
    }
  });
  clickable(p, POOL);
  p.update = (dt, room) => {                   // the way is shut while it is whole, and open once it is parted (a saved game opens at once)
    const want = !room.game.flags.water_threshold;
    if (p.solid !== want) { p.solid = want; room.regrid(); }
  };
  return p;
}

// The mural of tides: three basins in a row and the water going from one into the next, in pictures.
function tideMural(ctx, { x, y, w, h }) {
  ctx.fillStyle = '#16304e'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#c8b070'; ctx.lineWidth = 4; ctx.strokeRect(x, y, w, h);
  const bw = w * .22, base = y + h * .8;
  [[.16, .35, .5], [.46, .5, .3], [.76, .7, .6]].forEach(([fx, hh, fill]) => {                       // three vessels, each its own height; a different fill in each
    const bx = x + w * fx - bw / 2, bh = h * hh;
    ctx.strokeStyle = '#d8e4f4'; ctx.lineWidth = 3; ctx.strokeRect(bx, base - bh, bw, bh);
    ctx.fillStyle = '#4a9ad0'; ctx.fillRect(bx + 2, base - bh * fill, bw - 4, bh * fill);
  });
  ctx.strokeStyle = '#ffd860'; ctx.fillStyle = '#ffd860'; ctx.lineWidth = 3;                          // the water goes across, as an arrow
  for (const [a, b] of [[.28, .38], [.58, .68]]) {
    ctx.beginPath(); ctx.moveTo(x + w * a, y + h * .3); ctx.quadraticCurveTo(x + w * (a + b) / 2, y + h * .12, x + w * b, y + h * .3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w * b, y + h * .3); ctx.lineTo(x + w * b - 9, y + h * .24); ctx.lineTo(x + w * b - 3, y + h * .38); ctx.fill();
  }
}

// ---- 2. the Basin Hall -----------------------------------------------------------------------------------------------------------------------
const HALL = { w: 12, d: 6.6, wallH: 2.8, spawn: { x: 6, y: 0.9 } };
// Basin A holds 4, B holds 5, C holds 9. C is the lift basin: the Tidecar floats in it. Each has a tap, a wheel at its front.
const BASINS = [
  { id: 'a', name: 'Basin', x: 2.1, y: 4.0, w: 1.5, d: 1.2, h: .7 }, { id: 'b', name: 'Basin', x: 5.1, y: 4.0, w: 1.6, d: 1.2, h: .8 },
  { id: 'c', name: 'Great basin', x: 9.0, y: 4.0, w: 2.4, d: 1.8, h: 1.0 },
];
const CAR_Z = l => 1.05 + l * .1;                               // the Tidecar's height at C's level: level with the Gallery floor at 7
const GALLERY_Z = CAR_Z(TARGET);

export const buildWaterBasins = sprites => {
  const st = { opened: { pour: false, empty: false }, shown: null };
  const leave = (room, to) => { if (to === 'waterquay' && room.game.flags.tidecar_up !== true) setLevel(room.game.flags, [0, 0, 0]); room.game.travel(to); };
  const quayStep = doorstep(sprites, 'basins-way-out', 'Back to the quay', 6, 'waterquay');
  quayStep.onUse = room => leave(room, 'waterquay');
  return makeRoom(common(sprites, HALL, 311, [1.0, 11.0], {
    waterquay: { x: 6, y: 0.9, dir: 4 }, watergallery: { x: BASINS[2].x, y: BASINS[2].y - BASINS[2].d / 2 - .9, dir: 0 },
  }, {
    lights: [{ x: 6, y: 2.0, z: 1.2, r: 330, col: '200,230,255' }, { x: 6, y: 5.6, z: 1.0, r: 260, col: '200,230,255' }],
    onArrive: first('seen_waterbasins', 'water.basins.enter'),
    onResume(room, result) {
      if (!result?.water_solved) return;
      room.speak('water.car.up');
    },
  }), () => {
    return [
      quayStep,
      makeFlat({ id: 'gallery-ledge', name: 'Gallery', x: 9, y: 6.0, w: 3.2, d: 1.2 }, (ctx) => {                      // the Gallery's edge, high on the back wall above the great basin
        quad(ctx, 7.4, 5.4, 10.6, 6.6, GALLERY_Z); ctx.fillStyle = '#3a4258'; ctx.fill();
        const a = toScreen(7.4, 5.4, GALLERY_Z), b = toScreen(10.6, 5.4, GALLERY_Z), c = toScreen(10.6, 5.4, GALLERY_Z - .22), d = toScreen(7.4, 5.4, GALLERY_Z - .22);
        ctx.fillStyle = '#2a3046'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.fill();
        ctx.strokeStyle = '#6a7898'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }),
      ...BASINS.map((b, i) => basin(st, b, i)),
      ...BASINS.map((b, i) => tap(st, b, i)),
      tidecar(st),
      makeWallSpot({ id: 'basin-verse', name: 'Verse', lean: 0, x: 7.0, w: 1.6, h: 1.0, z0: 1.0, use: { x: 7.0, y: HALL.d - .8 },
        onUse: room => room.speakAll('water.verse', 'water.verse.more'), paint: (ctx, p) => {
          const { x, y, w, h } = p.rect; ctx.fillStyle = '#26324a'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#c8b070'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
          ctx.strokeStyle = 'rgba(225,205,160,.6)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
          for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 10, y + h * (.2 + i * .2)); ctx.lineTo(x + w - 10 - (i % 2) * 18, y + h * (.2 + i * .2)); ctx.stroke(); }
          ctx.setLineDash([]); } }, HALL.d, HALL.w, HALL.wallH),
    ];
  });

  // Opens the close-up on the three basins, with what is turned on this visit.
  function openBasins(room, at) {
    const g = room.game, f = g.flags;
    g.push(new VesselsScene({
      vessels: CAPS.map((cap, i) => ({ id: 'abc'[i], cap, amount: level(f)[i] })), start: [0, 0, 0],
      goal: { vessel: 'c', amount: TARGET }, showMark: true,
      fill: () => true, pour: () => st.opened.pour, empty: () => st.opened.empty,
      onChange: (game, amounts) => setLevel(game.flags, amounts),
      lines: { hint: 'ui.water.hint', locked: 'ui.water.locked', done: 'ui.water.done' },
      result: { water_solved: true },
      onSolve: game => { game.flags.tidecar_up = true; },
    }), at);
  }

  function basin(st, b, i) {
    const p = makeBox({ id: `basin-${b.id}`, name: b.name, x: b.x, y: b.y, w: b.w, d: b.d, h: b.h, color: '#6a7a92',
      use: { x: b.x, y: b.y - b.d / 2 - .6 },
      onUse: (room, q) => openBasins(room, q.center),
      onItem: (room, h, q) => {
        if (h.type === 'powers' && h.id === 'ebb') { st.opened.pour = true; openBasins(room, q.center); return true; }
        if (h.type === 'combine' && h.id === 'drying') { st.opened.empty = true; openBasins(room, q.center); return true; }
        return false;
      } },
    (ctx, q, room) => {
      const { front } = q.geom, f = room.game.flags, want = level(f)[i];
      st.shown ??= level(f);                                                                                          // shown eases toward the saved level
      st.shown[i] += (want - st.shown[i]) * .08;
      const gx = front.x + front.w * .2, gw = front.w * .6, gy = front.y + front.h * .14, gh = front.h * .72, cap = CAPS[i];
      ctx.fillStyle = '#10182a'; ctx.fillRect(gx, gy, gw, gh);                                                         // the trough in the front, where the water shows
      ctx.fillStyle = 'rgba(80,160,220,.9)'; ctx.fillRect(gx, gy + gh * (1 - st.shown[i] / cap), gw, gh * st.shown[i] / cap);
      ctx.strokeStyle = 'rgba(235,240,250,.75)'; ctx.lineWidth = 1.5;                                                  // the tally notches: one for each unit
      for (let k = 1; k < cap; k++) { const y = gy + gh * (1 - k / cap); ctx.beginPath(); ctx.moveTo(gx - 6, y); ctx.lineTo(gx + 2, y); ctx.stroke(); }
      ctx.strokeStyle = '#a8b4c8'; ctx.lineWidth = 2; ctx.strokeRect(gx, gy, gw, gh);
      if (i === 2) { const y = gy + gh * (1 - TARGET / cap); ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx - 14, y); ctx.lineTo(gx + gw + 10, y); ctx.stroke(); }   // the painted mark at the seventh notch
    });
    return p;
  }

  // The wheel-tap at the front of each basin: turn it and the basin fills to the brim.
  function tap(st, b, i) {
    const x = b.x + b.w / 2 + .3, y = b.y - b.d / 2 - .05;
    let spin = 0;
    return smallThing({ id: `tap-${b.id}`, name: 'Wheel-tap', x, y, z: .35, r: 24, use: { x, y: y - .7 },
      onUse: room => {
        const f = room.game.flags, a = level(f);
        if (a[i] === CAPS[i]) return room.speak('water.tap.full');
        a[i] = CAPS[i]; setLevel(f, a); spin = 1;
        room.speak('water.tap');
      },
      draw: (ctx, s, room) => {
        spin = Math.max(0, spin - .02);
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(spin * 6);
        ctx.strokeStyle = '#a8b4c8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.stroke(); ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.stroke(); }
        ctx.restore();
      } });
  }

  // The Tidecar, a boat-shaped car floating in the great basin. It rides up with the water and is level with the Gallery at exactly seven.
  function tidecar(st) {
    const C = BASINS[2];
    let z = null;
    const p = makeFlat({ id: 'tidecar', name: 'Tidecar', x: C.x, y: C.y, w: 1.4, d: .8, use: { x: C.x, y: C.y - C.d / 2 - .6 },
      onUse: room => {
        const f = room.game.flags;
        if (level(f)[2] !== TARGET) return room.speak(level(f)[2] < TARGET ? 'water.car.low' : 'water.car.high');
        room.speak('water.car.ride');
        room.next = [r => r.ride([{ x: C.x, y: C.y - .2, z: GALLERY_Z }, { x: C.x, y: 5.9, z: GALLERY_Z }], rr => rr.game.travel('watergallery'))];
      } },
    (ctx, q, room) => {
      const want = CAR_Z(level(room.game.flags)[2]);
      z = z == null ? want : z + (want - z) * .05;
      const bob = Math.sin(room.t * 1.6) * .015, c = toScreen(C.x, C.y, z + bob), L = 46;
      q.screenAt = c;
      ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.moveTo(c.x - L, c.y - 8); ctx.quadraticCurveTo(c.x - L + 10, c.y + 12, c.x, c.y + 12);
      ctx.quadraticCurveTo(c.x + L - 10, c.y + 12, c.x + L, c.y - 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8c890'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#c8a070'; ctx.fillRect(c.x - 3, c.y - 38, 4, 30); ctx.fillStyle = '#e8e0cc'; ctx.beginPath(); ctx.moveTo(c.x + 1, c.y - 36); ctx.lineTo(c.x + 22, c.y - 14); ctx.lineTo(c.x + 1, c.y - 14); ctx.fill();   // a little sail
    });
    p.flat = false; p.sortY = C.y - C.d / 2 - .15;       // drawn over the basin it floats in (nearer sorts later)
    p.hit = (sx, sy) => { const c = p.screenAt ?? toScreen(C.x, C.y, CAR_Z(0)); return Math.abs(sx - c.x) < 52 && sy > c.y - 42 && sy < c.y + 16; };
    return p;
  }
};

// ---- 3. the Gallery --------------------------------------------------------------------------------------------------------------------------
const GAL = { w: 8, d: 5, wallH: 2.6, spawn: { x: 4, y: 0.9 } };
const SILT_DOOR = { x: 1.5, w: 1.2, h: 2.0 }, KEEPER_DOOR = { x: 6.5, w: 1.2, h: 2.0 };

export const buildWaterGallery = sprites => makeRoom(common(sprites, GAL, 321, [3.4, 4.6], {
  waterbasins: { x: 4, y: 0.9, dir: 4 }, watersilt: { x: SILT_DOOR.x, y: GAL.d - 1.2, dir: 0 }, waterkeeper: { x: KEEPER_DOOR.x, y: GAL.d - 1.2, dir: 0 },
}, {
  lights: [{ x: 4, y: 2.6, z: 1.1, r: 280, col: '200,230,255' }, { x: 4, y: 0.4, z: 0.2, r: 170 }],
  onArrive: first('seen_watergallery', 'water.gallery.enter'),
}), () => [
  doorstep(sprites, 'tidecar-down', 'The Tidecar, down', 4, 'waterbasins'),
  silt_grating(),
  makeWallSpot({ id: 'silt-door', name: 'Way down to the silt pool', lean: 0, x: SILT_DOOR.x, w: SILT_DOOR.w, h: SILT_DOOR.h, z0: 0, use: { x: SILT_DOOR.x, y: GAL.d - .8 },
    onUse: room => room.game.travel('watersilt'), paint: (ctx, p) => doorway(ctx, p.rect, '#0a1a2c') }, GAL.d, GAL.w, GAL.wallH),
  makeWallSpot({ id: 'keeper-door', name: 'Keeper\'s door', lean: 0, x: KEEPER_DOOR.x, w: KEEPER_DOOR.w, h: KEEPER_DOOR.h, z0: 0, use: { x: KEEPER_DOOR.x, y: GAL.d - .8 },
    onUse: room => room.game.flags.keeper_door_open ? room.game.travel('waterkeeper') : room.speak('water.socket.empty'),
    onItem: (room, h) => {
      const f = room.game.flags;
      if (h.type !== 'inventory' || h.id !== 'keeper_wheel') return false;
      if (f.keeper_door_open) { room.speak('water.socket.done'); return true; }
      f.keeper_door_open = true; room.game.mod.inventory.remove('keeper_wheel');
      room.speak('water.socket.set');
      return true;
    },
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect, open = room.game.flags.keeper_door_open;
      doorway(ctx, p.rect, open ? '#1a2a3c' : '#34405a');
      if (!open) { ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + w / 2, y + h * .5, 14, 0, 7); ctx.stroke();          // the empty wheel-socket
        ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.moveTo(x + w / 2 - 8, y + h * .5); ctx.lineTo(x + w / 2 + 8, y + h * .5); ctx.stroke(); }
    } }, GAL.d, GAL.w, GAL.wallH),
]);

// A grating in the gallery floor, and far below it, in the silt, a glint.
function silt_grating() {
  const R = { x: 3.0, y: 2.8, w: 1.4, d: 1.0 };
  const p = makeFlat({ id: 'silt-grating', name: 'Grating', ...R, use: { x: R.x, y: R.y - R.d / 2 - .5 }, onUse: room => room.speak('water.glint') }, (ctx, q, room) => {
    quad(ctx, R.x - R.w / 2, R.y - R.d / 2, R.x + R.w / 2, R.y + R.d / 2); ctx.fillStyle = '#0a1626'; ctx.fill();
    ctx.strokeStyle = '#6a7898'; ctx.lineWidth = 2;
    for (let i = 0; i <= 6; i++) { const u = i / 6, a = toScreen(R.x - R.w / 2 + R.w * u, R.y - R.d / 2), b = toScreen(R.x - R.w / 2 + R.w * u, R.y + R.d / 2); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    const s = toScreen(R.x + .2, R.y), tw = .5 + .5 * Math.sin(room.t * 3);
    ctx.fillStyle = `rgba(255,248,200,${.4 + .5 * tw})`; ctx.beginPath(); ctx.arc(s.x, s.y, 2 + 2 * tw, 0, 7); ctx.fill();                          // the glint below
  });
  return clickable(p, R);
}

// ---- 4. the Silt Pool ------------------------------------------------------------------------------------------------------------------------
const SILT = { w: 9, d: 6.2, wallH: 2.6, spawn: { x: 4.5, y: 0.9 } };
const SPOOL = { x: 4.5, y: 3.9, w: 9, d: 3.4 };                                   // the whole deep pool; the way to its bottom opens when it is parted
const SILT_PATCH = { x: 4.5, y: 3.9, w: 7.2, d: 2.6 };
const WHEEL_AT = { x: 3.2, y: 3.9 }, GEM_AT = { x: 6.1, y: 3.4 };

export const buildWaterSilt = sprites => {
  const st = { partAt: null, game: null, driedAt: null };
  const parted = () => !!st.game?.flags.silt_parted;
  // the pole, cast into the silt, hooks the wheel (the gem is out of reach: a clouded one stays)
  const pole = (room, h) => {
    if (h.type !== 'combine' || h.id !== 'pole') return false;
    const f = room.game.flags, inv = room.game.mod.inventory;
    if (!f.has_hook && !inv.has('hook')) { room.speak('fishing.nohook'); return true; }
    room.act(room.def.actions.fishcast ? 'fishcast' : 'swing', { x: WHEEL_AT.x, y: WHEEL_AT.y });
    if (f.wheel_taken) { room.speak('water.pole.gem'); return true; }
    f.wheel_taken = true; inv.add('keeper_wheel'); room.speak('water.pole.wheel');
    return true;
  };
  const patch = makeSoftGround({ id: 'silt', name: 'Silt', ...SILT_PATCH, wet: g => !g.flags.silt_cleared, dryWith: h => h.type === 'combine' && h.id === 'drying',
    onDry: room => { room.game.flags.silt_cleared = true; st.driedAt = room.t; room.speak('water.silt.cleared'); }, act: 'swing', swings: 3,
    miss: { ebb: 'water.silt.ebb' }, use: { x: 4.5, y: SPOOL.y - SPOOL.d / 2 - .4 },
    look: { wet: (ctx, p, room) => siltLook(ctx, '#4a3c2c', room), dry: (ctx, p, room) => siltLook(ctx, '#8a7656', room) } });
  const patchHit = patch.hit, patchItem = patch.onItem;
  patch.hit = (sx, sy) => parted() && patchHit(sx, sy);                           // under the water, it is the water that is touched
  patch.onItem = (room, h, p) => pole(room, h) || patchItem(room, h, p);
  return makeRoom(common(sprites, SILT, 331, [1.0, 8.0], { watergallery: { x: 4.5, y: 0.9, dir: 4 } }, {
    lights: [{ x: 4.5, y: 1.6, z: 1.0, r: 260, col: '190,225,255' }, { x: 4.5, y: 4.4, z: .6, r: 240, col: '180,220,255' }],
    onArrive: first('seen_watersilt', 'water.silt.enter'),
  }), () => [
    doorstep(sprites, 'silt-way-up', 'Back to the gallery', 4.5, 'watergallery'),
    siltPool(st, pole),
    patch,
    smallThing({ id: 'keepers-wheel', name: 'Keeper\'s wheel', x: WHEEL_AT.x, y: WHEEL_AT.y, z: .1, r: 24, use: { x: WHEEL_AT.x, y: WHEEL_AT.y - .8 },
      shown: g => !!g.flags.silt_parted && !g.flags.wheel_taken,
      onUse: room => {
        const f = room.game.flags;
        if (!f.silt_cleared) return room.speak('water.wheel.buried');
        f.wheel_taken = true; room.game.mod.inventory.add('keeper_wheel'); room.speak('water.wheel.take');
      },
      onItem: (room, h) => pole(room, h),
      draw: (ctx, s, room) => { glint(ctx, s, room); ctx.save(); ctx.translate(s.x, s.y - 4); ctx.globalAlpha = room.game.flags.silt_cleared ? 1 : .5; wheelIcon(ctx); ctx.restore(); } }),
    smallThing({ id: 'sea-gem', name: 'Sea-gem', x: GEM_AT.x, y: GEM_AT.y, z: .1, r: 24, use: { x: GEM_AT.x, y: GEM_AT.y - .8 },
      shown: g => !!g.flags.silt_parted && !g.flags.gem_taken,
      onUse: room => {
        const f = room.game.flags;
        if (!f.silt_cleared) return room.speak('water.gem.buried');
        f.gem_taken = true; room.game.mod.inventory.add('sea_gem'); room.speak('water.gem.take');
      },
      onItem: (room, h) => { if (h.type === 'combine' && h.id === 'pole') { room.speak('water.pole.gem'); return true; } return false; },
      draw: (ctx, s, room) => { const clear = !!room.game.flags.silt_cleared; glint(ctx, s, room); ctx.save(); ctx.translate(s.x, s.y - 4); ctx.globalAlpha = clear ? 1 : .5; seaGemIcon(ctx); ctx.restore(); } }),
  ]);
};

function glint(ctx, s, room) {
  const tw = .5 + .5 * Math.sin(room.t * 3 + s.x);
  ctx.fillStyle = `rgba(255,248,200,${.3 + .5 * tw})`; ctx.beginPath(); ctx.arc(s.x + 6, s.y - 8, 2 + 2 * tw, 0, 7); ctx.fill();
}
// the silt: ragged beds of it, wet or lightened (the stand-in the engine draws by default is used for the rest)
function siltLook(ctx, col, room) {
  const r = rng(7);
  ctx.fillStyle = col;
  for (let i = 0; i < 26; i++) {
    const a = toScreen(SILT_PATCH.x - SILT_PATCH.w / 2 + r() * SILT_PATCH.w, SILT_PATCH.y - SILT_PATCH.d / 2 + r() * SILT_PATCH.d);
    ctx.beginPath(); ctx.ellipse(a.x, a.y, 34 + r() * 30, 11 + r() * 8, 0, 0, 7); ctx.fill();
  }
}

// The deep pool: still water over the silt. Ebb parts it, and it stays parted; before that it is a wall of water.
function siltPool(st, pole) {
  const R = SPOOL;
  const p = makeFlat({ id: 'silt-pool', name: 'Deep pool', ...R, solid: true, use: { x: 4.5, y: R.y - R.d / 2 - .5 },
    onUse: room => room.speak(room.game.flags.silt_parted ? 'water.silt.parted' : 'water.silt.still'),
    onItem: (room, h) => {
      const f = room.game.flags;
      if (pole(room, h)) return true;
      if (h.type === 'combine' && h.id === 'drying') { room.speak('water.silt.dry.early'); return true; }
      if (h.type !== 'powers' || h.id !== 'ebb') return false;
      f.silt_parted = true; st.partAt = room.t; room.speak('water.silt.part');
      return true;
    } },
  (ctx, q, room) => {
    st.game = room.game;
    const f = room.game.flags, k = f.silt_parted ? (st.partAt == null ? 1 : ease((room.t - st.partAt) / 1.8)) : 0;
    const x0 = R.x - R.w / 2, x1 = R.x + R.w / 2, y0 = R.y - R.d / 2, y1 = R.y + R.d / 2, cut = SILT_PATCH.w / 2 * k;     // the water draws back to the walls, round the silt bed
    quad(ctx, x0, y0, x1, y1); ctx.fillStyle = '#1c2a3e'; ctx.fill();
    if (k < 1) water(ctx, x0, y0, x1, y1, room.t, 1 - k, true);
    if (k > 0) {
      water(ctx, x0, y0, R.x - cut + .01, y1, room.t, .8, true); water(ctx, R.x + cut - .01, y0, x1, y1, room.t, .8, true);
      for (const x of [R.x - cut, R.x + cut]) { const a = toScreen(x, y0, .35), b = toScreen(x, y1, .35); ctx.strokeStyle = 'rgba(190,230,255,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
  });
  clickable(p, R);
  const hit = p.hit;
  p.hit = (sx, sy) => !st.game?.flags.silt_parted && hit(sx, sy);                // once parted the water is drawn back: what is touched is the silt bed
  p.update = (dt, room) => {
    st.game = room.game;
    const want = !room.game.flags.silt_parted;                                    // the way down is shut while it is whole
    if (p.solid !== want) { p.solid = want; room.regrid(); }
  };
  return p;
}

// ---- 5. the Keeper's Room --------------------------------------------------------------------------------------------------------------------
const KEEP = { w: 6.4, d: 4.6, wallH: 2.6, spawn: { x: 3.2, y: 0.9 } };
const KCASE = { x: 4.7, w: .9, h: .95, z0: .95 };

export const buildWaterKeeper = sprites => makeRoom(common(sprites, KEEP, 341, [0.5, 5.9], { watergallery: { x: 3.2, y: 0.9, dir: 4 } }, {
  lights: [{ x: 3.0, y: 2.8, z: 1.0, r: 250, col: '200,230,255' }, { x: KCASE.x, y: 3.6, z: 1.0, r: 160 }, { x: 3.2, y: 0.4, z: 0.2, r: 170 }],
  onArrive: first('seen_waterkeeper', 'water.keeper.enter'),
  onResume(room, result) { if (result?.solved) { room.game.flags.case_open = true; room.speak('water.case.open'); } },
}), () => [
  doorstep(sprites, 'keeper-step', 'Back to the gallery', 3.2, 'watergallery'),
  makeSprite({ id: 'keepers-page', name: 'Keeper\'s page', x: 1.9, y: 2.7, w: 1.2, d: .7, h: .8, use: { x: 3.0, y: 2.4 }, onUse: room => room.speak('water.page') }, sprites.sideTable),
  makeWallSpot({ id: 'water-case', name: 'Case', lean: 0, ...KCASE, use: { x: KCASE.x, y: KEEP.d - .7 },
    onUse: (room, p) => {
      const f = room.game.flags;
      if (f.leaf_water) return room.speak('water.case.empty');
      if (f.case_open || room.game.mod.lock.isSolved('water-case')) {
        f.case_open = true; f.leaf_water = true; room.game.mod.inventory.add('leaf_water'); return room.speak('water.case.take');
      }
      room.game.push(new LockScene({ id: 'water-case', code: CASE_CODE }), p.center);
    },
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect, f = room.game.flags;
      ctx.fillStyle = '#16243a'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
      ctx.fillStyle = 'rgba(160,210,235,.25)'; ctx.fillRect(x, y, w, h);
      if (!f.leaf_water) waterLeafAt(ctx, x + w / 2, y + h / 2, w * .3);
      ctx.strokeStyle = f.case_open ? 'rgba(255,255,255,.7)' : '#8a6a3a'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
      if (!f.case_open) { ctx.fillStyle = '#c8a050'; ctx.fillRect(x + w / 2 - 12, y + h - 12, 24, 14); }                               // the lock
    } }, KEEP.d, KEEP.w, KEEP.wallH),
]);
function waterLeafAt(ctx, x, y, r) { ctx.save(); ctx.translate(x, y); ctx.scale(r / 14, r / 14); waterLeafIcon(ctx); ctx.restore(); }

// ---- 6. Whelk's barrels (the net-loft) ---------------------------------------------------------------------------------------------------------
// Two rain barrels, 5 and 3, the big one full: pour it into the small one and see how much is left. It teaches that a pour goes on until the
// target is full or the source is empty, and that what is poured keeps its place. Nothing depends on it.
const LOFT = { w: 6.4, d: 4.6, wallH: 2.6, spawn: { x: 3.2, y: 0.9 } };
export const buildNetLoft = sprites => {
  const open = (room, p, pour) => room.game.push(new VesselsScene({
    vessels: [{ id: 'big', cap: 5, amount: 5 }, { id: 'small', cap: 3, amount: 0 }], goal: { vessel: 'big', amount: 2 }, counter: false,
    fill: () => false, empty: () => false, pour: () => pour,
    lines: { hint: 'ui.barrels.hint', locked: 'ui.barrels.locked', done: 'ui.barrels.done' },
    onSolve: game => { game.flags.whelk_barrels = true; },
  }), p.center);
  return makeRoom(common(sprites, LOFT, 351, [0.5, 5.9], { w_1_4: { x: 3.2, y: 0.9, dir: 4 } }, {
    lights: [{ x: 3.0, y: 2.6, z: 1.0, r: 250 }, { x: 3.2, y: 0.4, z: 0.2, r: 170 }],
    onArrive: first('seen_netloft', 'water.loft.enter'),
  }), () => [
    doorstep(sprites, 'loft-way-out', 'Way out', 3.2, 'w_1_4'),
    makeSprite({ id: 'rain-barrels', name: 'Rain barrels', x: 3.2, y: 3.2, w: 1.6, d: .9, h: .9, use: { x: 3.2, y: 2.4 },
      onUse: (room, p) => open(room, p, false),
      onItem: (room, h, p) => h.type === 'powers' && h.id === 'ebb' ? (open(room, p, true), true) : false }, sprites.sacks),
  ]);
};

// ---- the rooms, and the way in for now -----------------------------------------------------------------------------------------------------
export const waterRooms = { waterquay: buildQuay, waterbasins: buildWaterBasins, watergallery: buildWaterGallery, watersilt: buildWaterSilt, waterkeeper: buildWaterKeeper, netloft: buildNetLoft };

// Two test doors out on the plains, until the Heartwood has its way in and the lake town its net-loft: one to the Quay (it hands over a stick and
// a sail, Ebb and the drying tool made of them), one to Whelk's barrels (Ebb). placeholder: art to come
export function waterTestDoors(at = { x: 29.8, y: 2.4 }, loft = { x: 32.2, y: 2.4 }) {
  const door = (id, name, where, to, col, kit, enter, again) => {
    const d = makeFlat({ id, name, ...where, w: 1.2, d: .8, use: { x: where.x, y: where.y - 1 }, onUse: room => {
      const f = room.game.flags, firstTime = !f[`${id}_taken`];
      f[`${id}_taken`] = true; kit(room.game);
      room.speak(firstTime ? enter : again);
      room.next = [r => r.game.travel(to)];
    } }, (ctx, p) => { const a = toScreen(p.x, p.y); ctx.fillStyle = '#1e3450'; ctx.fillRect(a.x - 22, a.y - 40, 44, 40); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.strokeRect(a.x - 22, a.y - 40, 44, 40);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(a.x, a.y - 22, 8, 0, 7); ctx.fill(); });
    d.flat = false; d.sortY = where.y;
    d.hit = (sx, sy) => { const a = toScreen(where.x, where.y); return Math.abs(sx - a.x) < 26 && sy > a.y - 44 && sy < a.y + 4; };
    return d;
  };
  return [
    door('water-test-door', 'Water Hall (test)', at, 'waterquay', '#5fb4d8', giveWaterKit, 'watertest.enter', 'watertest.again'),
    door('loft-test-door', 'Net-loft (test)', loft, 'netloft', '#d8c48a', g => g.mod.powers.learn('ebb'), 'loftest.enter', 'loftest.again'),
  ];
}
