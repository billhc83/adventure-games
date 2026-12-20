// A person who walks with the player: slower than they are, waiting at whatever blocks the way, crossing rooms, and able to
// be walked to a spot and left there. Drawn from a character sheet like the player's (clips `walk` and `idle`, rows are the 8
// directions). It knows nothing of any story: the game answers `mode` from its flags, and nothing is saved here.
// `companion` is the pet that hops; this is a person who walks.
import { toScreen, PPU } from '../../core/proj.js';
import { SPEED, HELD } from '../../core/room.js';

export default function follower() {
  return { id: 'follower', version: 1 };
}

const dirOf = (vx, vy) => (((Math.round((Math.atan2(vy, vx) * 180 / Math.PI + 90) / 45)) % 8) + 8) % 8;
const ASK = .5, GIVE_UP = 4, RESUME = .4;               // seconds between looks for a way; until it says it is stuck; extra distance before it sets off again
const WAIT = 1, FADE = .5, IMPATIENT = 2.5;             // after the player leaves the entry spot; fading in; longest wait for them to leave it
const NEAR = 3;                                         // a figure that stays turns to face the player this close

// `sheet` as loadSheet gives. Options:
//   id, name, x, y         where it stands when first placed
//   mode(room)             'stay' (at x, y), 'follow' (walks with the player) or 'gone' (not in the room at all)
//   stay(room)             optional: { x, y, dir? } where it stands in this room instead of x, y, once the game knows (it is home)
//   lines(room)            the line id to say when clicked, by state
//   onTalk(room)           optional: runs once that line has been read
//   onItem(room, held)     true if the held thing was used on it (as for companion)
//   speed .7, gap 1.3      its share of the player's pace; how close it keeps to them
//   onBlocked(room)        optional: called once when it has been unable to reach the player for 4 seconds
// For someone who keeps their place (a shopkeeper), all off unless asked for:
//   footprint [w, d]       the floor it stands on, which the player walks round
//   use { x, y }           where the player stands to talk, in place of the side they come from
//   onUse(room)            what clicking it does, in place of `lines` and `onTalk`
//   rest 'sit'             the clip it stands in, in place of `idle`, or (room) => clip: a seated pose, say. Habits start and end in its first pose
//   animate                play every frame of the sheet's `idle` clip (breathing drawn into it), not one frame with a breath in code
//   shadow false           for a sheet rendered with its own shadow
//   faces [dir, ...]       the only directions (0-7, rows of the sheet) a figure that stays may face: it turns to the nearest.
//                          With a sheet split by direction (tools/pipeline/webp.py --rows) only the ones it faces are unpacked,
//                          and it turns, or starts a habit, once that picture is there.
//   turns false            keeps facing the way it was put (`dir`, or `stay`'s): someone sitting, who does not swing round
//   habits [clip, ...]     clips of `sheet` it does now and then while standing, in turn: what makes this person them.
//                          Each starts and ends in the idle's first pose. About `every` (8) seconds apart.
// `follower.play(clip, sheet, { show, linger, then })` plays a one-off action facing as it stands, then goes back to idle:
// `show(ctx)` draws the thing in its hand (as for a room action, if the clip says where the hand is), `linger` holds the
// pose where it lands for that many seconds, `then(room)` runs when it is over.
// A room prop with `holds(x, y)` (true where it may not step but the player may) keeps it off that ground; it may leave it if already on it.
// `follower.settle(room, { x, y, dir? }, done)` walks it to a spot, turns it to `dir`, then calls `done(room)`.
export function makeFollower(sheet, { id, name, x, y, mode, stay, lines, onTalk, onItem, speed = .7, gap = 1.3, onBlocked,
  footprint, use, onUse, animate = false, shadow = true, habits = [], every = 8, turns = true, dir = 0, faces, rest = 'idle' }) {
  const m = sheet.meta, k = PPU / m.ppu, size = m.size;
  const st = { wasWalking: false, path: [], ask: 0, stuck: 0, told: false, walk: 0, moving: false, placed: false, appear: null, settle: null, alpha: 1, act: null, habit: null, done: 0, rested: 0, turn: null, seen: null };
  const probe = document.createElement('canvas'); probe.width = probe.height = size;       // for clicking on the drawn frame
  const pc = probe.getContext('2d', { willReadFrequently: true });
  const still = () => typeof rest === 'function' ? rest(p.room) : rest;     // the clip it stands in
  const p = {
    id, name, x, y, w: 0, d: 0, solid: false, interactive: true, flat: false, dir, t: 0, sortY: y, center: { x: 0, y: 0 },
    blocked: false,                                       // true while there is no way to the player
    get alpha() { return st.alpha; },                     // how much of it shows: 0 until it has come in
    // the player stops a little way off, on the side they arrive from, so it is never hidden behind them
    get use() {
      const pl = p.room?.player, base = pl ? Math.atan2(pl.y - p.y, pl.x - p.x) : -Math.PI / 2;
      for (const off of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1]) {
        const ux = p.x + Math.cos(base + off) * .75, uy = p.y + Math.sin(base + off) * .75;
        if (p.room?.grid.isFree(ux, uy)) return { x: ux, y: uy };
      }
      return { x: p.x, y: p.y };
    },
    onItem(room, held) { return !!onItem?.(room, held); },
    onUse(room) {
      if (onUse) return onUse(room);
      room.speak(lines(room), { name });
      if (onTalk) room.next.push(r => onTalk(r));
    },
    // Walk to a spot by the same path, face `dir` if it has one, stand still, then say so.
    settle(room, spot, done) { Object.assign(st, { settle: { ...spot, done }, path: [], ask: 0, stuck: 0, told: false }); p.room = room; },
    play(clip, sheet, { show, linger = 0, then } = {}) { st.act = { clip, sheet, show, linger, then, t: 0 }; st.habit = null; st.rested = 0; },
    // Entering a room with it: it comes in at the entry spot a moment after the player has moved off it.
    follow(room) {
      p.room = room; st.placed = true; st.settle = null; st.act = null; st.habit = null; st.rested = 0;
      if (mode(room) !== 'follow') return standing(room);
      const pl = room.player;
      Object.assign(p, { x: pl.x, y: pl.y }); p.sortY = p.y;
      st.appear = { x: pl.x, y: pl.y, t: 0, left: null }; st.alpha = 0;
    },
  };

  if (footprint) Object.assign(p, { solid: true, w: footprint[0], d: footprint[1] });
  if (use) Object.defineProperty(p, 'use', { value: use });

  // The strip of pictures for a clip, facing as it is now: [image, y of the row]. A split sheet has one per direction, and the
  // one last drawn stands in until a new one is unpacked.
  const strip = (sh, clip) => {
    if (!sh.row) return [sh.imgs[clip], p.dir * sh.meta.size];
    const img = sh.row(clip, p.dir);
    if (img) st.seen = img;
    return [st.seen, 0];
  };
  const ready = (clip, d, sh = sheet) => !sh.row || !!sh.row(clip, d);
  const acting = () => !!st.act && ready(st.act.clip, p.dir, st.act.sheet);   // a one-off waits for its picture: idle till then
  if (typeof rest === 'string') sheet.row?.(rest, p.dir);     // asked for as the room is built
  const apart = (a, b) => Math.min((a - b + 8) % 8, (b - a + 8) % 8);
  const allowed = d => faces ? faces.reduce((best, f) => apart(f, d) < apart(best, d) ? f : best) : d;

  const idleFrame = () => animate ? Math.floor(p.t * m.clips[still()].fps) % m.clips[still()].frames : 0;
  const frame = () => {
    if (st.moving) return ['walk', Math.floor(st.walk / 9 * m.clips.walk.fps) % m.clips.walk.frames];
    if (!st.habit) return [still(), idleFrame()];
    const c = m.clips[st.habit.clip];
    return [st.habit.clip, Math.min(c.frames - 1, Math.floor(st.habit.t * c.fps))];
  };
  // now and then, when standing with nothing to do: the wait varies, and ends as the breath comes round
  function idling(dt, was) {
    if (!habits.length) return;
    if (st.moving || st.act) { st.habit = null; st.rested = 0; return; }
    if (st.habit) {
      const c = m.clips[st.habit.clip];
      if ((st.habit.t += dt) >= c.frames / c.fps) { st.habit = null; p.t = 0; }
      return;
    }
    st.rested += dt;
    const wait = every * (.7 + .6 * ((st.done * .618) % 1));
    if (st.rested < wait || (animate && idleFrame() >= was)) return;
    const clip = habits[st.done % habits.length];
    if (!ready(clip, p.dir)) return;                       // asked for: it starts at a later breath
    st.done++; st.habit = { clip, t: 0 }; st.rested = 0;
  }
  // where a one-off action has got to: it waits `linger` seconds on the frame where it lands
  const actTime = ({ sheet, linger, t }) => {
    const c = sheet.meta.clips, clip = c[st.act.clip], at = (clip.hit ?? clip.frames * .6) / clip.fps;
    return t < at ? t : Math.max(at, t - linger);
  };
  function drawAct(ctx, s) {
    const { sheet: sh, clip, show } = st.act, a = sh.meta, c = a.clips[clip], z = PPU / a.ppu, dx = s.x - a.anchorX * z, dy = s.y - a.anchorY * z;
    const f = Math.min(c.frames - 1, Math.floor(actTime(st.act) * c.fps));
    const hand = show && f > 1 && f < c.frames - 1 && c.hand?.[p.dir][f];             // [x, y, behind it]
    const holding = () => {
      ctx.save(); ctx.translate(dx + hand[0] * z, dy + hand[1] * z); ctx.scale(HELD, HELD);
      ctx.shadowColor = 'rgba(255,240,200,.9)'; ctx.shadowBlur = 8;
      show(ctx); ctx.restore();
    };
    if (hand && hand[2]) holding();
    const [img, sy] = strip(sh, clip);
    if (img) ctx.drawImage(img, f * a.size, sy, a.size, a.size, dx, dy, a.size * z, a.size * z);
    if (hand && !hand[2]) holding();
  }
  const feet = () => toScreen(p.x, p.y, 0);
  const cell = (ctx, clip, f, dx, dy) => { const [img, sy] = strip(sheet, clip); if (img) ctx.drawImage(img, f * size, sy, size, size, dx, dy, size * k, size * k); };

  p.hit = (sx, sy) => {
    if (!p.interactive || st.alpha < .5) return false;
    const a = feet(), ix = Math.floor((sx - (a.x - m.anchorX * k)) / k), iy = Math.floor((sy - (a.y - m.anchorY * k)) / k);
    if (ix < 0 || iy < 0 || ix >= size || iy >= size) return false;
    const [clip, f] = frame();
    pc.clearRect(0, 0, size, size);
    const [img, row] = strip(sheet, clip);
    if (img) pc.drawImage(img, f * size, row, size, size, 0, 0, size, size);
    return pc.getImageData(ix, iy, 1, 1).data[3] > 200;
  };

  // where it stays, if the game says it has been left somewhere
  function standing(room) {
    const s = stay?.(room);
    if (s) { p.x = s.x; p.y = s.y; p.sortY = s.y; if (s.dir != null) p.dir = s.dir; }
  }
  // a free spot beside the player, to start from
  function beside(room) {
    const pl = room.player;
    for (const a of [Math.PI, 0, -Math.PI / 2, -2.4, -.7, 2.4, .7, Math.PI / 2]) {
      const tx = pl.x + Math.cos(a) * gap * .8, ty = pl.y + Math.sin(a) * gap * .8;
      if (room.grid.isFree(tx, ty)) { p.x = tx; p.y = ty; return; }
    }
    const f = room.grid.nearestFree(pl.x, pl.y);
    if (f) { p.x = f.x; p.y = f.y; }
  }

  // The room's grid, plus the cells a prop's `holds(x, y)` keeps it off (mud the player may wade, say): a copy, so the player's own walking is unchanged.
  function groundFor(room) {
    const holders = room.props.filter(q => q.holds);
    if (!holders.length) return room.grid;
    const g = Object.create(room.grid); g.blocked = room.grid.blocked.slice();
    g.blockWhere((x, y) => holders.some(q => q.holds(x, y)));
    return g;
  }
  // Walk `to` along the room's path grid: true while on the way, false if there is no way.
  function walk(dt, room, to) {
    if ((st.ask -= dt) <= 0) { st.ask = ASK; st.path = groundFor(room).findPath(p, to); }
    if (!st.path.length) return false;
    const n = st.path[0], dx = n.x - p.x, dy = n.y - p.y, dist = Math.hypot(dx, dy);
    const pace = room.going(p) / Math.min(1, room.zoom), step = SPEED * speed * pace * dt;
    if (dist <= step) { p.x = n.x; p.y = n.y; st.path.shift(); }
    else { p.x += dx / dist * step; p.y += dy / dist * step; p.dir = dirOf(dx, dy); }
    st.moving = true; st.walk += dt * 9 * speed * pace;       // the steps keep up with the ground covered
    return true;
  }
  // is the ground between clear, to just short of b (they may be standing where the grid is blocked)
  const clear = (room, a, b) => room.grid.lineClear(a, { x: a.x + (b.x - a.x) * .85, y: a.y + (b.y - a.y) * .85 });
  const faceTo = (a) => { if (!st.act && Math.hypot(a.x - p.x, a.y - p.y) > .05) p.dir = dirOf(a.x - p.x, a.y - p.y); };

  // unable to get there: stand, and after a while say so, once
  function stuck(dt, room) {
    st.moving = false; p.blocked = true; st.stuck += dt;
    if (st.stuck >= GIVE_UP && !st.told) { st.told = true; onBlocked?.(room); }
  }
  const free = () => { st.stuck = 0; st.told = false; p.blocked = false; };

  p.update = (dt, room) => {
    const was = idleFrame();
    p.t += dt; p.room = room;
    if (acting()) {
      st.act.t += dt;
      const c = st.act.sheet.meta.clips[st.act.clip];
      if (actTime(st.act) >= c.frames / c.fps) { const { then } = st.act; st.act = null; then?.(room); }
    }
    const at = mode(room);
    p.interactive = at !== 'gone';
    st.moving = false;
    if (at === 'gone') { st.placed = false; st.appear = null; st.settle = null; st.path = []; return; }
    const pl = room.player;
    if (!st.placed) {
      st.placed = true;
      if (at === 'follow') beside(room); else standing(room);
    }      // a game loaded, or a room built, while it is with them

    if (st.appear) {                                       // not yet in the room: waits for the player to move off the entry spot
      const a = st.appear;
      a.t += dt;
      if (a.left == null && (Math.hypot(pl.x - a.x, pl.y - a.y) > .8 || a.t > IMPATIENT)) a.left = 0;
      if (a.left != null) a.left += dt;
      if (a.left != null && a.left > WAIT) {
        if (Math.hypot(pl.x - p.x, pl.y - p.y) < .6) beside(room);                   // never come in on top of them
        st.alpha = Math.min(1, (a.left - WAIT) / FADE);
        if (st.alpha >= 1) st.appear = null;
      } else st.alpha = 0;
    } else st.alpha = 1;

    if (st.appear && st.alpha === 0) { p.sortY = p.y; return; }
    if (pl.ride) { st.walk = 0; }                          // on a stair: waits where it is
    else if (st.settle) {
      const s = st.settle;
      if (Math.hypot(s.x - p.x, s.y - p.y) < .1) {
        st.settle = null; st.path = []; free();
        if (s.dir != null) p.dir = s.dir;
        s.done?.(room);
      } else if (walk(dt, room, s)) free(); else stuck(dt, room);
    } else if (at === 'follow') {
      const dist = Math.hypot(pl.x - p.x, pl.y - p.y), going = st.wasWalking;
      const close = dist <= gap && clear(room, p, pl);
      if (close || (!going && dist <= gap + RESUME && clear(room, p, pl))) { st.path = []; st.ask = 0; st.wasWalking = false; free(); faceTo(pl); }
      else if (walk(dt, room, pl)) { st.wasWalking = true; free(); }
      else { st.wasWalking = false; stuck(dt, room); faceTo(pl); }
    } else {                                               // stays where it is, turning to whoever is near
      st.path = []; free();
      if (turns && !st.act && Math.hypot(pl.x - p.x, pl.y - p.y) < NEAR) st.turn = allowed(dirOf(pl.x - p.x, pl.y - p.y));
      if (st.turn != null && st.turn !== p.dir && ready(still(), st.turn)) { p.dir = st.turn; st.habit = null; }
    }
    idling(dt, was);
    p.sortY = p.y;
    const a = feet(); p.center = { x: a.x, y: a.y - size * k * .4, world: true };
  };

  p.draw = ctx => {
    if (!p.interactive || st.alpha <= 0) return;
    const s = feet(), [clip, f] = frame();
    ctx.save();
    ctx.globalAlpha = st.alpha;
    if (shadow) {
      ctx.save(); ctx.translate(s.x + 3, s.y); ctx.scale(1, .45);                    // the soft shadow, as companion has
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22); g.addColorStop(0, 'rgba(0,0,10,.4)'); g.addColorStop(1, 'rgba(0,0,10,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fill(); ctx.restore();
    }
    if (acting()) { drawAct(ctx, s); ctx.restore(); return; }
    if (!st.moving && !st.habit && !animate) { ctx.translate(s.x, s.y); ctx.scale(1, 1 + .008 * Math.sin(p.t * 2)); ctx.translate(-s.x, -s.y); }   // a faint breath
    cell(ctx, clip, f, s.x - m.anchorX * k, s.y - m.anchorY * k);
    ctx.restore();
  };
  return p;
}
