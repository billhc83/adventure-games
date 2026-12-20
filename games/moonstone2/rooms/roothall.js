// The Heartwood's Root Hall, wing 5 (docs/heartwood-root.md): the Moss Gate, the Hall of Three Doors, the Hall of Three Voices, the dead
// root wall with its planter, and the Root Chamber with the leaf. Rooms: rootgate, rootone, roottwo, rootwall, rootchamber.
// Flags (all in game.flags): root_moss_cleared (the scrubber took the moss off), root_rhyme_known (Bikbu's rhyme, set by the Dark Wood when
// it is built), root_gate_open, root_r1_done, root_r2_done, root_planter_filled, root_wall_open, leaf_root; seen_root* are first-visit lines.
// The word-lock's solved state is the lock module's (`game.mod.lock`, id 'root-gate').
// What the game build supplies: the carried item `sack_earth` (a sack holding good earth, from the root-well or the bed behind Clover's shop;
// the earth is not used up), the Root spell, and the scrubber (stick + sail). Wrong doors only send the player back into the hall.
// TODO(bikbu): the Dark Wood sets `root_rhyme_known` when Bikbu sings the rhyme. TODO(earth): the two earth sources make `sack_earth`.
// placeholder: art to come (the roots, the moss, the doors, the planter, the chamber and the glyphs are all drawn in code from existing sprites and colours)
import { makeFlat, makeWallSpot } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { LockScene } from '../../../engine/mechanics/lock/index.js';
import { doorstep } from './school.js';
import { smallThing } from './people.js';
import { floor } from './towerlook.js';

// ---- what the hall adds to the game's items and spells --------------------------------------------------------------------------------------
const leaf = (c, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 16, 8, -.7, 0, 7); c.fill(); c.strokeStyle = '#2a4a1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-11, 11); c.lineTo(11, -11); c.stroke(); };
export const ROOT_ITEMS = {
  sack_earth: { name: 'Sack of earth', gesture: 'give', icon: c => { c.fillStyle = '#b89a62'; c.beginPath(); c.moveTo(-12, 14); c.quadraticCurveTo(-18, -2, -6, -10); c.lineTo(-8, -16); c.lineTo(8, -16); c.lineTo(6, -10); c.quadraticCurveTo(18, -2, 12, 14); c.closePath(); c.fill();
    c.strokeStyle = '#6a5430'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#3a2a18'; c.beginPath(); c.ellipse(0, -14, 8, 3, 0, 0, 7); c.fill(); } },
  leaf_root: { name: 'Root leaf', icon: c => leaf(c, '#5fae4a') },
};
export const ROOT_POWERS = {
  root: { name: 'Root', color: '#6fbf4a', icon: (c, e, learned) => { c.strokeStyle = learned ? '#8fdc6a' : 'rgba(255,255,255,.12)'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -14); c.lineTo(0, 2); c.moveTo(0, 2); c.lineTo(-10, 13); c.moveTo(0, 2); c.lineTo(10, 13); c.moveTo(0, 6); c.lineTo(0, 15); c.stroke(); } },
};

// ---- looks ----------------------------------------------------------------------------------------------------------------------------
const arch = (ctx, x, y, w, h) => { const r = w / 2; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); };
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const ROOTS = seed => ({
  face(g, w, h) {
    const r = rng(seed);
    g.fillStyle = '#2a1e14'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {                                              // roots running down the wall
      g.strokeStyle = `hsl(${24 + r() * 10},${28 + r() * 14}%,${14 + r() * 12}%)`; g.lineWidth = 6 + r() * 16; g.lineCap = 'round';
      const x = r() * w; g.beginPath(); g.moveTo(x, -10); g.bezierCurveTo(x + (r() - .5) * 120, h * .3, x + (r() - .5) * 120, h * .6, x + (r() - .5) * 90, h + 10); g.stroke();
    }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${50 + r() * 30},${100 + r() * 50},${40 + r() * 20},${.15 + r() * .25})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 30, 6 + r() * 14, 0, 0, 7); g.fill(); }
    const round = g.createLinearGradient(0, 0, w, 0);
    round.addColorStop(0, 'rgba(5,10,5,.6)'); round.addColorStop(.3, 'rgba(5,10,5,0)'); round.addColorStop(.7, 'rgba(5,10,5,0)'); round.addColorStop(1, 'rgba(5,10,5,.6)');
    g.fillStyle = round; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e140c'; g.fillRect(0, 0, w, 12);
  },
  sideFace(g, quad) { quad(0, 1, 0, 1, '#2a2014'); quad(0, 1, 0, .12, '#18120a'); quad(0, 1, .93, 1, '#1e140c'); },
  cap: '#3a2a18',
});
const SMALL = { wallH: 2.6 };
const lit = col => ({ col });                        // the greenish light of the roots
const roomLook = (ROOM, wall, fl) => ({ wallLook: ROOTS(wall), floorLook: floor(ROOM, fl, 88, 14, 14, .55) });
const lights = (x, y, w) => [{ x, y, z: 1.0, r: 270, ...lit('215,255,190') }, { x: w / 2, y: 0.4, z: 0.2, r: 170, ...lit('215,255,190') }];

// ---- the glyphs for the word-lock: five signs, of which the keepers' word is seed, root, leaf --------------------------------------------------
export const FACES = ['seed', 'root', 'leaf', 'sun', 'rain'];
export const WORD = ['seed', 'root', 'leaf'];
export function drawFace(ctx, id, cx, cy, size) {
  const s = size / 90;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.strokeStyle = '#2a1a08'; ctx.fillStyle = '#2a1a08'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (id === 'seed') { ctx.beginPath(); ctx.ellipse(0, 4, 17, 26, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(10, -30, 4, 26); ctx.stroke(); }
  else if (id === 'root') { ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(0, 4); ctx.moveTo(0, 4); ctx.lineTo(-20, 28); ctx.moveTo(0, 4); ctx.lineTo(20, 28); ctx.moveTo(0, 14); ctx.lineTo(2, 30); ctx.stroke(); }
  else if (id === 'leaf') { ctx.beginPath(); ctx.moveTo(-20, 24); ctx.quadraticCurveTo(-26, -22, 22, -26); ctx.quadraticCurveTo(26, 20, -20, 24); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-20, 24); ctx.lineTo(10, -12); ctx.stroke(); }
  else if (id === 'sun') { ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 19, Math.sin(a) * 19); ctx.lineTo(Math.cos(a) * 29, Math.sin(a) * 29); ctx.stroke(); } }
  else { for (const [x, y] of [[-14, -6], [4, -18], [12, 4], [-4, 14]]) { ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.quadraticCurveTo(x + 7, y + 2, x, y + 7); ctx.quadraticCurveTo(x - 7, y + 2, x, y - 8); ctx.stroke(); } }
  ctx.restore();
}
// the three signs of the word, painted onto a rect (the carving, once the moss is off)
const paintWord = (ctx, x, y, w, h, alpha) => {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.fillStyle = '#e8d9b0'; ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = alpha * .9;
  WORD.forEach((id, i) => drawFace(ctx, id, x + w / 2, y + h * (.2 + i * .3), Math.min(w * .9, h * .26)));
  ctx.restore();
};

// ---- 1. the Moss Gate ------------------------------------------------------------------------------------------------------------------
const GATE_ROOM = { w: 8, d: 5, ...SMALL, spawn: { x: 4, y: 0.9 } };
const GATE = { x: 4, w: 2.3, h: 2.25 }, CARVE = { x: 1.5, w: .8, h: 1.5, z0: .35 };

export const buildRootGate = sprites => {
  const st = { cleanedAt: null };
  const clear = (room) => !room.game.flags.root_moss_cleared ? 0 : st.cleanedAt == null ? 1 : ease((room.t - st.cleanedAt) / 1.3);
  const scrub = (room, h) => {
    if (h.type !== 'combine' || h.id !== 'scrubber') return false;
    const f = room.game.flags;
    if (f.root_moss_cleared) { room.speak('root.gate.cleared'); return true; }
    f.root_moss_cleared = true; st.cleanedAt = room.t; room.speak('root.gate.scrubbed');
    return true;
  };
  return makeRoom({
    ...GATE_ROOM,
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
    entries: { w_1_4: { x: 4, y: 0.9, dir: 4 }, rootone: { x: GATE.x, y: GATE_ROOM.d - 1.2, dir: 0 } },
    ...roomLook(GATE_ROOM, 211, 212),
    lights: lights(4, 3.6, GATE_ROOM.w),
    onArrive(room) { const f = room.game.flags; if (f.seen_rootgate) return; f.seen_rootgate = true; room.speak('root.gate.enter'); },
    onResume(room, result) {
      if (!result?.solved) return;
      room.game.flags.root_gate_open = true; st.openedAt = room.t; room.speak('root.gate.opened');
    },
  }, () => [
    doorstep(sprites, 'root-way-out', 'Way out', 4, 'w_1_4'),
    mossGate(st, clear, scrub),
    carving(st, clear, scrub),
  ]);
};

function mossGate(st, clear, scrub) {
  const speck = rng(215), moss = Array.from({ length: 120 }, () => ({ x: speck(), y: speck(), r: 8 + speck() * 24, a: .35 + speck() * .5, g: speck() }));
  return makeWallSpot({ id: 'moss-gate', name: 'Moss gate', lean: 0, x: GATE.x, w: GATE.w, h: GATE.h, z0: 0, use: { x: GATE.x, y: GATE_ROOM.d - .7 },
    onUse: (room, p) => {
      const g = room.game;
      if (g.flags.root_gate_open || g.mod.lock.isSolved('root-gate')) { g.flags.root_gate_open = true; return g.travel('rootone'); }
      g.push(new LockScene({ id: 'root-gate', code: WORD, faces: FACES, drawFace }), p.center);
    },
    onItem: scrub,
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect, k = clear(room), open = room.game.flags.root_gate_open;
      ctx.save(); arch(ctx, x, y, w, h); ctx.clip();
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      if (open) { g.addColorStop(0, '#d8f0b0'); g.addColorStop(1, '#4a6a30'); } else { g.addColorStop(0, '#1a1a0e'); g.addColorStop(1, '#0c0a06'); }
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      if (!open) {                                                              // the roots drawn across, tight
        ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 14; ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) { const bx = x + w * (i + .5) / 7; ctx.beginPath(); ctx.moveTo(bx, y); ctx.bezierCurveTo(bx + 24, y + h * .3, bx - 24, y + h * .6, bx + (i % 2 ? 10 : -10), y + h); ctx.stroke(); }
      }
      if (k < 1) for (const c of moss) { ctx.fillStyle = `hsla(${96 + c.g * 30},45%,${24 + c.g * 12}%,${c.a * (1 - k)})`; ctx.beginPath(); ctx.ellipse(x + c.x * w, y + c.y * h, c.r, c.r * .7, 0, 0, 7); ctx.fill(); }
      ctx.restore();
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 9; arch(ctx, x, y, w, h); ctx.stroke();
      if (!open) {                                                              // the lock hung on the roots
        const cx = x + w / 2, cy = y + h * .55; ctx.fillStyle = '#b98c2e'; ctx.fillRect(cx - 17, cy, 34, 26); ctx.strokeStyle = '#8b919d'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, 11, Math.PI, 0); ctx.stroke();
      }
    },
  }, GATE_ROOM.d, GATE_ROOM.w, GATE_ROOM.wallH);
}

// The carved post beside the arch: under moss until the scrubber, then the three signs of the keepers' word. Bikbu's rhyme names them too.
function carving(st, clear, scrub) {
  const speck = rng(216), moss = Array.from({ length: 50 }, () => ({ x: speck(), y: speck(), r: 6 + speck() * 14, g: speck() }));
  return makeWallSpot({ id: 'root-carving', name: 'Carved post', lean: 0, x: CARVE.x, w: CARVE.w, h: CARVE.h, z0: CARVE.z0, use: { x: CARVE.x + .4, y: GATE_ROOM.d - .7 },
    onUse: room => {
      const f = room.game.flags;
      room.speak(f.root_moss_cleared ? 'root.carving.word' : f.root_rhyme_known ? 'root.carving.rhyme' : 'root.carving.mossy');
    },
    onItem: scrub,
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect, k = clear(room);
      ctx.fillStyle = '#3a2a18'; ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
      ctx.fillStyle = '#5a4630'; ctx.fillRect(x, y, w, h);
      if (k > 0) paintWord(ctx, x + 3, y + 3, w - 6, h - 6, k);
      if (k < 1) for (const c of moss) { ctx.fillStyle = `hsla(${96 + c.g * 30},45%,${24 + c.g * 12}%,${.8 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(x + c.x * w, y + c.y * h, c.r, c.r * .7, 0, 0, 7); ctx.fill(); }
    },
  }, GATE_ROOM.d, GATE_ROOM.w, GATE_ROOM.wallH);
}

// ---- the speaking doors (rounds one and two) -------------------------------------------------------------------------------------------------
// A door that speaks one line when touched; touched again it is tried: the way on, or a harmless tangle that sets the player down in the hall.
const DOORS = { y: 1.55, w: 1.5, h: 2.1, xs: [1.6, 4, 6.4] };
function speakingDoor(st, { id, name, x, line, way, ok, here, back, done, look }) {
  return makeWallSpot({ id, name, lean: 0, x, w: DOORS.w, h: DOORS.h, z0: 0, use: { x, y: HALL.d - .8 },
    onUse: room => {
      const f = room.game.flags;
      if (!st.heard.has(id) && !(way && f[done])) { st.heard.add(id); return room.speak(line); }       // the first touch only listens
      if (!way) { room.speak('root.wrong'); room.next = [r => r.game.travel(here)]; return; }
      f[done] = true; room.speak(ok); room.next = [r => r.game.travel(way)];
    },
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect;
      ctx.save(); arch(ctx, x, y, w, h); ctx.clip(); look(ctx, x, y, w, h, room); ctx.restore();
      ctx.strokeStyle = st.heard.has(id) ? 'rgba(255,240,170,.85)' : '#3a2a18'; ctx.lineWidth = st.heard.has(id) ? 8 : 7; arch(ctx, x, y, w, h); ctx.stroke();
    },
  }, HALL.d, HALL.w, HALL.wallH);
}
const HALL = { w: 8, d: 5, ...SMALL, spawn: { x: 4, y: 0.9 } };
const woods = {
  bark: (ctx, x, y, w, h) => { ctx.fillStyle = '#4a3220'; ctx.fillRect(x, y, w, h); const r = rng(221); ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 3;
    for (let i = 0; i < 16; i++) { const bx = x + r() * w; ctx.beginPath(); ctx.moveTo(bx, y); ctx.bezierCurveTo(bx + 8, y + h * .3, bx - 8, y + h * .6, bx + (r() - .5) * 10, y + h); ctx.stroke(); }
    ctx.fillStyle = '#2a1a0e'; ctx.beginPath(); ctx.ellipse(x + w * .3, y + h * .55, 7, 11, 0, 0, 7); ctx.fill(); },
  sap: (ctx, x, y, w, h) => { const g = ctx.createLinearGradient(x, y, x + w, y); g.addColorStop(0, '#c9962e'); g.addColorStop(.5, '#e8b84a'); g.addColorStop(1, '#b8862a'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    const r = rng(222); ctx.strokeStyle = 'rgba(255,230,140,.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const bx = x + w * (i + .5) / 6, len = h * (.25 + r() * .45); ctx.beginPath(); ctx.moveTo(bx, y + 6); ctx.lineTo(bx, y + len); ctx.stroke(); ctx.fillStyle = 'rgba(255,230,140,.9)'; ctx.beginPath(); ctx.arc(bx, y + len + 4, 6, 0, 7); ctx.fill(); } },
  bare: (ctx, x, y, w, h) => { ctx.fillStyle = '#8b8d90'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 2; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + w * i / 6, y); ctx.lineTo(x + w * i / 6, y + h); ctx.stroke(); } },
  plain: label => (ctx, x, y, w, h) => { ctx.fillStyle = '#6a4a2e'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + w * i / 4, y); ctx.lineTo(x + w * i / 4, y + h); ctx.stroke(); }
    ctx.fillStyle = '#e8d9b0'; ctx.fillRect(x + w * .12, y + h * .2, w * .76, h * .13); ctx.fillStyle = '#2a1a08'; ctx.font = `bold ${Math.round(h * .1)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h * .265); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; },
};

// A signpost of words cut across the wall (the rhyme over round one)
function lintel() {
  return makeWallSpot({ id: 'root-lintel', name: 'Carved lintel', lean: 0, x: 4, w: 7, h: .38, z0: 2.15, use: { x: 4, y: HALL.d - .8 },
    onUse: room => room.speak('root.one.rhyme'),
    paint: (ctx, p) => { const { x, y, w, h } = p.rect; ctx.fillStyle = '#3a2a18'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(232,217,176,.6)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(x + 10, y + h / 2); ctx.lineTo(x + w - 10, y + h / 2); ctx.stroke(); ctx.setLineDash([]); },
  }, HALL.d, HALL.w, HALL.wallH);
}

// ---- 2. round one ----------------------------------------------------------------------------------------------------------------------
export const buildRootOne = sprites => {
  const st = { heard: new Set() };
  const door = (i, id, name, line, way, look) => speakingDoor(st, { id, name, x: DOORS.xs[i], line, way: way && 'roottwo', ok: 'root.one.right', here: 'rootone', done: 'root_r1_done', look });
  return makeRoom({
    ...HALL, player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
    entries: { rootgate: { x: 4, y: 0.9, dir: 4 }, roottwo: { x: 4, y: 0.9, dir: 4 }, rootone: { x: 4, y: 0.9, dir: 4 } },
    ...roomLook(HALL, 231, 232), lights: lights(4, 3.4, HALL.w),
    onArrive(room) { const f = room.game.flags; if (f.seen_rootone) return; f.seen_rootone = true; room.speak('root.one.enter'); },
  }, () => [
    doorstep(sprites, 'root-one-back', 'Back to the gate', 4, 'rootgate'),
    door(0, 'bark-door', 'Bark door', 'root.bark', false, woods.bark),
    door(1, 'sap-door', 'Sap door', 'root.sap', true, woods.sap),
    door(2, 'bare-door', 'Bare door', 'root.bare', false, woods.bare),
    lintel(),
  ]);
};

// ---- 3. round two ----------------------------------------------------------------------------------------------------------------------
export const buildRootTwo = sprites => {
  const st = { heard: new Set() };
  const door = (i, id, name, line, way, label) => speakingDoor(st, { id, name, x: DOORS.xs[i], line, way: way && 'rootwall', ok: 'root.two.right', here: 'roottwo', done: 'root_r2_done', look: woods.plain(label) });
  return makeRoom({
    ...HALL, player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
    entries: { rootone: { x: 4, y: 0.9, dir: 4 }, rootwall: { x: 4, y: 0.9, dir: 4 }, roottwo: { x: 4, y: 0.9, dir: 4 } },
    ...roomLook(HALL, 241, 242), lights: lights(4, 3.4, HALL.w),
    onArrive(room) { const f = room.game.flags; if (f.seen_roottwo) return; f.seen_roottwo = true; room.speak('root.two.enter'); },
  }, () => [
    doorstep(sprites, 'root-two-back', 'Back to the first hall', 4, 'rootone'),
    door(0, 'alder-door', 'Alder door', 'root.alder', false, 'ALDER'),
    door(1, 'birch-door', 'Birch door', 'root.birch', false, 'BIRCH'),
    door(2, 'cedar-door', 'Cedar door', 'root.cedar', true, 'CEDAR'),
  ]);
};

// ---- 4. the dead wall and the planter ----------------------------------------------------------------------------------------------------
const WALL_ROOM = { w: 8, d: 5, ...SMALL, spawn: { x: 4, y: 0.9 } };
const WALL = { x: 4, w: 3.4, h: 2.3 }, PLANTER = { x: 4, y: 3.0 };

export const buildRootWall = sprites => {
  const st = { openAt: null };
  const grow = (room) => {
    const f = room.game.flags;
    if (f.root_wall_open) return room.speak('root.wall.open');
    if (!f.root_planter_filled) return room.speak('root.planter.nothing');
    f.root_wall_open = true; st.openAt = room.t; room.speak('root.wall.grow');
  };
  return makeRoom({
    ...WALL_ROOM, player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
    entries: { roottwo: { x: 4, y: 0.9, dir: 4 }, rootchamber: { x: WALL.x, y: WALL_ROOM.d - 1.2, dir: 0 } },
    ...roomLook(WALL_ROOM, 251, 252), lights: lights(4, 3.4, WALL_ROOM.w),
    onArrive(room) { const f = room.game.flags; if (f.seen_rootwall) return; f.seen_rootwall = true; room.speak('root.wall.enter'); },
  }, () => [
    doorstep(sprites, 'root-wall-back', 'Back to the second hall', 4, 'roottwo'),
    deadWall(st, grow),
    planter(st, grow),
  ]);
};

// The wall of dead roots: grey and knotted, until grown green and drawn aside like a curtain on both sides of the way through.
function deadWall(st, grow) {
  const r0 = rng(255), knots = Array.from({ length: 22 }, () => ({ x: r0(), s: r0(), w: 8 + r0() * 14 }));
  return makeWallSpot({ id: 'dead-wall', name: 'Dead roots', lean: 0, x: WALL.x, w: WALL.w, h: WALL.h, z0: 0, use: { x: WALL.x, y: WALL_ROOM.d - .7 },
    onUse: room => room.game.flags.root_wall_open ? room.game.travel('rootchamber') : room.speak('root.wall.dead'),
    onItem: (room, h) => {
      if (h.type === 'powers' && h.id === 'root') { grow(room); return true; }
      if (h.type === 'inventory' && h.id === 'sack_earth') { room.speak('root.wall.sack'); return true; }
      return false;
    },
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect, f = room.game.flags, k = !f.root_wall_open ? 0 : st.openAt == null ? 1 : ease((room.t - st.openAt) / 2.2);
      ctx.save(); arch(ctx, x, y, w, h); ctx.clip();
      if (k > 0) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#e8f8c0'); g.addColorStop(1, '#5a7a3a'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
      else { ctx.fillStyle = '#1a1612'; ctx.fillRect(x, y, w, h); }
      const slide = k * w * .5;                                                       // each half lifts aside as it greens
      for (const side of [-1, 1]) {
        ctx.save(); ctx.beginPath(); ctx.rect(side < 0 ? x - w : x + w / 2, y - 10, w * 1.5, h + 20); ctx.clip(); ctx.translate(side * slide, 0);
        ctx.fillStyle = k > 0 ? '#3a5a28' : '#47423a'; ctx.fillRect(x, y, w, h);
        ctx.lineCap = 'round';
        for (const kn of knots) {
          ctx.strokeStyle = k > 0 ? `hsl(${100 + kn.s * 20},${40 + 20 * k}%,${22 + 14 * k * kn.s}%)` : `hsl(30,6%,${26 + kn.s * 14}%)`; ctx.lineWidth = kn.w;
          const bx = x + kn.x * w; ctx.beginPath(); ctx.moveTo(bx, y); ctx.bezierCurveTo(bx + 40 * (kn.s - .5), y + h * .3, bx - 50 * (kn.s - .5), y + h * .6, bx + 10, y + h); ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = k > 0 ? '#3a5a28' : '#2a2620'; ctx.lineWidth = 10; arch(ctx, x, y, w, h); ctx.stroke();
    },
  }, WALL_ROOM.d, WALL_ROOM.w, WALL_ROOM.wallH);
}

// The wide stone planter at its foot: pour earth from the sack into it, then cast Root. The sack is not used up.
function planter(st, grow) {
  const p = smallThing({
    id: 'root-planter', name: 'Stone planter', x: PLANTER.x, y: PLANTER.y, z: .3, r: 80, sortY: PLANTER.y - .01, use: { x: PLANTER.x, y: PLANTER.y - 1.1 },
    onUse: room => room.speak(room.game.flags.root_wall_open ? 'root.planter.grown' : room.game.flags.root_planter_filled ? 'root.planter.full' : 'root.planter.dry'),
    onItem: (room, h) => {
      const f = room.game.flags;
      if (h.type === 'inventory' && h.id === 'sack_earth') {
        if (f.root_planter_filled) { room.speak(f.root_wall_open ? 'root.planter.grown' : 'root.planter.full'); return true; }
        f.root_planter_filled = true; room.speak('root.planter.pour'); return true;
      }
      if (h.type === 'powers' && h.id === 'root') { grow(room); return true; }
      return false;
    },
    draw: (ctx, a, room) => {
      const f = room.game.flags, k = !f.root_wall_open ? 0 : st.openAt == null ? 1 : ease((room.t - st.openAt) / 2.2);
      const rx = 78, ry = 26;
      ctx.fillStyle = '#5a5a60'; ctx.beginPath(); ctx.ellipse(a.x, a.y + 4, rx + 4, ry + 3, 0, 0, 7); ctx.fill();                         // the stone rim
      ctx.fillStyle = '#44444a'; ctx.fillRect(a.x - rx - 4, a.y - 10, (rx + 4) * 2, 14); ctx.beginPath(); ctx.ellipse(a.x, a.y + 4, rx + 4, ry + 3, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = f.root_planter_filled ? '#2a1c10' : '#bba98a'; ctx.beginPath(); ctx.ellipse(a.x, a.y - 8, rx, ry, 0, 0, 7); ctx.fill();    // dry dust, or good dark earth
      if (k > 0) { ctx.strokeStyle = '#6fbf4a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(a.x + i * 18, a.y - 8); ctx.quadraticCurveTo(a.x + i * 20, a.y - 8 - 24 * k, a.x + i * 24, a.y - 8 - 40 * k * (1 - Math.abs(i) / 5)); ctx.stroke(); } }
    },
  });
  return p;
}

// ---- 5. the Root Chamber -----------------------------------------------------------------------------------------------------------------
const CHAMBER = { w: 8, d: 6, ...SMALL, spawn: { x: 4, y: 0.9 } };
export const buildRootChamber = sprites => makeRoom({
  ...CHAMBER, player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
  entries: { rootwall: { x: 4, y: 0.9, dir: 4 } },
  wallLook: ROOTS(261), floorLook: floor(CHAMBER, 262, 100, 22, 18, .55), lights: [{ x: 4, y: 3.4, z: 1.2, r: 330, col: '215,255,170' }, { x: 4, y: 0.4, z: 0.2, r: 170, col: '215,255,170' }],
  onArrive(room) { const f = room.game.flags; if (f.seen_rootchamber) return; f.seen_rootchamber = true; room.speak('root.chamber.enter'); },
}, () => [
  doorstep(sprites, 'root-chamber-back', 'Back to the roots', 4, 'rootwall'),
  rootWell(),
  shoot(),
  lore(),
]);

function rootWell() {
  return smallThing({ id: 'root-well', name: 'Root-well', x: 2.6, y: 3.3, z: .2, r: 46, sortY: 3.3, use: { x: 2.6, y: 2.2 }, onUse: room => room.speak('root.well'),
    draw: (ctx, a, room) => {
      ctx.fillStyle = '#4a3a24'; ctx.beginPath(); ctx.ellipse(a.x, a.y + 2, 46, 18, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#0a0806'; ctx.beginPath(); ctx.ellipse(a.x, a.y, 36, 13, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(150,230,120,${.12 + .05 * Math.sin(room.t * 2)})`; ctx.beginPath(); ctx.ellipse(a.x, a.y, 30, 10, 0, 0, 7); ctx.fill(); ctx.restore();
    } });
}

// The young shoot with one leaf: in flower once the way was grown, and the leaf is given then.
function shoot() {
  const at = { x: 5.3, y: 3.4 };
  return smallThing({ id: 'young-shoot', name: 'Young shoot', ...at, z: 0, r: 50, sortY: at.y, use: { x: at.x, y: at.y - 1.1 },
    onUse: room => {
      const f = room.game.flags;
      if (!f.root_wall_open) return room.speak('root.shoot.bare');                // only reachable by the test entry
      if (f.leaf_root) return room.speak('root.shoot.empty');
      f.leaf_root = true; room.game.mod.inventory.add('leaf_root'); room.speak('root.shoot.take');
    },
    draw: (ctx, a, room) => {
      const f = room.game.flags, open = f.root_wall_open;
      ctx.strokeStyle = open ? '#4f9a3a' : '#8a9a6a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(a.x + 6, a.y - 40, a.x - 4, a.y - 78); ctx.stroke();
      if (open) for (const [dx, dy, c] of [[-10, -50, '#ffd6e0'], [8, -64, '#fff2b0'], [-8, -76, '#ffd6e0']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(a.x + dx, a.y + dy, 6, 0, 7); ctx.fill(); }
      if (!f.leaf_root) { ctx.fillStyle = open ? '#5fae4a' : '#8a9a6a'; ctx.beginPath(); ctx.ellipse(a.x + 20, a.y - 56, 20, 9, -.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#2a4a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x + 4, a.y - 48); ctx.lineTo(a.x + 36, a.y - 64); ctx.stroke(); }
    } });
}

// The keepers' carvings on the roots of the back wall (the lore), read through the forest translation in the finished game.
function lore() {
  return makeWallSpot({ id: 'root-lore', name: 'Carved roots', lean: 0, x: 4, w: 2.2, h: 1.4, z0: .8, use: { x: 4, y: CHAMBER.d - .7 },
    onUse: room => room.speakAll('root.lore.1', 'root.lore.2'),
    paint: (ctx, p) => { const { x, y, w, h } = p.rect; ctx.fillStyle = 'rgba(20,14,8,.5)'; ctx.fillRect(x, y, w, h);
      FACES.forEach((id, i) => drawFace(ctx, id, x + w * (i + .5) / 5, y + h * (.35 + .3 * (i % 2)), Math.min(w / 5, h / 3) * 1.1)); },
  }, CHAMBER.d, CHAMBER.w, CHAMBER.wallH);
}
