// The Heartwood's Gem Hall, wing 1 (docs/heartwood-gem.md): the Glass Gate, the Wheel Room with the Day Wheel, and the Study with the leaf.
// Flags (all in game.flags): gem_gate_open, gem_gate_how ('scrub' or 'dry'), gem_seat (the six seats, saved), sea_gem_placed, gem_wheel_solved,
// leaf_gem, mosaic_lit (a hint for the Wind Hall, nothing reads it yet), gem_seek_used (the Study's lore is the short one), gem_verse_read.
// `gem_taken` is the Water Hall's: the sea-gem is carried once it is set (the Water Hall is not built, so plains.js has a test door that sets it).
// TODO(glim): Glim is not built. Its "say the verse again" topic should repeat the line `gem.verse`; `gem_verse_read` says the rim has been read.
// placeholder: art to come (the crystal gate, the gems, the dais, the Study and the case are all drawn in code from existing sprites and colours)
import { makeFlat, makeSprite, makeWallSpot } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { SwapScene } from '../../../engine/puzzles/swap.js';
import { doorstep } from './school.js';
import { smallThing } from './people.js';
import { STONE, floor } from './towerlook.js';

// ---- the gems and the arrangement ------------------------------------------------------------------------------------------------------
// The academy's five from the first story, and the sea-gem from the Water Hall (the aquamarine is a placeholder; its look is still open).
export const GEMS = {
  ruby: { col: '#e0405a', sides: 4 }, jade: { col: '#3fbf7f', sides: 6 }, diamond: { col: '#e8f4ff', sides: 8 },
  sapphire: { col: '#3f7fd6', sides: 0 }, amethyst: { col: '#a566e0', sides: 5 }, 'sea-gem': { col: '#3fd0c8', sides: 3 },
};
// Seats 1..6 are Dawn, Morning, Noon, Afternoon, Dusk, Night (clockwise from the top). Kept in step with the doc by tools/check-gemhall.mjs.
export const START = ['sapphire', 'diamond', 'amethyst', 'ruby', 'jade', null];
export const GOAL = ['ruby', 'jade', 'diamond', 'sapphire', 'amethyst', 'sea-gem'];       // never shown in the game
const seats = g => g.flags.gem_seat ??= START.slice();                                      // saved with the flags, so a half-done wheel stays so

// One gem, upright, centred on (x, y): a cut with its own number of sides (so they can be told apart without colour), lit from the top left.
export function drawGem(ctx, id, x, y, size) {
  const { col, sides } = GEMS[id], r = size * .42;
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath();
  if (!sides) ctx.ellipse(0, 0, r * .72, r, 0, 0, 7);
  else for (let i = 0; i < sides; i++) { const a = -Math.PI / 2 + (i + (sides === 4 ? .5 : 0)) * 2 * Math.PI / sides; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath();
  const g = ctx.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.1);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.35, col); g.addColorStop(1, 'rgba(10,10,30,.8)');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1.5, size * .03); ctx.stroke();
  ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
  for (const a of [.3, 1.2, 2.2, 3.1, 4.3, 5.4]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); }
  ctx.restore();
}

// Opens the Day Wheel as a close-up, from the seat or the dais that was touched. `at` is a point on the screen.
function wheelScene() {
  return new SwapScene({
    seats: 6, tokens: Object.keys(GEMS), goal: GOAL, start: [], layout: 'ring',
    token: (ctx, id, x, y, size) => drawGem(ctx, id, x, y, size * .9),
    seat: (ctx, i, x, y, size) => {
      ctx.strokeStyle = 'rgba(216,190,255,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, size * .5, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(216,190,255,.2)'; ctx.beginPath(); ctx.arc(x, y, size * .58, 0, 7); ctx.stroke();
    },
    seatNames: [1, 2, 3, 4, 5, 6].map(n => `ui.gem.hour.${n}`),
    // no hint or done line: the engine draws them where the bottom seat's hour name is; the way to play is said on entering the Wheel Room
    result: { gem_solved: true },
    // saved after every swap, so closing the close-up, or the game, keeps the arrangement
    onChange: (game, arr) => { game.flags.gem_seat = arr; },
    onSolve: game => { game.flags.gem_wheel_solved = true; game.flags.mosaic_lit = true; },
  });
}
function openWheel(room, at) {
  const g = room.game, f = g.flags, a = seats(g);
  if (f.gem_wheel_solved) return room.speak('gem.wheel.turned');
  if (f.gem_taken && !f.sea_gem_placed && a.includes(null)) {            // the sea-gem is carried here; it takes the empty seat, wherever that now is
    a[a.indexOf(null)] = 'sea-gem'; f.sea_gem_placed = true; return room.speak('gem.sea.place');
  }
  const scene = wheelScene();
  scene.arr = a.slice();
  g.push(scene, at);
}

// ---- looks ----------------------------------------------------------------------------------------------------------------------------
const arch = (ctx, x, y, w, h) => { const r = w / 2; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); };
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);

// ---- 1. the Glass Gate -------------------------------------------------------------------------------------------------------------------
const GATE_ROOM = { w: 8, d: 5, wallH: 2.6, spawn: { x: 4, y: 0.9 } };
const GATE = { x: 4, w: 2.3, h: 2.25 }, SIDE = { x: 1.15, w: .85, h: 1.65 };

export const buildGemGate = sprites => {
  const st = { cleanedAt: null, driedAt: null };            // when it happened in this visit; absent (an old visit) means it is long done
  const clear = (room, at) => !room.game.flags.gem_gate_open || room.game.flags.gem_gate_how !== 'scrub' ? 0 : at == null ? 1 : ease((room.t - at) / 1.3);
  return makeRoom({
    ...GATE_ROOM,
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
    entries: { w_1_4: { x: 4, y: 0.9, dir: 4 }, gemwheel: { x: GATE.x, y: GATE_ROOM.d - 1.2, dir: 0 } },
    wallLook: STONE(111),
    floorLook: floor(GATE_ROOM, 112, 205, 16, 16, .55),
    decor: [1.9, 6.1].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 })),
    glows: [1.9, 6.1].map(x => ({ x: x - .15, y: GATE_ROOM.d - .1, z: 1.9, r: 80 })),
    lights: [{ x: 4, y: 3.6, z: 1.0, r: 260 }, { x: 4, y: 0.4, z: 0.2, r: 170 }],
    onArrive(room) {
      const f = room.game.flags;
      if (f.seen_gemgate) return;
      f.seen_gemgate = true;
      room.speak('gem.gate.enter');
    },
  }, () => [
    doorstep(sprites, 'gem-way-out', 'Way out', 4, 'w_1_4'),
    glassGate(st, clear),
    sideDoor(st),
  ]);
};

// The tall crystal door: clouded through (a ring of coloured light moves behind it), clear and open once scrubbed.
function glassGate(st, clear) {
  const speck = rng(115), cloud = Array.from({ length: 140 }, () => ({ x: speck(), y: speck(), r: 8 + speck() * 26, a: .08 + speck() * .18 }));
  return makeWallSpot({ id: 'glass-gate', name: 'Glass gate', lean: 0, x: GATE.x, w: GATE.w, h: GATE.h, z0: 0, use: { x: GATE.x, y: GATE_ROOM.d - .7 },
    onUse: room => {
      const f = room.game.flags;
      if (f.gem_gate_open && f.gem_gate_how === 'scrub') return room.game.travel('gemwheel');
      room.speak('gem.gate.clouded');
    },
    onItem: (room, h) => {
      if (h.type !== 'combine') return false;
      const f = room.game.flags;
      if (h.id === 'scrubber') {
        if (f.gem_gate_open && f.gem_gate_how === 'scrub') { room.speak('gem.gate.open'); return true; }
        if (f.gem_gate_open) { f.gem_gate_how = 'scrub'; st.cleanedAt = room.t; room.speak('gem.gate.scrubbed'); return true; }    // already in by the side door: the gate is cleaned too
        f.gem_gate_open = true; f.gem_gate_how = 'scrub'; st.cleanedAt = room.t;
        room.speak('gem.gate.scrubbed');
        return true;
      }
      if (h.id === 'drying') { room.speak('gem.gate.dry'); return true; }
      return false;
    },
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect, k = clear(room, st.cleanedAt), cx = x + w / 2, cy = y + h * .56;
      ctx.save(); arch(ctx, x, y, w, h); ctx.clip();
      ctx.fillStyle = '#0a0818'; ctx.fillRect(x, y, w, h);
      for (let i = 0; i < 6; i++) {                                              // the ring of coloured light behind, six gems' worth
        const a = i * Math.PI / 3 + room.t * .25, px = cx + Math.cos(a) * w * .26, py = cy + Math.sin(a) * h * .22, col = Object.values(GEMS)[[0, 1, 2, 3, 4, 5][i]].col;
        const g = ctx.createRadialGradient(px, py, 2, px, py, w * .3); g.addColorStop(0, col + 'dd'); g.addColorStop(1, col + '00');
        ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      }
      if (k < 1) {                                                               // the cloud of salt and age, thinning as it is scrubbed
        ctx.fillStyle = `rgba(122,128,132,${.9 * (1 - k)})`; ctx.fillRect(x, y, w, h);
        for (const c of cloud) { ctx.fillStyle = `rgba(210,215,215,${c.a * (1 - k)})`; ctx.beginPath(); ctx.ellipse(x + c.x * w, y + c.y * h, c.r, c.r * .6, 0, 0, 7); ctx.fill(); }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(x + w * .18, y, w * .12, h);       // the shine of clear crystal
      }
      ctx.restore();
      ctx.strokeStyle = '#4a4a62'; ctx.lineWidth = 7; arch(ctx, x, y, w, h); ctx.stroke();
      ctx.strokeStyle = 'rgba(200,225,235,.5)'; ctx.lineWidth = 2; arch(ctx, x + 6, y + 6, w - 12, h - 6); ctx.stroke();
      if (k >= 1) { ctx.strokeStyle = 'rgba(255,230,160,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, y + 6); ctx.lineTo(cx, y + h); ctx.stroke(); }    // the catch let go: the gate stands ajar
    },
  }, GATE_ROOM.d, GATE_ROOM.w, GATE_ROOM.wallH);
}

// The small side door by the hinge, sealed with salt crust, that the drying tool flakes away (an alternative to scrubbing the gate).
function sideDoor(st) {
  const speck = rng(116), crust = Array.from({ length: 36 }, () => ({ x: speck(), y: speck(), r: 5 + speck() * 13 }));
  return makeWallSpot({ id: 'gem-side-door', name: 'Side door', lean: 0, x: SIDE.x, w: SIDE.w, h: SIDE.h, z0: 0, use: { x: SIDE.x, y: GATE_ROOM.d - .7 },
    onUse: room => {
      const f = room.game.flags;
      if (f.gem_gate_open && f.gem_gate_how === 'dry') return room.game.travel('gemwheel');
      room.speak('gem.side.crust');
    },
    onItem: (room, h) => {
      if (h.type !== 'combine') return false;
      const f = room.game.flags;
      if (h.id === 'scrubber') { room.speak('gem.side.scrub'); return true; }
      if (h.id !== 'drying') return false;
      if (f.gem_gate_open && f.gem_gate_how === 'dry') { room.speak('gem.side.open'); return true; }
      f.gem_gate_open = true; f.gem_gate_how = 'dry'; st.driedAt = room.t;
      room.speak('gem.side.dried');
      return true;
    },
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect, f = room.game.flags, dry = f.gem_gate_how === 'dry', k = !dry ? 0 : st.driedAt == null ? 1 : ease((room.t - st.driedAt) / 1.5);
      ctx.save(); arch(ctx, x, y, w, h); ctx.clip();
      ctx.fillStyle = k >= 1 ? '#0a0818' : '#4a3626'; ctx.fillRect(x, y, w, h);                         // old boards, or the dark beyond
      if (k < 1) {
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + w * i / 4, y); ctx.lineTo(x + w * i / 4, y + h); ctx.stroke(); }
        for (const c of crust) { ctx.fillStyle = `rgba(232,232,222,${.85 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(x + c.x * w, y + c.y * h, c.r, c.r * .7, 0, 0, 7); ctx.fill(); }
      }
      ctx.restore();
      ctx.strokeStyle = '#4a4a62'; ctx.lineWidth = 5; arch(ctx, x, y, w, h); ctx.stroke();
    },
  }, GATE_ROOM.d, GATE_ROOM.w, GATE_ROOM.wallH);
}

// ---- 2. the Wheel Room -------------------------------------------------------------------------------------------------------------------
const WHEEL_ROOM = { w: 9, d: 6.2, wallH: 2.6, spawn: { x: 4.5, y: 0.9 } };
const DAIS = { x: 4.5, y: 3.3, r: 2.25, seatR: 1.45 };
const DOOR = { x: 4.5, w: 1.3, h: 2.1 };
const seatAt = (i, turn = 0) => { const a = i * Math.PI / 3 + turn; return { x: DAIS.x + Math.sin(a) * DAIS.seatR, y: DAIS.y + Math.cos(a) * DAIS.seatR }; };    // seat 1 at the back, clockwise as seen

export const buildGemWheel = sprites => {
  const st = { spinAt: null, glow: null };       // when the wheel turned (this visit), and which seat Seek has lit
  return makeRoom({
    ...WHEEL_ROOM,
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
    entries: { gemgate: { x: 4.5, y: 0.9, dir: 4 }, gemstudy: { x: DOOR.x, y: WHEEL_ROOM.d - 1.2, dir: 0 } },
    wallLook: STONE(121),
    floorLook: floor(WHEEL_ROOM, 122, 210, 14, 15, .55),
    decor: [1.2, 7.8].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 })),
    glows: [1.2, 7.8].map(x => ({ x: x - .15, y: WHEEL_ROOM.d - .1, z: 1.9, r: 80 })),
    lights: [{ x: DAIS.x, y: DAIS.y, z: 1.4, r: 330, col: '255,244,220' }, { x: 4.5, y: 0.4, z: 0.2, r: 170 }],
    onResume(room, result) {
      if (!result?.gem_solved) return;
      st.spinAt = room.t;                         // the wheel turns once
      room.speak('gem.wheel.solved');
    },
    onArrive(room) {
      const f = room.game.flags;
      if (f.seen_gemwheel) return;
      f.seen_gemwheel = true;
      room.speak('gem.wheel.enter');
    },
  }, () => [
    doorstep(sprites, 'gem-gate-step', 'Back to the gate', 4.5, 'gemgate'),
    ...dais(st),
    ...[0, 1, 2, 3, 4, 5].map(i => seat(st, i)),
    studyDoor(),
  ]);
};

// What the room can ask of the ground ellipse of the dais, in screen terms.
const screenRing = (r, z = 0) => {
  const c = toScreen(DAIS.x, DAIS.y, z), e = toScreen(DAIS.x + r, DAIS.y, z), n = toScreen(DAIS.x, DAIS.y + r, z);
  return { x: c.x, y: c.y, rx: e.x - c.x, ry: c.y - n.y };
};
const inRing = (sx, sy, r) => { const s = screenRing(r); return ((sx - s.x) / s.rx) ** 2 + ((sy - s.y) / s.ry) ** 2 <= 1; };

// The low dais: the disc and the rim with the verse cut round it. Touch the rim to read the verse; touch the middle to turn to the gems.
function dais(st) {
  const body = makeFlat({ id: 'dais', name: 'Day Wheel', x: DAIS.x, y: DAIS.y, w: DAIS.r * 2, d: DAIS.r * 2, use: { x: DAIS.x, y: DAIS.y - DAIS.r - .5 },
    onUse: room => openWheel(room, toScreen(DAIS.x, DAIS.y, .3)) },
  (ctx, p, room) => {
    const f = room.game.flags, top = screenRing(DAIS.r, .22), base = screenRing(DAIS.r, 0), lit = f.gem_wheel_solved;
    ctx.fillStyle = '#2a2a40'; ctx.beginPath(); ctx.ellipse(base.x, base.y, base.rx, base.ry, 0, 0, 7); ctx.fill();            // the step down
    ctx.fillStyle = '#34344e'; ctx.fillRect(base.x - base.rx, top.y, base.rx * 2, base.y - top.y);
    ctx.beginPath(); ctx.ellipse(base.x, base.y, base.rx, base.ry, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#40405c'; ctx.beginPath(); ctx.ellipse(top.x, top.y, top.rx, top.ry, 0, 0, 7); ctx.fill();               // the top
    const rim = screenRing(DAIS.r * .88, .22);
    ctx.fillStyle = '#2c2c46'; ctx.beginPath(); ctx.ellipse(rim.x, rim.y, rim.rx, rim.ry, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(225,205,160,.55)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);                                         // the verse, cut round the rim, as dashes of script
    const mid = screenRing(DAIS.r * .94, .22); ctx.beginPath(); ctx.ellipse(mid.x, mid.y, mid.rx, mid.ry, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {                                                                                                   // the six hour signs, between the seats
      const a = (i + .5) * Math.PI / 3, s = toScreen(DAIS.x + Math.sin(a) * DAIS.r * .72, DAIS.y + Math.cos(a) * DAIS.r * .72, .22);
      ctx.fillStyle = 'rgba(225,205,160,.5)'; ctx.beginPath(); ctx.arc(s.x, s.y, 3 + (i % 3), 0, 7); ctx.fill();
    }
    if (lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,248,230,${.18 + .06 * Math.sin(room.t * 2)})`; ctx.beginPath(); ctx.ellipse(top.x, top.y, top.rx * .8, top.ry * .8, 0, 0, 7); ctx.fill(); ctx.restore(); }
  });
  body.sortY = 99; body.interactive = true;
  body.hit = (sx, sy) => inRing(sx, sy, DAIS.r * .86);
  body.center = toScreen(DAIS.x, DAIS.y, .3);
  const rim = makeFlat({ id: 'dais-rim', name: 'Verse on the rim', x: DAIS.x, y: DAIS.y, w: DAIS.r * 2, d: DAIS.r * 2, use: { x: DAIS.x, y: DAIS.y - DAIS.r - .5 },
    onUse: room => { room.game.flags.gem_verse_read = true; room.speakAll('gem.rim', 'gem.verse'); } }, () => {});
  rim.sortY = 99; rim.interactive = true;
  rim.hit = (sx, sy) => inRing(sx, sy, DAIS.r) && !inRing(sx, sy, DAIS.r * .86);
  return [body, rim];
}

// One seat of the wheel, its gem sitting in it. Seek, cast on a seat, lights it in the colour of the gem that belongs there, for a breath
// (and only once at least one gem is already right). The seats turn once when the wheel is solved.
function seat(st, i) {
  const at = seatAt(i), TURN = 2.6, GLOW = 2.4;
  return smallThing({
    id: `gem-seat-${i + 1}`, name: ['Dawn seat', 'Morning seat', 'Noon seat', 'Afternoon seat', 'Dusk seat', 'Night seat'][i], x: at.x, y: at.y, z: .3, r: 34, sortY: at.y - .01,
    use: { x: at.x, y: Math.max(.8, at.y - 1.1) },
    onUse: room => {
      const f = room.game.flags;
      if (!f.gem_wheel_solved && !seats(room.game)[i] && !f.gem_taken) return room.speak('gem.sea.empty');
      openWheel(room, toScreen(at.x, at.y, .3));
    },
    onItem: (room, h) => {
      if (h.type !== 'powers' || h.id !== 'seek') return false;
      const f = room.game.flags, a = seats(room.game);
      if (f.gem_wheel_solved) { room.speak('gem.seek.solved'); return true; }
      if (!GOAL.some((g, k) => g !== 'sea-gem' && a[k] === g)) { room.speak('gem.seek.none'); return true; }          // not before one of the five is already in its right seat (the sea-gem's own seat does not count: it starts there)
      f.gem_seek_used = true; st.glow = { i, t: room.t };
      room.speak('gem.seek.show');
      return true;
    },
    draw: (ctx, _a, room) => {
      const f = room.game.flags, turn = f.gem_wheel_solved && st.spinAt != null ? ease((room.t - st.spinAt) / TURN) * 2 * Math.PI : 0;
      const w = turn ? seatAt(i, turn) : at, s = toScreen(w.x, w.y, .3), gem = seats(room.game)[i], r = screenRing(.38).rx;
      ctx.fillStyle = '#1a1a2c'; ctx.beginPath(); ctx.ellipse(s.x, s.y, r, r * .62, 0, 0, 7); ctx.fill();                       // the socket
      ctx.strokeStyle = 'rgba(225,205,160,.7)'; ctx.lineWidth = 2.5; ctx.stroke();
      const lit = st.glow?.i === i ? 1 - (room.t - st.glow.t) / GLOW : 0;
      if (lit > 0) {                                                                                                          // Seek: the colour that belongs here
        const col = GEMS[GOAL[i]].col;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(s.x, s.y - 8, 4, s.x, s.y - 8, r * 2.6); g.addColorStop(0, col + 'ff'); g.addColorStop(1, col + '00');
        ctx.globalAlpha = Math.min(1, lit * 1.6); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y - 8, r * 2.6, 0, 7); ctx.fill(); ctx.restore();
      }
      if (gem) drawGem(ctx, gem, s.x, s.y - r * .85, r * 2.1);
    },
  });
}

// The way to the Study: bare stone until the wheel is right, then a doorway, and the white beam through it.
function studyDoor() {
  return makeWallSpot({ id: 'gem-study-door', name: 'Stone door', lean: 0, x: DOOR.x, w: DOOR.w, h: DOOR.h, z0: 0, use: { x: DOOR.x, y: WHEEL_ROOM.d - .8 },
    onUse: room => room.game.flags.gem_wheel_solved ? room.game.travel('gemstudy') : room.speak('gem.study.shut'),
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect, open = room.game.flags.gem_wheel_solved;
      ctx.save(); arch(ctx, x, y, w, h); ctx.clip();
      if (open) {
        const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#fff8e8'); g.addColorStop(1, '#8a7a5a'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      } else {
        ctx.fillStyle = '#34344c'; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = '#4a4a62'; ctx.lineWidth = 6; arch(ctx, x, y, w, h); ctx.stroke();
      if (open) {                                                                                                             // the beam, from the wheel to the door
        const a = toScreen(DAIS.x, DAIS.y, .6), b = { x: x + w / 2, y: y + h * .7 };
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,248,225,${.22 + .05 * Math.sin(room.t * 2)})`;
        ctx.beginPath(); ctx.moveTo(a.x - 14, a.y); ctx.lineTo(b.x - 24, b.y); ctx.lineTo(b.x + 24, b.y); ctx.lineTo(a.x + 14, a.y); ctx.fill(); ctx.restore();
      }
    },
  }, WHEEL_ROOM.d, WHEEL_ROOM.w, WHEEL_ROOM.wallH);
}

// ---- 3. the Study ------------------------------------------------------------------------------------------------------------------------
const STUDY_ROOM = { w: 6.4, d: 4.6, wallH: 2.6, spawn: { x: 3.2, y: 0.9 } };
const CASE = { x: 4.7, w: .9, h: .95, z0: .95 }, TABLE = { x: 1.9, y: 2.7 };

export const buildGemStudy = sprites => makeRoom({
  ...STUDY_ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
  entries: { gemwheel: { x: 3.2, y: 0.9, dir: 4 } },
  wallLook: STONE(131),
  floorLook: floor(STUDY_ROOM, 132, 28, 22, 17, .55),
  decor: [{ sprite: sprites.sconce, x: 0.4, z0: 1.4 }, { sprite: sprites.sconce, x: 6.0, z0: 1.4 }],
  glows: [0.4, 6.0].map(x => ({ x: x - .15, y: STUDY_ROOM.d - .1, z: 1.9, r: 80 })),
  lights: [{ x: 3.0, y: 2.8, z: 1.0, r: 250 }, { x: CASE.x, y: 3.6, z: 1.0, r: 160, col: '255,244,220' }, { x: 3.2, y: 0.4, z: 0.2, r: 170 }],
  onArrive(room) {
    const f = room.game.flags;
    if (f.seen_gemstudy) return;
    f.seen_gemstudy = true;
    room.speak('gem.study.enter');
  },
}, () => [
  doorstep(sprites, 'gem-study-step', 'Back to the wheel', 3.2, 'gemwheel'),
  makeSprite({ id: 'keepers-table', name: 'Keepers\' table', ...TABLE, w: 1.2, d: .7, h: .8, use: { x: TABLE.x + 1.1, y: TABLE.y - .3 },
    // the keepers' own words in full for a visitor who reasoned it out; a shorter hand for one who used Seek
    onUse: room => room.speak(room.game.flags.gem_seek_used ? 'gem.lore.short' : 'gem.lore.full') }, sprites.sideTable),
  leafCase(),
]);

// The glass case in the far wall, open in the beam from the wheel, with the Gem leaf in it until it is taken.
function leafCase() {
  return makeWallSpot({ id: 'leaf-case', name: 'Glass case', lean: 0, ...CASE, use: { x: CASE.x, y: STUDY_ROOM.d - .7 },
    onUse: room => {
      const f = room.game.flags;
      if (!f.gem_wheel_solved) return room.speak('gem.case.shut');           // only reachable by the test entry without the wheel
      if (f.leaf_gem) return room.speak('gem.case.empty');
      f.leaf_gem = true;
      room.game.mod.inventory.add('leaf_gem');
      room.speak('gem.case.take');
    },
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect, f = room.game.flags, open = f.gem_wheel_solved;
      if (open) {                                                              // the beam, in through a slit high on the left, falling on the case
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,248,225,${.2 + .04 * Math.sin(room.t * 2)})`;
        ctx.beginPath(); ctx.moveTo(x - 330, y - 60); ctx.lineTo(x - 300, y - 30); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = '#2a1c14'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
      ctx.fillStyle = 'rgba(180,215,230,.28)'; ctx.fillRect(x, y, w, h);
      if (!f.leaf_gem) {                                                       // the leaf, tinted a gem's red-gold
        ctx.fillStyle = open ? '#e8a04a' : '#7a6a4a'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w * .3, h * .17, -.7, 0, 7); ctx.fill();
        ctx.strokeStyle = '#7a3a22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w * .25, y + h * .75); ctx.lineTo(x + w * .75, y + h * .25); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(235,245,250,.7)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      if (open) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(x - 2, y - 2); ctx.lineTo(x + w * .3, y - h * .22); ctx.stroke(); }     // the lid, up
    },
  }, STUDY_ROOM.d, STUDY_ROOM.w, STUDY_ROOM.wallH);
}
