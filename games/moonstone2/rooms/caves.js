// The cave settlement (docs/caves-rooms.md; build sheet docs/build/areas/cave-settlement.md): nine rooms cut in the rock
// (art/caves.py), with the built people and their lines. Reached by the split rock on the plains (rooms/cavemouth.js) and, for now,
// a test door on the plains. Two test signs on the
// floor stand in for the story that changes the caves.
// placeholder: the reading, the kneading woman and the boot patcher are to come
import { makeFlat, makeSprite, makeWallSpot } from '../../../engine/core/props.js';
import { tiledGround } from '../../../engine/rooms/openground.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, SIN, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { makeFollower } from '../../../engine/mechanics/follower/index.js';
import { tell } from '../../../engine/rooms/news.js';
import { drawWallDecor } from '../../../engine/core/walldecor.js';
import { makeAreaWalls } from '../../../engine/rooms/areawalls.js';
import { GLYPHS } from '../glyphs.js';

const OUTSIDE = 'w_6_2';                  // the split rock on the plains (rooms/cavemouth.js)
// id: [name, width, depth, exits]; exits are [x along the back wall, room it leads to]. Sizes are the first guess (caves-rooms.md).
const PLAN = {
  'cave-waydown':  ['Way down', 6, 5, [[4.2, 'cave-passage'], [1.5, OUTSIDE]]],
  'cave-passage':  ['Long passage', 14, 4, [[1.5, 'cave-waydown'], [4.5, 'cave-sleeping'], [7.5, 'cave-kitchen'], [10, 'cave-hearth'], [13, 'cave-alcove']]],
  'cave-kitchen':  ['Great kitchen', 10, 6, [[1.15, 'cave-passage'], [3.2, 'cave-nook'], [7, 'cave-bedroom'], [9, 'cave-store']]],
  'cave-nook':     ['Tam\'s nook', 5, 4, [[2.5, 'cave-kitchen']]],
  'cave-bedroom':  ['Cinder and Shale\'s room', 7, 5, [[3.5, 'cave-kitchen']]],
  'cave-sleeping': ['Sleeping hall', 9, 5, [[4.5, 'cave-passage']]],
  'cave-store':    ['Store', 6, 4, [[3, 'cave-kitchen']]],
  'cave-hearth':   ['Cold hearth', 6, 5, [[1.2, 'cave-passage']]],     // the door to one side: the fireplace has the wall
  'cave-alcove':   ['Far alcove', 6, 4, [[.95, 'cave-passage']]],      // the door to one side: the carving has the wall
};
const R = .8;                                                      // how near the exit patch must be walked into

// ---- The people. What they say goes by the story's flags; `one id a turn`, in text/caves.js.
const T = 'caves.tam-comes-home-approved-li.', B = 'caves.mother-cinder-before-tam-i.', S = 'caves.shale-at-home-approved-lin.';
const R_ = 'caves.the-cave-rooms-approved-ou.', READ = 'caves.tam-reads-the-scroll-appro.', L = 'caves.limbot-s-welcome-and-the-s.', C = 'caves.mother-cinder-and-the-ston.';
const ids = (stem, from, to) => Array.from({ length: to - from + 1 }, (_, i) => stem + String(from + i).padStart(3, '0'));
const mark = (...flags) => room => { for (const f of flags) room.game.flags[f] = true; };

// The toast, at the first supper, whichever way she got in.
const toast = f => f.toast_said ? [] : [...ids(L, 1, 3), mark('toast_said')];

// Each of these scenes is marked as had when it starts, so leaving or quitting partway never brings it round again.
// (A function in a list ends it, so anything said after a scene goes in the same list, ahead of the next mark.)
// Coming in with the loaf (the only way in before Tam is home: the draught line it replaces is never said).
function greet(room) {
  const f = room.game.flags;
  room.game.mod.inventory.remove('loaf');          // she takes it
  mark('cinder_met')(room);
  room.speakAll(...ids(R_, 7, 13), ...ids(B, 2, 3), ...toast(f));
}

// Tam comes home. "You said three" only if she heard it; a stranger to Cinder gets the other opening of her thanks.
function homecoming(room) {
  const f = room.game.flags;
  const lines = [...ids(T, 1, 11), ...(f.heard_three ? ids(T, 12, 13) : []), ...ids(T, 14, 21),
    ...(f.cinder_met ? ids(T, 22, 22) : ids(T, 25, 27)), ...ids(T, 23, 24)];
  room.game.mod.inventory.remove('loaf');
  mark('tam_welcomed', 'cinder_met')(room);
  room.speakAll(...lines, ...toast(f));
}
function sitDown(room) {
  mark('cinder_sat')(room);
  room.speakAll(...ids(R_, 34, 36));
}

// The scene that is waiting for her when she comes into the kitchen, if one is.
const waiting = f => f.tam_home ? (!f.tam_welcomed ? homecoming : f.flint_given && !f.cinder_sat ? sitDown : null) : (!f.cinder_met ? greet : null);

const CINDER_NEWS = [
  [[C + '012'], g => g.flags.shale_home && !g.flags.key_to_cinder],
  [[C + '011'], g => g.flags.key_to_cinder],
  [[L + '010'], g => g.flags.limbot_caves],
  [ids(L, 11, 14), g => g.flags.limbot_met && !g.flags.wall_cleaned],          // may she clean it
  [[C + '001'], g => g.flags.tam_read && !g.flags.flint_given],
  [ids(B, 4, 7), g => !g.flags.tam_home],
  [[...ids(B, 8, 11), mark('heard_three')], g => !g.flags.tam_home],
  [ids(B, 12, 13)],
  [ids(B, 14, 18)],
  [ids(B, 19, 20), g => !g.flags.shale_home],
];
const cinderIdle = f => !f.tam_home ? ids(B, 21, 22) : f.tam_read && !f.flint_given ? C + '001' : ids(B, 12, 13);

// A person in their place. One who is not there at this point of the story takes up no floor.
function person(sheet, opts) {
  const p = makeFollower(sheet, { footprint: [.7, .5], animate: true, shadow: false, ...opts }), step = p.update;
  p.update = (dt, room) => {
    step(dt, room);
    const here = opts.mode(room) !== 'gone';
    if (p.solid !== here) { p.solid = here; room.regrid(); }
  };
  return p;
}
const when = test => room => test(room.game.flags) ? 'stay' : 'gone';

function cinder(sprites) {
  // by the fire, her back to the way in: she does not swing round
  return person(sprites.cinderSit, { id: 'cinder', name: 'Mother Cinder', ...CINDER, dir: 0, turns: false, mode: () => 'stay',
    footprint: [.8, .7], habits: ['watch', 'soup'],
    onUse: room => (waiting(room.game.flags) || (r => tell(r, 'cinder', CINDER_NEWS, cinderIdle(r.game.flags))))(room) });
}

// Where they are in the kitchen: her place by the fire, and his chair at the table.
const CINDER = { x: 6.05, y: 4.5 };
const PLACE = { tam: { x: 3.75, y: 3.15 }, shale: { x: 4.6, y: 3.15 }, guest: { x: 5.5, y: 3.15 } };

// Someone up on a chair: drawn `up` off the floor, just behind the chair's front (`sortY`).
function seated(p, up, sortY) {
  const off = up * COS * PPU, { draw, hit, update } = p;
  p.draw = (ctx, room) => { ctx.save(); ctx.translate(0, -off); draw(ctx, room); ctx.restore(); };
  p.hit = (sx, sy) => hit(sx, sy + off);
  p.update = (dt, room) => { update(dt, room); p.sortY = sortY; };
  return p;
}

// Where Tam and Shale are is not settled by the design ("some of the time"): the second test sign says.
const inKitchen = f => !f.test_own_rooms;

function tamKitchen(sprites) {
  return seated(person(sprites.tam, { id: 'tam', name: 'Tam', ...PLACE.tam, dir: 0, turns: false, rest: 'sit', mode: when(f => f.tam_home && inKitchen(f)),
    onUse: room => {
      const f = room.game.flags;
      if (!f.tam_welcomed) return homecoming(room);
      if (!f.tam_read) return room.speakAll(...ids(READ, 1, 8), mark('tam_read'));
      if (!f.chest_open) return room.speakAll(...ids(READ, 6, 8));
      if (!f.tam_ember) return room.speakAll(...ids(READ, 9, 11), mark('tam_ember'));
      room.speak(READ + '011');
    } }), .33, PLACE.tam.y - .2);
}
const tamNook = sprites => person(sprites.tam, { id: 'tam', name: 'Tam', x: 3.5, y: 1.9, footprint: [.5, .4], habits: ['twist', 'listen'],
  mode: when(f => f.tam_home && !inKitchen(f)), onUse: room => room.speakAll(...ids(R_, 18, 19)) });

const SHALE_NEWS = [7, 11, 15, 20].map((from, i) => [ids(S, from, [10, 14, 19, 23][i])]);

// Shale by the fire. The first word to them opens the chest: they turn the key if she gave it to them, or hear it is done.
function shaleKitchen(sprites) {
  let turning = false;                                   // the key is being turned: a second click waits
  const shale = person(sprites.shaleSit, { id: 'shale', name: 'Shale', x: 7.8, y: 2.7, dir: 7, turns: false, mode: when(f => f.shale_home && inKitchen(f)),
    footprint: [.8, .7], habits: [], rest: room => room?.game.flags.shale_unlocked ? 'idle-open' : 'idle',
    onUse: room => {
      const f = room.game.flags;
      if (turning) return;
      if (f.chest_open) return tell(room, 'shale', SHALE_NEWS, ids(S, 7, 10));
      if (f.key_to_cinder) return room.speakAll(...ids(S, 4, 6), mark('chest_open'));
      room.speakAll(S + '001', () => {
        turning = shale.turning = true;
        shale.play('unlock', sprites.shaleSit, { then: r => {
          turning = shale.turning = false;
          mark('chest_open', 'shale_unlocked')(r);
          r.speakAll(...ids(S, 2, 3));
        } });
      });
    } });
  const follow = shale.follow;
  shale.follow = room => { turning = shale.turning = false; follow(room); };      // gone and back before they finished: they start again
  return shale;
}
// in their own room, on their feet with the key back on the ring
const shaleRoom = sprites => person(sprites.shale, { id: 'shale', name: 'Shale', x: 4.9, y: 2.6, rest: 'idle-key', animate: true,
  mode: when(f => f.shale_home && !inKitchen(f)), onUse: room => room.speak(R_ + '020') });

// The cold hearth: before the flint and after it are two sheets each, so two figures, one of them there.
function hearthFolk(sprites) {
  const pair = (id, label, at, flint, sheet, lines, more) => person(sheet, { id, name: label, ...at, ...more,
    mode: when(f => !!f.flint_given === flint), onUse: room => room.speakAll(...lines) });
  const mica = { x: 3.2, y: 4.5 }, nib = { x: 5.2, y: 3.5 };
  return [
    pair('mica', 'Mica', mica, false, sprites.mica, ids(R_, 21, 22), { habits: ['shiver'] }),
    pair('mica', 'Mica', mica, true, sprites.mica1, ids(R_, 25, 26), { dir: 0, turns: false }),      // stirring a pot to come, in front of her
    pair('nib', 'Nib', nib, false, sprites.nib, ids(R_, 23, 24), { habits: ['fidget', 'kick'], footprint: [.45, .4] }),
    pair('nib', 'Nib', nib, true, sprites.nib1, ids(R_, 27, 28), { habits: ['fidget', 'kick'], footprint: [.45, .4] }),
  ];
}

// The two children at their pebbles, facing each other across them.
const children = sprites => [['flick', 'Flick', 5.6, 2], ['tuck', 'Tuck', 6.5, 6]].map(([id, label, x, dir]) =>
  person(sprites[id], { id, name: label, x, y: 2, dir, turns: false, footprint: [.45, .4], habits: ['crouch'], every: 5,
    mode: () => 'stay', onUse: room => room.speakAll('caves.background.001', R_ + '032') }));

// Limbot, once freed, against the wall.
function limbot(sprites) {
  const l = person(sprites.limbot, { id: 'limbot', name: 'Limbot', x: 1.75, y: 2.9, dir: 0, turns: false, rest: 'sit', mode: when(f => f.limbot_caves),
    onUse: room => {
      const pat = () => l.play('pat', sprites.limbot);
      if (room.game.flags.limbot_met) return room.speak(L + '009'), pat();
      room.speakAll(...ids(L, 5, 9), r => { mark('limbot_met')(r); pat(); });
    } });
  return l;
}

// Plays the kitchen's waiting scene a moment after she comes in.
function arrival() {
  let wait = .9;
  return { id: 'arrival', x: 0, y: 0, w: 0, d: 0, sortY: 0, interactive: false, draw() {}, hit: () => false,
    follow() { wait = .9; },
    update(dt, room) {
      if (wait <= 0 || room.say || (wait -= dt) > 0) return;
      waiting(room.game.flags)?.(room);
    } };
}

const PEOPLE = {
  'cave-passage': sprites => children(sprites),
  'cave-kitchen': sprites => [cinder(sprites), tamKitchen(sprites), shaleKitchen(sprites), arrival()],
  'cave-nook': sprites => [tamNook(sprites)],
  'cave-bedroom': sprites => [shaleRoom(sprites)],
  'cave-hearth': sprites => hearthFolk(sprites),
  'cave-alcove': sprites => [limbot(sprites)],
};

// ---- The Great kitchen's things (step 4). The pot and its flat black stand are in Cinder's own sheet.
const K = 'caves.kitchen.';

// A thing whose picture goes by the story: `pick(flags, room)` names one of `looks`, all rendered to the same frame.
function thing(def, looks, pick) {
  const first = Object.values(looks)[0], p = makeSprite(def, first);
  p.draw = (ctx, room) => {
    const name = pick(room.game.flags, room), sprite = looks[name];
    p.interactive = !!sprite;                         // a look there is no picture for is not there at all
    if (sprite) ctx.drawImage(sprite.dirs[0].img, p.rect.x, p.rect.y, p.rect.w, p.rect.h);
  };
  p.hit = (sx, sy, k = PPU / first.meta.ppu) => Object.values(looks).some(sprite => {
    const m = sprite.meta, ix = Math.floor((sx - p.rect.x) / k), iy = Math.floor((sy - p.rect.y) / k);
    return ix >= 0 && iy >= 0 && ix < m.size && iy < m.size && sprite.dirs[0].alpha[iy * m.size + ix] > 200;
  });
  return p;
}

// Soot hands up and over the chimney: [x, up from the mantel end of them, size, lean]. The small one has its fingers spread.
const HANDS = [[-12, 14, .8, -.3], [14, 30, .7, .2], [-30, 42, .75, .1], [36, 14, .65, -.15], [58, 24, .7, .25],
  [-6, 56, .6, -.2], [30, 58, .65, .05], [-50, 60, .6, .25], [52, 56, .55, -.1], [12, 72, .5, .3], [-28, 72, .55, .05],
  [-58, 32, .6, -.25], [44, 40, .38, .1, 1]];
// one hand pressed on the rock; `wet` is the shine of soot not yet dry
function hand(ctx, x, y, size, lean, colour, wet, spread) {
  const open = spread ? 1.8 : 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.scale(size, size); ctx.lineCap = 'round';
  ctx.fillStyle = ctx.strokeStyle = colour;
  ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 7.5, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 3.4;
  for (const [from, to, long] of [[-4.6, -7, 7], [-1.6, -2.4, 9.5], [1.6, 2.2, 9], [4.6, 6.6, 6.5]]) {
    ctx.beginPath(); ctx.moveTo(from, -6); ctx.lineTo(to * open, -7 - long); ctx.stroke();
  }
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-5, 1); ctx.lineTo(-10 - 3 * open, -5); ctx.stroke();
  if (wet) { ctx.strokeStyle = wet; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 4, 3.4, 5); ctx.stroke(); }
  ctx.restore();
}
function handprints(ctx, p) {
  const r = rng(77), mid = p.rect.x + p.rect.w / 2, foot = p.rect.y + p.rect.h;
  ctx.save(); ctx.lineCap = 'round';
  for (const [x, up, size, lean, spread] of HANDS) {
    hand(ctx, mid + x, foot - up * .86, size, lean, `rgba(10,6,4,${.78 + r() * .2})`, null, spread);
  }
  ctx.restore();
}

// raised off the floor: up a wall, onto the mantel or a table
const lifted = (p, up) => { p.rect.y -= up * COS * PPU; p.center.y -= up * COS * PPU; return p; };
const MANTEL = 1.22, TABLE = .55;
// flames in a fireplace's opening, or under a pot: `wide` and `high` against the flames' own size
const fireAt = (ctx, p, x, y, z, wide, high, room) => {
  const at = toScreen(x, y, z);
  ctx.save(); ctx.translate(at.x, at.y); ctx.scale(wide, high); flames(ctx, p, { x: 0, y: 8 }, room); ctx.restore();
};
// a piece of furniture: a footprint she walks round, and nothing to say
const furniture = (id, sprite, x, y, w, d, more) => makeSprite({ id, name: id, x, y, w, d, h: .5, interactive: false, ...more }, sprite);

// The table they eat at: Tam's chair, Shale's and the one for a guest along the far side, a bench along the near one.
function tableThings(sprites, d) {
  const table = furniture('table', sprites.cavetable, 4.6, 2.3, 2.6, 1);
  const top = (p, step) => { p.sortY = table.sortY - step; return lifted(p, TABLE); };     // standing on the table
  const bowl = top(thing({ id: 'bowl', name: 'Bowl', x: 3.85, y: 2.55, w: 0, d: 0, solid: false, use: { x: 2.6, y: 3 },
    onUse: room => room.speak(room.game.flags.tam_home ? R_ + '014' : K + '001') },
    { full: sprites.tablebowl, scraped: sprites.tablebowl_scraped }, f => f.tam_home ? 'scraped' : 'full'), .01);
  // the loaf from the school, once she has put it where she likes
  const loaf = top(thing({ id: 'loaf', name: 'Loaf', x: 4.75, y: 2.2, w: 0, d: 0, solid: false }, { there: sprites.loaf },
    f => f.cinder_met ? 'there' : 'gone'), .02);
  const drawLoaf = loaf.draw;
  loaf.draw = (ctx, room) => { drawLoaf(ctx, room); loaf.interactive = false; };
  return [table, bowl, loaf,
    furniture('tamchair', sprites.chair_tam, PLACE.tam.x, PLACE.tam.y, .42, .4),
    furniture('shalechair', sprites.chair_shale, PLACE.shale.x, PLACE.shale.y, .56, .46),
    furniture('guestchair', sprites.chair_guest, PLACE.guest.x, PLACE.guest.y, .48, .44),
    furniture('endchair', sprites.chair_left, 2.95, 2.3, .44, .48),
    furniture('farchair', sprites.chair_right, 6.3, 2.3, .44, .48),
    furniture('bench', sprites.cavebench, 4.6, 1.35, 1.7, .36)];
}

function kitchenThings(sprites, d) {
  const say = (...lines) => room => room.speakAll(...lines);
  const onMantel = (id, name, x, more) => ({ id, name, x, y: d - .2, w: 0, d: 0, solid: false, use: { x, y: d - .9 }, ...more });
  // Shale has the chest on their knees while turning the key, and after
  const held = (f, room) => f.shale_home && inKitchen(f) && (f.shale_unlocked || room.props.find(p => p.id === 'shale')?.turning);
  const chest = lifted(thing(onMantel('chest', 'Chest', 4.45, { onUse: room => room.speak(room.game.flags.chest_open ? R_ + '016' : K + '004') }), { shut: sprites.cavechest, open: sprites.cavechest_open },
    (f, room) => held(f, room) ? 'gone' : f.chest_open ? 'open' : 'shut'), MANTEL);

  const dish = lifted(thing(onMantel('dish', 'Flint dish', 5.8, { onUse: room => room.speak(K + (room.game.flags.flint_given ? '007' : '006')) }),
    { worn: sprites.cavedish, new: sprites.cavedish_new }, f => f.flint_given ? 'new' : 'worn'), MANTEL);

  // the fire itself, live in the fireplace's opening, and the stone she cannot walk into
  const fire = makeFlat({ id: 'fire', name: 'Fire', x: 5.1, y: d - .28, w: 2.2, d: .55, solid: true, interactive: false },
    (ctx, p, room) => fireAt(ctx, p, 5.1, d - .12, .1, 1.5, 1.05, room));

  const seat = makeSprite({ id: 'seat', name: 'Seat', x: 4.1, y: 4.7, w: .65, d: .5, h: .8, onUse: say(K + '002', K + '003') }, sprites.caveseat);

  const hands = makeWallSpot({ id: 'handprints', name: 'Handprints', x: 5.1, w: 1.5, z0: MANTEL + .08, h: 1.25, paint: handprints,
    onUse: say(K + '005') }, d, PLAN['cave-kitchen'][1], 2.6);

  // the stand the pot sits on: nothing to draw, it is part of Cinder's picture
  const sx0 = CINDER.x - .42, sy0 = CINDER.y - .28;
  const stand = makeFlat({ id: 'potstand', name: 'Soup pot', x: sx0, y: sy0, w: .4, d: .4, interactive: true,
    use: { x: sx0 - .6, y: sy0 - .4 }, onUse: say(L + '004') }, () => {});
  const at = toScreen(sx0, sy0, .2);
  stand.sortY = CINDER.y - .5;                            // in front of Cinder, whose picture it is part of
  stand.center = { x: at.x, y: at.y, world: true };
  stand.hit = (sx, sy) => ((sx - at.x) / 24) ** 2 + ((sy - at.y) / 28) ** 2 <= 1;

  return [fire, hands, chest, dish, seat, stand, ...tableThings(sprites, d)];
}

// ---- The passage and the small rooms (step 5).
const one = (id, name, sprite, x, y, onUse, more) => makeSprite({ id, name, x, y, w: 0, d: 0, solid: false, onUse, ...more }, sprite);
// something on the back wall: she stands in front of it to look
const onWall = (d, id, name, sprite, x, onUse, up = 0) => lifted(one(id, name, sprite, x, d - .08, onUse, { use: { x, y: d - 1 } }), up);
const says = key => room => room.speak(key);
// flat things that are part of another picture (the niche's carvings, the boots): only a place to click
function spot(def, ...at) {
  const p = makeFlat({ interactive: true, w: .4, d: .3, ...def }, () => {});
  const marks = at.map(([x, y, z, rx, ry]) => ({ ...toScreen(x, y, z), rx, ry }));
  p.hit = (sx, sy) => marks.some(m => ((sx - m.x) / m.rx) ** 2 + ((sy - m.y) / m.ry) ** 2 <= 1);
  p.center = { x: marks[0].x, y: marks[0].y, world: true };
  return p;
}

const P = 'caves.passage.', N = 'caves.nook.', BR = 'caves.bedroom.', H = 'caves.hearth.', ST = 'caves.store.', SL = 'caves.sleeping.';

// a drop from the roof into the old pot, and the ring it leaves
function drip(ctx, p, at, room) {
  const t = room.t % 3.4, top = at.y - 150, water = at.y - 17;
  ctx.save(); ctx.strokeStyle = 'rgba(170,205,235,.8)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  if (t < .55) { const y = top + (water - top) * (t / .55) ** 2; ctx.beginPath(); ctx.moveTo(at.x, y - 7); ctx.lineTo(at.x, y); ctx.stroke(); }
  else if (t < 1.3) { const u = (t - .55) / .75; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.ellipse(at.x, water, 3 + u * 11, 2 + u * 5, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
}

// the wall going black towards the alcove: the end of the soot wall (art/caves.py), and after the flint one small new hand
const SOOTY = { x: 11.5, w: 1.25, h: 2.15 };
function passageThings(sprites, d) {
  const [, w] = PLAN['cave-passage'];
  const paint = (ctx, p, room) => {
    if (room.game.flags.flint_given) hand(ctx, p.rect.x + p.rect.w * .55, p.rect.y + p.rect.h - 32, 1.05, -.25, 'rgba(2,1,1,.97)', 'rgba(255,215,160,.45)');
  };
  return [
    makeWallSpot({ id: 'sootwall', name: 'Black wall', ...SOOTY, z0: 0, lean: 1, use: { x: SOOTY.x, y: d - 1 }, paint,
      onUse: room => room.speak(P + (room.game.flags.flint_given ? '004' : '003')) }, d, w, 2.6),
  spot({ id: 'beasts', name: 'Carved animals', x: 6, y: d - .05, use: { x: 6, y: d - 1 }, onUse: says(P + '001') }, [6, d, 1.3, 40, 24]),
  makeSprite({ id: 'drippot', name: 'Drip pot', x: 8.9, y: d - .55, w: .5, d: .4, h: .4, overlay: drip, onUse: says(P + '002') }, sprites.drippot),
  ];
}

const downThings = (sprites, d) => [
  spot({ id: 'boots', name: 'Boots', x: 2.2, y: d - .9, use: { x: 2, y: d - 1.6 }, onUse: says('caves.waydown.001') },
    [2.2, d - .9, .15, 22, 20], [.72, d - .9, .15, 22, 20]),
];

// The letters Tam copied off the wall (glyphs.js), chalked in rows, until one of them grows ears and a tail.
const LETTERS = Object.values(GLYPHS.cave);
function chalkWall(ctx, p) {
  const r = rng(19), left = p.rect.x + 4, top = p.rect.y + 6;
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 2;
  const line = (pts, x, y) => { ctx.beginPath(); pts.forEach(([u, v]) => ctx.lineTo(x + 8 + u * 8 + (r() - .5) * 1.8, y + 10 - v * 8 + (r() - .5) * 1.8)); ctx.stroke(); };
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    const x = left + col * 21 + r() * 4, y = top + row * 24 + r() * 4;
    ctx.strokeStyle = `rgba(232,226,208,${.6 + r() * .3})`;
    if (row === 2 && col === 2) {                                   // the one that became a mouse
      ctx.beginPath(); ctx.ellipse(x + 8, y + 11, 8, 5, 0, 0, 7); ctx.stroke();
      for (const dx of [10, 15]) { ctx.beginPath(); ctx.arc(x + dx, y + 5, 2.6, 0, 7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.quadraticCurveTo(x - 8, y + 16, x - 4, y + 20); ctx.quadraticCurveTo(x + 2, y + 24, x + 6, y + 20); ctx.stroke();
      continue;
    }
    for (const stroke of LETTERS[(row < 2 ? row * 3 + col : col) % 8]) line(stroke, x, y);      // the later rows copy the first again
  }
  ctx.restore();
}

const tamIn = room => room.game.flags.tam_home && !inKitchen(room.game.flags);
function nookThings(sprites, d) {
  const bed = thing({ id: 'bed', name: 'Bed', x: .95, y: d - .45, w: 1.6, d: .75, h: .6, onUse: room => room.speak(room.game.flags.tam_home ? R_ + '017' : N + '001') },
    { made: sprites.rockbed, rumpled: sprites.rockbed_rumpled }, f => f.tam_home ? 'rumpled' : 'made');
  const blanket = lifted(one('blanket', 'Blanket', sprites.patchblanket, .62, d - .5, room => tamIn(room) ? room.speakAll(...ids(R_, 18, 19)) : room.speak(N + '005'), { use: { x: 1, y: d - 1.5 } }), .5);
  // once he is home it is off the bed and on the floor
  const onBed = blanket.draw, up = { x: blanket.rect.x, y: blanket.rect.y };
  const floor = { x: up.x + .5 * PPU, y: up.y + (.5 * COS + .75 * SIN) * PPU };
  blanket.draw = (ctx, room) => {
    const down = room.game.flags.tam_home;
    Object.assign(blanket.rect, down ? floor : up);          // the click goes with the picture
    blanket.sortY = down ? d - 1.6 : bed.sortY - .01;
    onBed(ctx, room);
  };
  const drawings = makeWallSpot({ id: 'drawings', name: 'Chalk drawings', x: 3.75, w: .7, z0: .95, h: 1.05, paint: chalkWall,
    onUse: says(N + '002') }, d, PLAN['cave-nook'][1], 2.6);
  return [drawings, bed, blanket,
    onWall(d, 'treasures', 'Ledge of treasures', sprites.treasureledge, 4.2, says(N + '003')),
    makeSprite({ id: 'chalk', name: 'Stub of chalk', x: 3.55, y: d - .5, w: .4, d: .32, h: .25, onUse: says(N + '004') }, sprites.chalkstub)];
}

function bedroomThings(sprites, d) {
  const line = one('pebbles', 'Row of pebbles', sprites.pebbleline, 3.5, 1.85, says(BR + '001'), { use: { x: 3, y: 1.8 } });
  line.sortY = d + 1;                                              // on the floor: under everybody
  const a = toScreen(3.5, 3.45), b = toScreen(3.5, .35);
  line.hit = (sx, sy) => Math.abs(sx - a.x) < 14 && sy > a.y && sy < b.y;
  const bed = makeSprite({ id: 'bed', name: 'Bed', x: 6.05, y: d - .45, w: 1.6, d: .75, h: .6, interactive: false }, sprites.rockbed_rumpled);
  // his half: finds wherever there is floor, and some of them over the line on to hers. Flat litter lies under everybody.
  const litter = [[4.35, 1.2], [5.45, .75], [6.4, 1.3], [5.7, 2.05], [4.3, 3.5], [6.35, 3.3], [3.75, 1.15]].map(([x, y], i) => {
    const p = makeSprite({ id: 'litter' + i, name: 'Finds', x, y, dir: i % 4, w: 1.2, d: .9, h: .12, interactive: false, solid: false }, sprites.findlitter);
    p.sortY = d + 1 - i / 100;
    return p;
  });
  const heaps = [[6.45, .7], [6.5, 3.05], [5.1, .45]].map(([x, y], i) =>
    makeSprite({ id: 'heap' + i, name: 'His finds', x, y, dir: [0, 1, 3][i], w: .9, d: .6, h: .8, interactive: false }, sprites.findheap));
  return [...litter, line, bed, ...heaps,
    onWall(d, 'shawl', 'Comb, shawl and peg', sprites.shawlpeg, 2, says(BR + '004')),
    onWall(d, 'stones', 'Shelf of stones', sprites.stoneshelf, 5, says(BR + '002')),
    onWall(d, 'mushrooms', 'Drying mushrooms', sprites.mushroomstrings, 6.25, room => room.speakAll(BR + '003', mark('shale_mushrooms')), .6),
    makeSprite({ id: 'boot', name: 'His boot', x: 6.2, y: 2.4, w: .35, d: .3, h: .6, onUse: says(BR + '005') }, sprites.kneeboot)];
}

function sleepingThings(sprites, d) {
  const bunks = (id, name, sprite, x, onUse) => makeSprite({ id, name, x, y: d - .4, w: 1.9, d: .7, h: 1.8, onUse }, sprite);
  return [bunks('snorer', 'Snorer', sprites.bunks_snorer, 1.7, says(SL + '001')), bunks('bunks', 'Empty bunks', sprites.bunks, 7.2, says(SL + '002'))];
}

function storeThings(sprites, d) {
  const box = thing({ id: 'flintbox', name: 'Flint box', x: 4.35, y: d - .08, w: 0, d: 0, solid: false, use: { x: 4.35, y: d - 1 },
    onUse: room => room.speak(ST + (room.game.flags.flint_given ? '002' : '001')) },
    { empty: sprites.flintbox, full: sprites.flintbox_new }, f => f.flint_given ? 'full' : 'empty');
  return [box,
    onWall(d, 'jars', 'Jars', sprites.jarshelf, 1.2, says(ST + '003'), -.22),
    onWall(d, 'strings', 'Mushroom strings', sprites.mushroomstrings, 1.2, room => room.speak(R_ + (room.game.flags.shale_mushrooms ? '029' : '030')), .68),
    onWall(d, 'roots', 'Roots', sprites.rootstrings, 4.85, says(ST + '004'), .4)];
}

// ---- The Far alcove: the soot wall's end, and the carving under it (step 6). The scrubber takes the soot off once Limbot is
// here to want it. Little hands are pressed along the foot, to the right: she goes round those.
const CARVING = { x: 3.95, w: 3.7, h: 2.05 };
const LITTLE = [[14, 6, .55, -.3], [34, 14, .48, .2], [58, 5, .45, .1], [80, 13, .6, -.15], [100, 4, .36, .3, 1]];
function alcoveThings(sprites, d) {
  const [, w] = PLAN['cave-alcove'];
  let wiped = null;                                       // when she scrubbed, in this visit
  const hung = sprite => ({ sprite, x: CARVING.x, inset: sprite.meta.footprint[1] / 2 - .1, lean: 1 });
  const sooted = hung(sprites.sootwall), clean = hung(sprites.sootwall_clean);      // asked for here, so they are in when the room opens
  const paint = (ctx, p, room) => {
    const k = !room.game.flags.wall_cleaned ? 0 : wiped == null ? 1 : Math.min(1, (room.t - wiped) / 2.4);
    if (k < 1) drawWallDecor(ctx, sooted, w, d, 2.6);
    if (k > 0) {
      ctx.save();
      if (k < 1) {                                        // the clean stone comes through in scrubbed patches, to and fro
        const { x, y, w: wide, h } = p.rect;
        ctx.beginPath();
        for (let i = 0; i < k * 60; i++) {
          const row = Math.floor(i / 12), u = (row % 2 ? 11 - i % 12 : i % 12) / 11;
          const cx = x + u * wide, cy = y + (row + .5) / 5 * h;
          ctx.moveTo(cx + 34, cy); ctx.ellipse(cx, cy, 34, h / 7, -.25, 0, 7);
        }
        ctx.clip();
      }
      drawWallDecor(ctx, clean, w, d, 2.6);
      ctx.restore();
    }
    LITTLE.forEach(([dx, up, size, lean, spread]) => hand(ctx, p.center.x + 45 + dx, p.rect.y + p.rect.h - 2 - up, size, lean, 'rgba(8,5,3,.88)', null, spread));
  };
  return [makeWallSpot({ id: 'carving', name: 'Black wall', ...CARVING, z0: 0, lean: 1, use: { x: 3.3, y: d - .8 }, paint,
    onUse: room => room.speak(room.game.flags.wall_cleaned ? L + '015' : P + '003'),
    onItem: (room, h) => {
      const f = room.game.flags;
      if (h.type !== 'combine' || h.id !== 'scrubber' || !f.limbot_caves) return false;
      if (f.wall_cleaned) return room.speak(L + '015'), true;
      f.wall_cleaned = true; wiped = room.t;
      room.speak(L + '015');
      return true;
    } }, d, w, 2.6)];
}

// The cold hearth: everything laid ready in the fireplace until the flint comes, then the fire, the pot and more light.
const FIRE = { x: 4, y: 4.8 };
const POT = { x: 3.15, y: 4.16 };                           // where Mica stirs: in front of them
// a grey chill over the room, and their breath in it
function chill() {
  return { id: 'chill', x: 0, y: 0, w: 0, d: 0, sortY: -1, solid: false, interactive: false, update() {}, hit: () => false,
    draw(ctx, room) {
      if (room.game.flags.flint_given) return;
      ctx.save();
      ctx.fillStyle = 'rgba(70,100,150,.2)'; ctx.fillRect(0, 0, 1280, 720);
      for (const [x, y, z, side, start] of [[3.2, 4.5, 1.3, 1, 0], [5.2, 3.5, .82, -1, 1.6]]) {
        const t = ((room.t + start) % 3.2) / 1.3;
        if (t > 1) continue;
        const at = toScreen(x, y, z), cx = at.x + side * (10 + t * 18), cy = at.y - t * 8, r = 5 + t * 10;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, `rgba(225,235,255,${.5 * Math.sin(t * Math.PI)})`); g.addColorStop(1, 'rgba(225,235,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
      }
      ctx.restore();
    } };
}

function hearthThings(sprites, d, fireLight) {
  const laid = f => !f.flint_given;
  const [, w] = PLAN['cave-hearth'];
  const hung = sprite => ({ sprite, x: FIRE.x, inset: sprite.meta.footprint[1] / 2 - .12, lean: 1 });
  const cold = hung(sprites.fireplace_laid), warm = hung(sprites.fireplace);      // asked for here, so they are in when the room opens
  const fire = makeWallSpot({ id: 'deadfire', name: 'Fire', x: FIRE.x, w: 1.3, z0: 0, h: .9, use: { x: FIRE.x + .2, y: d - 1.1 },
    onUse: room => { if (laid(room.game.flags)) room.speak(H + '001'); },
    paint: (ctx, p, room) => {
      const dead = laid(room.game.flags);
      fire.interactive = dead;
      fireLight.r = dead ? 200 : 330;
      drawWallDecor(ctx, dead ? cold : warm, w, d, 2.6);
      if (!dead) fireAt(ctx, p, FIRE.x, d - .12, .1, 1.4, 1, room);
    } }, d, w, 2.6);
  const hearth = makeFlat({ id: 'hearthblock', x: FIRE.x, y: d - .28, w: 2.2, d: .55, solid: true, interactive: false }, () => {});
  const cooking = thing({ id: 'cookpot', name: 'Pot', ...POT, w: 0, d: 0, solid: false, interactive: false }, { on: sprites.cookpot_on }, f => laid(f) ? 'gone' : 'on');
  const draw = cooking.draw;
  cooking.draw = (ctx, room) => {
    draw(ctx, room); cooking.interactive = false;
    if (!laid(room.game.flags)) fireAt(ctx, cooking, POT.x, POT.y, .02, .55, .5, room);
  };
  const upturned = thing({ id: 'pot', name: 'Pot', x: 2.1, y: 4.1, w: .55, d: .5, h: .4, onUse: says(H + '002') }, { down: sprites.cookpot_down }, f => laid(f) ? 'down' : 'gone');
  return [fire, hearth, cooking, upturned,
    makeSprite({ id: 'flintsteel', name: 'Flint and steel', x: 4.65, y: 4.05, w: .6, d: .4, h: .15, onUse: says(H + '003') }, sprites.flintsteel),
    // "Sit if you like": the family's own small table
    furniture('smalltable', sprites.smalltable, 2.65, 1.7, .9, .66),
    furniture('stool1', sprites.cavestool, 1.9, 1.8, .4, .4),
    furniture('stool2', sprites.cavestool, 3.4, 1.7, .4, .4),
    chill()];
}

// ---- Test signs, standing in for what happens outside the caves. Each step sets the story's flags outright and forgets what
// was said after it, so every scene can be heard again. The first also forgets the meeting.
const STAGES = [
  ['Tam not home', []],
  ['Tam home', ['tam_home']],
  ['Key back, Shale carried it in', ['tam_home', 'key_returned', 'shale_home']],
  ['Key back, given to Cinder', ['tam_home', 'key_returned', 'shale_home', 'key_to_cinder']],
  ['Flint given', ['tam_home', 'key_returned', 'shale_home', 'chest_open', 'flint_given']],
  ['Limbot here', ['tam_home', 'key_returned', 'shale_home', 'chest_open', 'flint_given', 'limbot_caves']],
];
const stageOf = f => f.test_stage || 0;
function setStage(f, n) {
  for (const k of ['tam_home', 'key_returned', 'shale_home', 'key_to_cinder', 'chest_open', 'flint_given', 'limbot_caves',
    'tam_welcomed', 'tam_read', 'tam_ember', 'shale_unlocked', 'shale_mushrooms', 'cinder_sat', 'limbot_met', 'wall_cleaned', 'cinderHeard', 'shaleHeard']) delete f[k];
  if (!n) for (const k of ['cinder_met', 'heard_three', 'toast_said']) delete f[k];
  for (const k of STAGES[n][1]) f[k] = true;
  f.test_stage = n;
}

const sign = (id, x, y, label, onUse) => {
  const p = makeFlat({ id, name: 'Test', x, y, w: 2.2, d: .5, use: { x, y: y + .2 }, onUse }, (ctx, q, room) => {
    const { x: sx, y: sy, w, h } = q.rect, text = label(room.game.flags);
    ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    const wide = Math.max(w, ctx.measureText(text).width + 16);
    ctx.fillStyle = 'rgba(8,10,20,.75)'; ctx.fillRect(sx + w / 2 - wide / 2, sy, wide, h);
    ctx.fillStyle = '#9fe0c0'; ctx.fillText(text, sx + w / 2, sy + h / 2 + 4);
  });
  p.hit = (sx, sy) => sx >= p.rect.x - 30 && sx <= p.rect.x + p.rect.w + 30 && sy >= p.rect.y && sy <= p.rect.y + p.rect.h;
  return p;
};
const signs = w => [
  sign('test-stage', 1.4, .6, f => `TEST: ${STAGES[stageOf(f)][0]} (click)`, room => {
    setStage(room.game.flags, (stageOf(room.game.flags) + 1) % STAGES.length);
    // the scrubber for the wall is two things from elsewhere: hand them over, to be put together
    if (room.game.flags.limbot_caves) for (const item of ['stick', 'sail']) room.game.mod.inventory.add(item);
  }),
  sign('test-where', w - 1.4, .6, f => `TEST: Tam, Shale: ${f.test_own_rooms ? 'own rooms' : 'kitchen'} (click)`, room => { room.game.flags.test_own_rooms = !room.game.flags.test_own_rooms; }),
];

// ---- The rock, the doors and the light (docs/build/areas/cave-settlement.md, steps 2 and 3).
const HEARTH = { x: 5.1, y: 5.4 };                      // where the kitchen's firelight comes from
// tongues of flame over the logs, never the same twice
function flames(ctx, p, at, room) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const t = room.t * (2.1 + i % 3 * .7) + i * 1.9, x = at.x + Math.sin(i * 2.4) * 22 + Math.sin(t * 1.3) * 3, base = at.y - 8 + Math.cos(i * 1.7) * 7;
    const h = 24 + 17 * Math.abs(Math.sin(t)) + (i % 3) * 5, w = 7 + (i % 2) * 3, lean = Math.sin(t * 1.7) * 7;
    const g = ctx.createLinearGradient(0, base, 0, base - h);
    g.addColorStop(0, 'rgba(255,190,70,.5)'); g.addColorStop(.5, 'rgba(255,105,20,.32)'); g.addColorStop(1, 'rgba(180,30,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, base);
    ctx.quadraticCurveTo(x - w * .8 + lean * .4, base - h * .5, x + lean, base - h);
    ctx.quadraticCurveTo(x + w * .9 + lean * .3, base - h * .45, x + w, base);
    ctx.quadraticCurveTo(x, base + 4, x - w, base); ctx.fill();
  }
  ctx.restore();
}

// The side walls: the same rock. They are seen nearly edge on, where the whole height of the back wall's picture would
// squash into streaks, so only a band of it above the niches is laid along them, at about its own shape.
const ROCK = wall => ({
  face(g, w, h) { g.fillStyle = '#100c0a'; g.fillRect(0, 0, w, h); },      // behind the hung wall, where its edges are ragged
  sideFace(g, quad, P) {
    const img = wall.dirs[0].img, m = wall.meta, k = m.ppu / PPU, from = m.anchorY - 82 * k, high = 74 * k, n = 40;
    quad(0, 1, 0, 1, '#4a382b');
    // two courses of the wall's plain lower rock, the upper one from another stretch of it
    for (const [v0, v1, offset] of [[0, .56, .12], [.46, 1, .47]]) {
      for (let i = 0; i < n; i++) {
        const top = P(i / n, v1), next = P((i + 1) / n, v1), low = P(i / n, v0), sw = 420 * k / n;
        g.save();
        g.transform((next.x - top.x) / sw, (next.y - top.y) / sw, (low.x - top.x) / high, (low.y - top.y) / high, top.x, top.y);
        g.filter = 'brightness(1.5)';
        g.drawImage(img, m.size * offset + i * sw, from, sw, high, 0, 0, sw + 1, high);
        g.restore();
      }
    }
  },
  cap: '#1d1613', capEdge: '#3a2c22',
  corners: true,                                                          // the hung rock is wider than the room
});

// Which blanket hangs in each way through: drawn aside where firelight comes from beyond. The kitchen's doorway is the same
// blanket from both sides, so it is drawn aside inside the kitchen too (OPEN, by room and where the door leads).
const OPEN = { 'cave-kitchen': 'cave-passage' };
const DOORS = { 'cave-kitchen': 'blanketdoor_open', 'cave-nook': 'blanketdoor_b', 'cave-bedroom': 'blanketdoor', 'cave-sleeping': 'blanketdoor_b', 'cave-alcove': 'blanketdoor_b' };

// Each room's own light: stone lamps [x, how far from the back wall], the blankets it sees drawn aside, and more.
const LAMPS = {
  'cave-waydown': [[5.3, 1]], 'cave-passage': [[.6, 1], [5.9, .7], [11.6, .7]], 'cave-nook': [[4.3, 1.1]], 'cave-bedroom': [[.7, 2.6]],
  'cave-sleeping': [[3.3, .8]], 'cave-store': [[.8, 1]], 'cave-alcove': [[.45, 1.9]],
};

// a lamp's one small flame
function wick(ctx, p, at, room) {
  const x = at.x, y = at.y - 36, h = 15 + Math.sin(room.t * 11 + p.x * 3) * 2 + Math.sin(room.t * 27) * 1, lean = Math.sin(room.t * 5 + p.x) * 2;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, y, 0, y - h);
  g.addColorStop(0, 'rgba(255,205,110,.95)'); g.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x - 4 + lean, y - h * .6, x + lean, y - h);
  ctx.quadraticCurveTo(x + 4 + lean, y - h * .6, x + 4, y); ctx.quadraticCurveTo(x, y + 4, x - 4, y); ctx.fill(); ctx.restore();
}

// day falling down the stair
const shaft = (x, d) => makeFlat({ id: 'daylight', x, y: d - 1, w: 1.6, d: 1.4, interactive: false }, (ctx, p) => {
  const cx = p.rect.x + p.rect.w / 2, cy = p.rect.y + p.rect.h / 2;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx, cy); ctx.scale(1, .55);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 120);
  g.addColorStop(0, 'rgba(255,225,170,.26)'); g.addColorStop(1, 'rgba(255,200,130,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 120, 0, 7); ctx.fill(); ctx.restore();
});

function look(id, sprites) {
  const [, w, d, exits] = PLAN[id], scroll = w > 10.6;
  const wall = sprites[`cavewall${w}`];
  const ways = exits.map(([x, to]) => {
    if (to === OUTSIDE) return { x, sprite: sprites.cavestair, sink: 0 };
    const blanket = OPEN[id] === to ? 'blanketdoor_open' : DOORS[to] ?? 'blanketdoor';
    return { x, sprite: sprites[blanket], sink: .12, open: blanket === 'blanketdoor_open' };
  });
  const lamps = (LAMPS[id] ?? []).map(([x, back]) => ({ x, y: d - back }));

  const lights = [
    ...lamps.map(l => ({ ...l, z: .7, r: 270 })),
    ...ways.filter(way => way.open).map(way => ({ x: way.x, y: d - .4, z: .4, r: 170 })),
  ];
  const glows = lamps.map(l => ({ ...l, z: .65, r: 60 }));
  const fireLight = id === 'cave-hearth' ? { ...FIRE, z: .4, r: 200 } : null;
  if (fireLight) lights.push(fireLight);
  // the worn way down the long passage, and to each of its doors
  const paths = id === 'cave-passage' ? [{ tile: sprites.earth, path: [[.6, 1.9], [13.4, 1.9]], width: 1.1 },
    ...exits.map(([x]) => ({ tile: sprites.earth, path: [[x, 1.9], [x, d - .5]], width: .8 }))] : [];

  const room = { floorLook: { paint: tiledGround(sprites.cavefloor, paths, { seed: w * 3 + d, mottle: .22 }) }, lights, glows };
  const hang = (sprite, x, sink = 0) => ({ sprite, x, inset: sprite.meta.footprint[1] / 2 - sink, lean: 1 });
  const built = id === 'cave-kitchen' ? [hang(sprites.fireplace, 5.1, .12)] : [];     // the Cold hearth's is a prop: it changes
  const hung = [hang(wall, w / 2), ...ways.map(way => hang(way.sprite, way.x, way.sink)), ...built];
  // built when the room asks for them: a prop takes its place on screen as it is made, and the room sets that first
  const props = () => {
  const list = lamps.map((l, i) => makeSprite({ id: `lamp${i}`, name: 'Lamp', ...l, w: .35, d: .3, h: .6, interactive: false, overlay: wick }, sprites.cavelamp));
  for (const way of ways) if (way.sprite === sprites.cavestair) list.push(shaft(way.x, d));

  if (scroll) {                        // an area has no walls of its own: rock closing both ends, the back wall and its doors
    const sooty = { sprite: sprites.sootwall_end, x: SOOTY.x, inset: sprites.sootwall_end.meta.footprint[1] / 2 - .1, lean: 1 };
    list.push(makeAreaWalls({ w, d, look: ROCK(wall), hung, over: [sooty] }));
  }
  if (id === 'cave-kitchen') list.push(...kitchenThings(sprites, d));
  if (id === 'cave-hearth') list.push(...hearthThings(sprites, d, fireLight));
  const things = { 'cave-waydown': downThings, 'cave-passage': passageThings, 'cave-nook': nookThings,
    'cave-bedroom': bedroomThings, 'cave-sleeping': sleepingThings, 'cave-store': storeThings, 'cave-alcove': alcoveThings }[id];
  if (things) list.push(...things(sprites, d));
  return list;
  };

  if (!scroll) { room.wallLook = ROCK(wall); room.decor = hung; }
  if (id === 'cave-alcove') lights.push({ x: CARVING.x, y: d - .4, z: .9, r: 260 });
  if (id === 'cave-kitchen') {
    lights.push({ ...HEARTH, z: .4, r: 330 }, { x: 5.1, y: d - .4, z: .9, r: 260 }, { x: 1.6, y: d - .4, z: .9, r: 200 });
    glows.push({ ...HEARTH, z: .3, r: 120 });
  }
  // each way through can be clicked on the wall: she walks up to it and goes
  const spots = () => ways.map((way, i) => makeWallSpot({ id: `door-${exits[i][1]}`, name: PLAN[exits[i][1]]?.[0] ?? 'Outside',
    x: way.x, w: 1.5, h: 2, lean: 1, onUse: r => r.game.travel(exits[i][1]) }, d, w, 2.6));

  return { room, props: () => [...spots(), ...props()] };
}

function build(id, sprites) {
  const [, w, d, exits] = PLAN[id], at = { w, d, wallH: 2.6 }, y = d - .6;
  const entries = {};
  for (const [x, to] of exits) entries[to] = { x, y: d - 1.7, dir: 0, to: { x, y: d - 2.7 } };     // arriving from `to`: at this room's door to it
  const { room, props } = look(id, sprites);
  const base = { player: sprites.juniper, actions: { cast: sprites.cast, swing: sprites.swing, give: sprites.give }, ...room, exits: exits.map(([x, to]) => ({ x, y, r: R, to })), entries };
  const things = () => [...signs(w), ...props(), ...(PEOPLE[id]?.(sprites) ?? [])];
  if (w <= 10.6) return makeRoom({ ...at, ...base, spawn: { x: exits[0][0], y: d - 2.7 } }, things);
  // the long passage is wider than the screen, so it is an area the camera follows her through
  return makeRoom({ ...at, ...base, scroll: true, zoom: .7, headroom: 720, backdrop: g => { g.fillStyle = '#0c0a08'; g.fillRect(0, 0, 1280, 720); },
    spawn: { x: exits[0][0], y: d - 2.7 } }, things);
}

export const caveRooms = Object.fromEntries(Object.keys(PLAN).map(id => [id, sprites => build(id, sprites)]));
