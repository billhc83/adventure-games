// The Heartwood's Bloom Hall, wing 6 (docs/heartwood-bloom.md): one round Garden Hall with the sealed bud, four fixed beds, a hive, the sluice,
// the calendar relief, and the leaf. The rules are data in ../bloom.js (checked by tools/check-bloomhall.mjs).
// Flags (all in game.flags): bloom_seeds ({ bed: flower }, saved), sluice_open, bloom_pollen (the order given so far), bee_held and bee_pollen
// (what the pole net carries), bud_open, leaf_bloom, seen_bloomhall.
// The two ways to get a seed packet are for the game build to wire: a wild plant's pod and Clover's thanks both call `givePacket(game, flower)`
// (pods are never used up; it gives nothing if the packet is carried or planted). The test door in plains.js calls `bloomKit`.
// placeholder: art to come (the hall, beds, bud, hive, relief and bees are drawn in code; bees are the yellow beetle of the bug tool)
import { makeFlat, makeWallSpot } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { toScreen } from '../../../engine/core/proj.js';
import { makeBug } from '../../../engine/rooms/bugs.js';
import { doorstep } from './school.js';
import { smallThing } from './people.js';
import { STONE, floor } from './towerlook.js';
import { ORDER, SEASONS, suits, nextPollen } from '../bloom.js';

// ---- flowers, seeds, items ------------------------------------------------------------------------------------------------------------
export const FLOWER = {
  hushbell: { name: 'Hushbell', col: '#d8e6f4', rgb: '216,230,244' }, nightnod: { name: 'Nightnod', col: '#7a5ac8', rgb: '150,110,230' },
  seapink: { name: 'Sea pink', col: '#f08ab8', rgb: '240,140,185' }, starwort: { name: 'Starwort', col: '#f4f6ff', rgb: '225,232,255' },
};
// seeds an earlier save may hold, and what each has become
const OLD = { reedglove: 'seapink', lanternbell: 'starwort' };
const now = f => OLD[f] ?? f;
const packetId = f => `packet_${f}`;

// One flower, standing with its foot at (x, y) and about `s` pixels tall.
export function drawFlower(ctx, id, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
  ctx.strokeStyle = '#4f7a46'; ctx.lineWidth = Math.max(2, s * .06);
  const stem = (tx, ty) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * .06, -s * .4, tx, ty); ctx.stroke(); };
  const c = FLOWER[id].col;
  if (id === 'hushbell') {
    stem(0, -s * .7);
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-s * .24, -s * .66); ctx.quadraticCurveTo(0, -s * 1.15, s * .24, -s * .66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(0, -s * .66, s * .06, 0, 7); ctx.fill();
  } else if (id === 'nightnod') {
    stem(s * .12, -s * .78); ctx.strokeStyle = '#4f7a46';
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(s * .2, -s * .68, s * .12, s * .2, .5, 0, 7); ctx.fill();
    ctx.fillStyle = '#c8b0f0'; ctx.beginPath(); ctx.ellipse(s * .22, -s * .62, s * .05, s * .09, .5, 0, 7); ctx.fill();
  } else if (id === 'seapink') {                                  // a low cushion, round heads of five petals
    ctx.fillStyle = '#4f7a46'; ctx.beginPath(); ctx.ellipse(0, -s * .1, s * .3, s * .14, 0, 0, 7); ctx.fill();
    for (const [dx, h] of [[-.2, .48], [.02, .72], [.22, .56]]) {
      stem(dx * s, -h * s);
      ctx.fillStyle = c; for (let i = 0; i < 5; i++) { const t = i * Math.PI * 2 / 5 - Math.PI / 2; ctx.beginPath(); ctx.arc(dx * s + Math.cos(t) * s * .08, -h * s + Math.sin(t) * s * .08, s * .065, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ffe0ee'; ctx.beginPath(); ctx.arc(dx * s, -h * s, s * .04, 0, 7); ctx.fill();
    }
  } else {                                                        // starwort: a white star of eight points
    stem(0, -s * .68);
    ctx.fillStyle = c; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, r = s * (i % 2 ? .09 : .27); ctx.lineTo(Math.cos(t) * r, -s * .76 + Math.sin(t) * r); }
    ctx.fill();
    ctx.fillStyle = '#ffd86a'; ctx.beginPath(); ctx.arc(0, -s * .76, s * .06, 0, 7); ctx.fill();
  }
  ctx.restore();
}
// A flower that did not like its bed: a small grey-green sprout, drooping.
const drawSprout = (ctx, x, y, s) => {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#6a7a5a'; ctx.lineWidth = Math.max(2, s * .07); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0, -s * .3, s * .22, -s * .28); ctx.stroke();
  ctx.fillStyle = '#7c8a68'; ctx.beginPath(); ctx.ellipse(s * .26, -s * .22, s * .09, s * .05, .6, 0, 7); ctx.fill(); ctx.restore();
};

const packetIcon = f => c => { c.fillStyle = '#e8d9b0'; c.fillRect(-13, -17, 26, 34); c.strokeStyle = '#9a8350'; c.lineWidth = 2; c.strokeRect(-13, -17, 26, 34);
  c.fillStyle = FLOWER[f].col; c.fillRect(-13, -17, 26, 6); drawFlower(c, f, 0, 14, 26); };
const netIcon = c => { c.strokeStyle = '#b5793f'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-16, 16); c.lineTo(1, -1); c.stroke();
  c.strokeStyle = '#c9a24a'; c.lineWidth = 3; c.beginPath(); c.arc(8, -8, 11, 0, 7); c.stroke(); c.strokeStyle = 'rgba(240,240,220,.7)'; c.lineWidth = 1;
  for (const d of [-5, 0, 5]) { c.beginPath(); c.moveTo(8 + d, -17); c.lineTo(8 + d, 1); c.moveTo(-1, -8 + d); c.lineTo(17, -8 + d); c.stroke(); } };
const bloomLeafIcon = c => { c.fillStyle = '#7fcf6a'; c.beginPath(); c.ellipse(0, 0, 16, 8, -.7, 0, 7); c.fill(); c.strokeStyle = '#2f6a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-11, 11); c.lineTo(11, -11); c.stroke(); };

// For game.js: the carried things and the power this hall uses. (The pole net is the bug net's name here; Gust is taught on the mountain later.)
export const BLOOM_ITEMS = {
  pole_net: { name: 'Pole net', icon: netIcon, action: 'swing' },
  ...Object.fromEntries([...ORDER, ...Object.keys(OLD)].map(f => [packetId(f), { name: `${FLOWER[now(f)].name} seed`, icon: packetIcon(now(f)), gesture: 'give' }])),
  leaf_bloom: { name: 'Bloom leaf', icon: bloomLeafIcon },
};
export const BLOOM_POWERS = { gust: { name: 'Gust', color: '#cfe8ff' } };

// ---- state ----------------------------------------------------------------------------------------------------------------------------
const seeds = g => { const s = g.flags.bloom_seeds ??= {}; for (const b in s) s[b] = now(s[b]); return s; };
const pollen = g => g.flags.bloom_pollen = (g.flags.bloom_pollen ?? []).map(now);
const planted = g => Object.values(seeds(g));
// The flower in a bed, and whether it is open (it suits the bed, with the sluice as it is now).
const flowerIn = (g, bed) => seeds(g)[bed] ?? null;
const isOpen = (g, bed) => { const f = flowerIn(g, bed); return !!f && suits(f, bed, !!g.flags.sluice_open); };

// A packet of seed for the player: nothing if it is carried or already planted. Wild pods and Clover's thanks both come here.
export function givePacket(game, flower) {
  const inv = game.mod.inventory;
  if (inv.has(packetId(flower)) || Object.keys(OLD).some(o => OLD[o] === flower && inv.has(packetId(o))) || planted(game).includes(flower)) return false;
  inv.add(packetId(flower)); game.flags[`packet_${flower}`] = true;
  return true;
}
// What the test door hands over: the pole net, Gust and all four packets.
export function bloomKit(game) {
  const inv = game.mod.inventory;
  inv.add('pole_net'); game.mod.powers.learn('gust');
  for (const f of ORDER) givePacket(game, f);
}

// ---- the hall -------------------------------------------------------------------------------------------------------------------------
const ROOM = { w: 10, d: 6.4, wallH: 2.6, spawn: { x: 5, y: 0.9 } };
const BUD = { x: 5, y: 3.3, r: 1.1 };
const BED = {
  Sunbed: { x: 2.3, y: 2.0, line: 'bloom.bed.sun' }, Streambed: { x: 7.6, y: 2.0, line: 'bloom.bed.stream' },
  Shadebed: { x: 5, y: 5.6, line: 'bloom.bed.shade' }, Hivebed: { x: 1.9, y: 4.6, line: 'bloom.bed.hive' },
};
const HIVE = { x: .8, y: 4.6 }, CHANNEL = { x: 9.15, y0: 1.2, y1: 5.2, w: .8 }, LEVER = { x: 9.2, y: 5.6 };
const NET_REACH = 2.7;
const arch = (ctx, x, y, w, h) => { const r = w / 2; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); };
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);

export const buildBloomHall = sprites => {
  const st = { leverAt: null, openedAt: null };      // when the lever last moved and when the bud opened, this visit
  return makeRoom({
    ...ROOM,
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
    entries: { w_1_4: { x: 5, y: 0.9, dir: 4 } },
    wallLook: STONE(141),
    floorLook: floor(ROOM, 142, 100, 18, 17, .55),
    decor: [.6, 9.4].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 })),
    glows: [.6, 9.4].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 80 })),
    lights: [{ x: 5, y: 3.3, z: 2.2, r: 380, col: '255,244,220' }, { x: 5, y: 0.4, z: 0.2, r: 170 }],
    onArrive(room) {
      const f = room.game.flags;
      if (f.seen_bloomhall) return;
      f.seen_bloomhall = true;
      room.speak('bloom.enter');
    },
  }, () => {
    const props = [
      doorstep(sprites, 'bloom-way-out', 'Way out', 5, 'w_1_4'),
      sunPool(), channel(st), dais(),
      ...Object.keys(BED).map(b => bed(b, st)),
      shadeAlcove(), relief(st), hive(), lever(st), bud(st),
      ...[0, 1, 2].map(bee),
    ];
    return props;
  });
};

// ---- pollen: shared by the net and by Gust -------------------------------------------------------------------------------------------------
// One delivery to the bud. Returns the lines to say. A wrong one clears the pollen; four in order opens the bud and gives the leaf.
function deliver(room, flower, st) {
  const g = room.game, f = g.flags;
  if (f.bud_open) return ['bloom.bud.done'];
  const next = nextPollen(pollen(g), flower);
  f.bloom_pollen = next;
  const bud = toScreen(BUD.x, BUD.y, 1);
  if (!next.length) return ['bloom.bud.wrong'];
  room.burst(bud.x, bud.y, 20, FLOWER[flower].rgb);
  if (next.length < ORDER.length) return ['bloom.bud.take'];
  f.bud_open = true; f.leaf_bloom = true; st.openedAt = room.t;
  g.mod.inventory.add('leaf_bloom');
  return ['bloom.bud.opens', 'bloom.leaf.drop'];
}
const sayAll = (room, ids) => room.speakAll(...ids);
const near = (room, p, d = NET_REACH) => Math.hypot(room.player.x - p.x, room.player.y - p.y) <= d;

// ---- the beds -------------------------------------------------------------------------------------------------------------------------
function bed(name, st) {
  const at = BED[name], pad = 1.0;
  const p = smallThing({
    id: `bed-${name.toLowerCase()}`, name, x: at.x, y: at.y, z: 0, r: 46, sortY: at.y - .2, use: { x: at.x, y: at.y - 1.0 },
    onUse: room => {
      const g = room.game, f = flowerIn(g, name);
      if (!f) return room.speak(at.line);
      delete seeds(g)[name]; g.mod.inventory.add(packetId(f)); g.flags[`packet_${f}`] = true;
      room.speak('bloom.dig');
    },
    onItem: (room, h) => {
      const g = room.game;
      if (h.type === 'inventory' && h.id.startsWith('packet_')) {
        const f = now(h.id.slice(7));
        if (flowerIn(g, name)) { room.speak('bloom.bed.full'); return true; }
        g.mod.inventory.remove(h.id); seeds(g)[name] = f;
        room.speak(isOpen(g, name) ? `bloom.plant.${f}` : 'bloom.plant.sulk');
        return true;
      }
      if (h.type === 'powers' && h.id === 'gust') {
        const f = flowerIn(g, name);
        if (!f) { room.speak('bloom.gust.bed'); return true; }
        if (!isOpen(g, name)) { room.speak('bloom.gust.nothing'); return true; }
        const a = toScreen(at.x, at.y, .8);
        room.burst(a.x, a.y, 20, FLOWER[f].rgb);
        sayAll(room, ['bloom.gust.carry', ...deliver(room, f, st)]);
        return true;
      }
      return false;
    },
    draw: (ctx, a, room) => {
      const g = room.game, f = flowerIn(g, name), open = isOpen(g, name), rx = pad * 100 * .62, ry = rx * .55;
      ctx.fillStyle = '#26301e'; ctx.beginPath(); ctx.ellipse(a.x, a.y, rx + 6, ry + 5, 0, 0, 7); ctx.fill();            // the kerb
      ctx.strokeStyle = 'rgba(180,170,140,.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = name === 'Streambed' && !g.flags.sluice_open ? '#6a5a40' : '#3e2c1c'; ctx.beginPath(); ctx.ellipse(a.x, a.y, rx, ry, 0, 0, 7); ctx.fill();
      if (name === 'Streambed' && !g.flags.sluice_open) { ctx.strokeStyle = 'rgba(30,20,10,.5)'; ctx.lineWidth = 1.5; for (const k of [-.5, 0, .45]) { ctx.beginPath(); ctx.moveTo(a.x + k * rx, a.y - ry * .5); ctx.lineTo(a.x + k * rx * .6, a.y + ry * .6); ctx.stroke(); } }
      if (name === 'Shadebed') { ctx.fillStyle = 'rgba(0,0,8,.35)'; ctx.beginPath(); ctx.ellipse(a.x, a.y, rx, ry, 0, 0, 7); ctx.fill(); }
      if (!f) return;
      if (open) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gl = ctx.createRadialGradient(a.x, a.y - 40, 2, a.x, a.y - 40, 70); gl.addColorStop(0, FLOWER[f].col + '66'); gl.addColorStop(1, FLOWER[f].col + '00');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(a.x, a.y - 40, 70, 0, 7); ctx.fill(); ctx.restore();
        drawFlower(ctx, f, a.x, a.y, 78 + Math.sin(room.t * 2 + at.x) * 1.5);
      } else drawSprout(ctx, a.x, a.y, 52);
    },
  });
  p.hit = (sx, sy) => { const a = toScreen(at.x, at.y); return ((sx - a.x) / 66) ** 2 + ((sy - a.y + 36) / 62) ** 2 < 1; };
  // the net swung at a bed: with a bee in it, the bee dips into an open bloom and takes its pollen
  p.onStruck = (room, action) => {
    if (action !== 'swing') return;
    const g = room.game, f = g.flags, fl = flowerIn(g, name);
    if (!f.bee_held) return room.speak('bloom.net.empty');
    if (!near(room, at)) return room.speak('bloom.bee.far');
    if (!fl || !isOpen(g, name)) return room.speak('bloom.bee.dry');
    f.bee_pollen = fl;
    const a = toScreen(at.x, at.y, .8); room.burst(a.x, a.y, 16, FLOWER[fl].rgb);
    room.speak('bloom.bee.load');
  };
  return p;
}

// ---- the bud and its dais --------------------------------------------------------------------------------------------------------------
function dais() {
  return makeFlat({ id: 'bloom-dais', x: BUD.x, y: BUD.y, w: BUD.r * 2, d: BUD.r * 2, solid: true }, ctx => {
    const c = toScreen(BUD.x, BUD.y), t = toScreen(BUD.x, BUD.y, .22), rx = BUD.r * 100, ry = rx * .766;
    ctx.fillStyle = '#3c3a30'; ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, 7); ctx.fill();
    ctx.fillRect(c.x - rx, t.y, rx * 2, c.y - t.y); ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#54503e'; ctx.beginPath(); ctx.ellipse(t.x, t.y, rx, ry, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(210,200,150,.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(t.x, t.y, rx * .82, ry * .82, 0, 0, 7); ctx.stroke();
  });
}

function bud(st) {
  const base = () => toScreen(BUD.x, BUD.y, .22);
  const p = smallThing({
    id: 'bloom-bud', name: 'Great bud', x: BUD.x, y: BUD.y, z: .22, r: 70, sortY: BUD.y + .2, use: { x: BUD.x, y: BUD.y - BUD.r - .8 },
    onUse: room => {
      const g = room.game, n = pollen(g).length;
      room.speak(g.flags.bud_open ? 'bloom.bud.done' : n ? 'bloom.bud.closed' : 'bloom.bud.fresh');
    },
    onItem: (room, h) => {
      if (h.type === 'powers' && h.id === 'gust') { room.speak('bloom.gust.bud'); return true; }
      return false;
    },
    draw: (ctx, a, room) => {
      const g = room.game, f = g.flags, k = f.bud_open ? (st.openedAt == null ? 1 : ease((room.t - st.openedAt) / 2.4)) : 0, have = pollen(g);
      ctx.save(); ctx.translate(a.x, a.y);
      ctx.fillStyle = '#2f6a2a';                                                      // the sepals at the foot
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * 46, -8, 18, 40, d * .7, 0, 7); ctx.fill(); }
      const petals = [[-1, 0], [1, 0], [-.5, 1], [.5, 1], [0, 2]];
      for (const [side, layer] of petals) {                                           // shut: petals leaning together; open: splayed outward
        const lean = side * (22 + k * 52 + layer * 4), top = -120 - layer * 8 + k * 26;
        const gr = ctx.createLinearGradient(0, 0, 0, top); gr.addColorStop(0, '#3f8f4a'); gr.addColorStop(1, k > 0 ? '#ffb0c8' : '#7fcf8a');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(side * 8, 0); ctx.quadraticCurveTo(side * 44 + lean * .8, top * .45, lean, top); ctx.quadraticCurveTo(side * 14 + lean * .3, top * .6, side * -8, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(20,50,20,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      if (k > 0) {                                                                    // the young bloom inside
        ctx.globalAlpha = k; const gl = ctx.createRadialGradient(0, -96, 2, 0, -96, 60); gl.addColorStop(0, '#fff6d0'); gl.addColorStop(.5, '#ffd88a'); gl.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, -96, 60, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      }
      have.forEach((fl, i) => { ctx.fillStyle = FLOWER[fl].col; ctx.beginPath(); ctx.arc(-30 + i * 20, 14, 6, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.stroke(); });   // the pollen taken, in order
      ctx.restore();
    },
  });
  p.hit = (sx, sy) => { const a = base(); return ((sx - a.x) / 80) ** 2 + ((sy - a.y + 66) / 80) ** 2 < 1; };
  // the net swung at the bud lets the bee go over it, and its pollen (if it has any) is given
  p.onStruck = (room, action) => {
    if (action !== 'swing') return;
    const f = room.game.flags;
    if (!f.bee_held) return room.speak('bloom.net.empty');
    if (!near(room, BUD, BUD.r + 2.2)) return room.speak('bloom.bee.far');
    const fl = f.bee_pollen && now(f.bee_pollen); f.bee_held = false; f.bee_pollen = null;
    sayAll(room, ['bloom.bee.release', ...(fl ? deliver(room, fl, st) : ['bloom.bee.nothing'])]);
  };
  return p;
}

// ---- the sun from the high window, the always-dark alcove ------------------------------------------------------------------------------
function sunPool() {
  return makeFlat({ id: 'sun-pool', x: BED.Sunbed.x, y: BED.Sunbed.y, w: 3, d: 2.6 }, (ctx, p, room) => {
    const a = toScreen(p.x, p.y), open = room.game.flags.bud_open;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(a.x, a.y); ctx.scale(1, .766);
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 160); g.addColorStop(0, `rgba(255,240,190,${open ? .34 : .22})`); g.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 160, 0, 7); ctx.fill(); ctx.restore();
  });
}
function shadeAlcove() {
  return makeWallSpot({ id: 'shade-alcove', name: 'Alcove', lean: 0, x: BED.Shadebed.x, w: 2.4, h: 1.7, z0: 0,
    paint: (ctx, p) => {
      const { x, y, w, h } = p.rect; ctx.save(); arch(ctx, x, y, w, h); ctx.clip(); ctx.fillStyle = '#05050c'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(215,225,255,.8)'; for (let i = 0; i < 16; i++) ctx.fillRect(x + (i * 37 % 100) / 100 * w, y + (i * 53 % 46) / 100 * h, 2, 2); ctx.restore();
      ctx.strokeStyle = '#4a4a62'; ctx.lineWidth = 6; arch(ctx, x, y, w, h); ctx.stroke();
    } }, ROOM.d, ROOM.w, ROOM.wallH);
}

// ---- the channel, the sluice lever ----------------------------------------------------------------------------------------------------------
function channel(st) {
  return makeFlat({ id: 'bloom-channel', x: CHANNEL.x, y: (CHANNEL.y0 + CHANNEL.y1) / 2, w: CHANNEL.w, d: CHANNEL.y1 - CHANNEL.y0 }, (ctx, p, room) => {
    const f = room.game.flags, k = !f.sluice_open ? 0 : st.leverAt == null ? 1 : ease((room.t - st.leverAt) / 1.2);
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => toScreen(CHANNEL.x + sx * CHANNEL.w / 2, sy < 0 ? CHANNEL.y0 : CHANNEL.y1));
    const path = () => { ctx.beginPath(); q.forEach((a, i) => i ? ctx.lineTo(a.x, a.y) : ctx.moveTo(a.x, a.y)); ctx.closePath(); };
    ctx.fillStyle = '#2a2a38'; path(); ctx.fill();
    ctx.save(); path(); ctx.clip();
    if (k > 0) {
      const top = q[0], bot = q[3], len = (bot.y - top.y);
      ctx.globalAlpha = Math.min(1, k * 1.2); const gr = ctx.createLinearGradient(0, top.y, 0, bot.y); gr.addColorStop(0, '#6ab8e0'); gr.addColorStop(1, '#3a7ab0');
      ctx.fillStyle = gr; ctx.fillRect(q[0].x, top.y + len * (1 - k) , q[1].x - q[0].x, len * k);
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) { const yy = top.y + ((room.t * 40 + i * len / 6) % len); ctx.beginPath(); ctx.moveTo(q[0].x + 6, yy); ctx.lineTo(q[1].x - 6, yy + 3); ctx.stroke(); }
    } else { ctx.strokeStyle = 'rgba(10,10,20,.6)'; ctx.lineWidth = 1.5; for (const i of [.2, .5, .8]) { const a = toScreen(CHANNEL.x, CHANNEL.y0 + (CHANNEL.y1 - CHANNEL.y0) * i); ctx.beginPath(); ctx.moveTo(a.x - 20, a.y); ctx.lineTo(a.x + 8, a.y + 4); ctx.stroke(); }
      ctx.fillStyle = 'rgba(235,235,230,.55)'; for (let i = 0; i < 40; i++) { const a = toScreen(CHANNEL.x + ((i * 7 % 11) / 11 - .5) * CHANNEL.w * .8, CHANNEL.y0 + (CHANNEL.y1 - CHANNEL.y0) * (i / 40)); ctx.fillRect(a.x, a.y, 3, 2); } }
    ctx.restore();
    ctx.strokeStyle = 'rgba(200,200,215,.5)'; ctx.lineWidth = 2; path(); ctx.stroke();
  });
}
function lever(st) {
  const p = smallThing({
    id: 'sluice-lever', name: 'Sluice lever', x: LEVER.x, y: LEVER.y, z: 0, r: 34, sortY: LEVER.y, use: { x: LEVER.x - .9, y: LEVER.y - .5 },
    onUse: room => {
      const g = room.game, f = g.flags;
      f.sluice_open = !f.sluice_open; st.leverAt = room.t;
      const sb = flowerIn(g, 'Streambed'), pink = sb && suits(sb, 'Streambed', true);
      if (f.sluice_open) return sayAll(room, ['bloom.sluice.open', ...(pink ? ['bloom.sluice.lift'] : [])]);
      sayAll(room, ['bloom.sluice.shut', ...(pink ? ['bloom.sluice.droop'] : [])]);
    },
    draw: (ctx, a, room) => {
      const f = room.game.flags, k = f.sluice_open ? (st.leverAt == null ? 1 : ease((room.t - st.leverAt) / .6)) : st.leverAt == null ? 0 : 1 - ease((room.t - st.leverAt) / .6);
      ctx.fillStyle = '#3a3a4a'; ctx.beginPath(); ctx.ellipse(a.x, a.y, 20, 10, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y - 4); ctx.lineTo(a.x - 24 + k * 48, a.y - 44 + k * 6); ctx.stroke();
      ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.arc(a.x - 24 + k * 48, a.y - 44 + k * 6, 6, 0, 7); ctx.fill();
    },
  });
  return p;
}

// ---- the hive and its bees --------------------------------------------------------------------------------------------------------------
function hive() {
  const p = smallThing({
    id: 'bloom-hive', name: 'Hive', x: HIVE.x, y: HIVE.y, z: 0, r: 40, sortY: HIVE.y, use: { x: HIVE.x + 1.1, y: HIVE.y - .4 },
    onUse: room => room.speak('bloom.hive.look'),
    draw: (ctx, a) => {
      ctx.fillStyle = '#4a4034'; ctx.beginPath(); ctx.ellipse(a.x, a.y, 34, 16, 0, 0, 7); ctx.fill();                  // the stand
      const g = ctx.createLinearGradient(a.x - 30, 0, a.x + 30, 0); g.addColorStop(0, '#d0a24a'); g.addColorStop(1, '#8a6a2a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a.x - 28, a.y - 6); ctx.quadraticCurveTo(a.x - 26, a.y - 62, a.x, a.y - 66); ctx.quadraticCurveTo(a.x + 26, a.y - 62, a.x + 28, a.y - 6); ctx.fill();
      ctx.strokeStyle = 'rgba(60,40,10,.55)'; ctx.lineWidth = 2; for (const i of [1, 2, 3]) { ctx.beginPath(); ctx.ellipse(a.x, a.y - 8 - i * 14, 27 - i * 3, 6, 0, 0, Math.PI); ctx.stroke(); }
      ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.ellipse(a.x, a.y - 14, 7, 5, 0, 0, 7); ctx.fill();
    },
  });
  p.hit = (sx, sy) => { const a = toScreen(HIVE.x, HIVE.y); return Math.abs(sx - a.x) < 30 && sy > a.y - 68 && sy < a.y + 8; };
  p.onStruck = (room, action) => {                      // a net swung at the hive with a bee in it lets the bee go home
    if (action !== 'swing') return;
    const f = room.game.flags;
    if (!f.bee_held) return room.speak('bloom.net.empty');
    f.bee_held = false; f.bee_pollen = null; room.speak('bloom.bee.back');
  };
  return p;
}
// A bee on the warm stones by the hive: the bug tool's beetle, in yellow (placeholder). Netted, it is the one the net now holds.
const BEE_SPOTS = [{ x: .9, y: 3.3 }, { x: .6, y: 2.4 }, { x: .9, y: 5.8 }];       // on the stones round the hive, clear of the beds
function bee(i) {
  return makeBug({
    id: `bee-${i}`, name: 'Bee', kind: 'beetle', color: '#f2c230', z: .05, flee: .8, reach: 1.8, back: 5,
    spots: BEE_SPOTS.map((_, k) => BEE_SPOTS[(i + k) % 3]),
    onUse: room => room.speak('bloom.bee.look'),
    onShort: room => room.speak('bloom.bee.short'),
    onCatch: room => {
      const f = room.game.flags;
      if (f.bee_held) return room.speak('bloom.bee.have');
      f.bee_held = true; f.bee_pollen = null;
      room.speak('bloom.bee.caught');
    },
  });
}

// ---- the calendar relief -----------------------------------------------------------------------------------------------------------------
const MOTIF = [                                     // what is carved over each season's flower: thaw drops, the high sun, a falling leaf, a star of frost
  (c, x, y) => { c.fillStyle = '#9ac4d8'; for (const [dx, dy] of [[-8, 0], [0, 7], [8, 0]]) { c.beginPath(); c.ellipse(x + dx, y + dy, 3, 5, 0, 0, 7); c.fill(); } },
  (c, x, y) => { c.fillStyle = '#e8c860'; c.beginPath(); c.arc(x, y + 3, 7, 0, 7); c.fill(); c.strokeStyle = '#e8c860'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(x + Math.cos(a) * 10, y + 3 + Math.sin(a) * 10); c.lineTo(x + Math.cos(a) * 15, y + 3 + Math.sin(a) * 15); c.stroke(); } },
  (c, x, y) => { c.fillStyle = '#c8783a'; c.beginPath(); c.ellipse(x, y + 3, 10, 5, -.6, 0, 7); c.fill(); c.strokeStyle = '#6a3a1a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 8, y + 9); c.lineTo(x + 8, y - 3); c.stroke(); },
  (c, x, y) => { c.strokeStyle = '#d8e8f4'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(x + Math.cos(a) * 11, y + 3 + Math.sin(a) * 11); c.lineTo(x - Math.cos(a) * 11, y + 3 - Math.sin(a) * 11); c.stroke(); } },
];
function relief(st) {
  const X = 2.4, W = 3.4;
  return makeWallSpot({ id: 'calendar-relief', name: 'Calendar relief', lean: 0, x: X, w: W, h: 1.2, z0: .95, use: { x: X, y: ROOM.d - .8 },
    onUse: room => room.speak(room.game.flags.bud_open ? 'bloom.relief.named' : 'bloom.relief.look'),
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect, named = room.game.flags.bud_open, pw = w / 4;
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
      SEASONS.forEach((s, i) => {
        const px = x + i * pw + 3, cx = px + pw / 2 - 3, fl = ORDER[i];
        ctx.fillStyle = '#3c3c50'; ctx.fillRect(px, y + 3, pw - 6, h - 6);
        MOTIF[i](ctx, cx, y + 12);
        ctx.save(); ctx.beginPath(); ctx.rect(px, y + 3, pw - 6, h - 6); ctx.clip();
        drawFlower(ctx, fl, cx, y + h - 24, h * .55);
        ctx.restore();
        ctx.fillStyle = '#2c2c40'; ctx.fillRect(px + 4, y + h - 18, pw - 14, 12);                              // the plate: smooth, or with its name
        if (named) { ctx.fillStyle = '#e8d8a8'; ctx.font = '10px serif'; ctx.textAlign = 'center'; ctx.fillText(FLOWER[fl].name, cx, y + h - 9); }
        else { ctx.fillStyle = 'rgba(150,150,170,.25)'; for (let k = 0; k < 5; k++) ctx.fillRect(px + 6 + k * 9, y + h - 15, 6, 2); }
      });
      ctx.strokeStyle = 'rgba(200,200,215,.5)'; ctx.lineWidth = 2; ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
    },
  }, ROOM.d, ROOM.w, ROOM.wallH);
}
