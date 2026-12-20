// The Night Garden: the potting shed and its trellis, the washing line, the rose arch, the old well, the seed
// beds and the greenhouse. The same garden as in The Missing Moonstone. The vines, the well lid and the glowing
// rose all wait for Bloom, which the greenhouse teaches.
import { lining, liningHint } from './pickup.js';
import { makeSprite, stamp } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { taken } from './pieces.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 11.5, d: 6, wallH: 2.6, spawn: { x: 5.75, y: 0.9 } };
const WALL_H = 0.9;                                  // the garden wall is low: the night shows over it
const GATE = { x: 5.75, y: 0.32 };
const SHED = { x: 1.35, y: 5.2 }, WELL = { x: 6.0, y: 2.9 }, ARCH = { x: 5.15, y: 5.3 }, GREENHOUSE = { x: 9.55, y: 5.25 };

const WALL = {
  face(g, w, h) {
    const r = rng(51), top = h - WALL_H * PPU * COS;
    stonework(g, 0, top, w, h, r, 225);
    g.fillStyle = '#6a6788'; g.fillRect(0, top, w, 9);                       // coping stones
    g.fillStyle = '#9995b4'; g.fillRect(0, top, w, 2);
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, top + 9, w, 3);
    for (const [x, sx, n] of [[20, 45, 120], [w * .37, 40, 90], [w * .62, 55, 110], [w - 25, 45, 120]]) ivy(g, x, top + 16, sx, 26, n, r);
    const foot = g.createLinearGradient(0, h - 22, 0, h); foot.addColorStop(0, 'rgba(8,6,25,0)'); foot.addColorStop(1, 'rgba(8,6,25,.45)');
    g.fillStyle = foot; g.fillRect(0, h - 22, w, 22);
  },
  sideFace: hedges,
};

// Dewy grass, with stepping stones from the gate to the well and on to the shed and the greenhouse.
const LAWN = {
  paint(g, w, h) {
    const r = rng(52), at = (x, y) => [x * PPU, h * (1 - y / ROOM.d)], k = h / (ROOM.d * PPU);
    g.fillStyle = '#142b24'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {                                        // soft patches
      g.fillStyle = `hsla(${135 + r() * 45},${28 + r() * 18}%,${11 + r() * 13}%,.5)`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 40, 10 + r() * 18, 0, 0, 7); g.fill();
    }
    g.lineWidth = 1.5;
    for (let i = 0; i < 2600; i++) {                                       // blades
      const x = r() * w, y = r() * h;
      g.strokeStyle = `hsl(${120 + r() * 45},${30 + r() * 25}%,${17 + r() * 20}%)`;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y - 4 - r() * 5); g.stroke();
    }
    const path = (...pts) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / .48);
        for (let j = 0; j < n; j++) {
          const [x, y] = at(ax + (bx - ax) * j / n + r() * .12 - .06, ay + (by - ay) * j / n + r() * .12 - .06);
          const rx = 19 + r() * 7;
          g.fillStyle = 'rgba(5,10,18,.45)'; g.beginPath(); g.ellipse(x + 2, y + 3, rx, rx * .62 * k, 0, 0, 7); g.fill();
          g.fillStyle = `hsl(${225 + r() * 30},${10 + r() * 8}%,${28 + r() * 11}%)`; g.beginPath(); g.ellipse(x, y, rx, rx * .62 * k, 0, 0, 7); g.fill();
        }
      }
    };
    path([5.75, .75], [4.7, 1.9], [4.55, 3.4], [5.15, 4.7]);
    path([4.5, 3.7], [3.0, 4.2], [1.2, 4.2]);
    path([4.9, 4.4], [7.6, 4.0], [9.55, 4.4]);
    for (let i = 0; i < 150; i++) {                                        // moonflowers in the grass
      const x = r() * w, y = r() * h;
      g.fillStyle = r() > .7 ? 'rgba(255,236,170,.7)' : 'rgba(190,215,255,.6)';
      g.beginPath(); g.arc(x, y, 1 + r() * 1.6, 0, 7); g.fill();
    }
  },
};

// Night sky and hills, the trees past the wall and the school with its clock tower.
function backdrop(g) {
  const r = rng(53), ground = toScreen(0, ROOM.d, 0).y;
  nightSky(g, r, ground, 7.7);
  const x0 = toScreen(0, 0).x;
  for (let i = 0; i < 110; i++) {
    g.fillStyle = `hsl(${150 + r() * 30},30%,${8 + r() * 6}%)`;
    g.beginPath(); g.arc(x0 + r() * ROOM.w * PPU, ground - 36 - r() * 34, 10 + r() * 18, 0, 7); g.fill();
  }
  const tx = toScreen(4.0, 0).x;                        // the clock tower, one window lit
  g.fillStyle = '#1a1533'; g.fillRect(tx - 26, 62, 52, ground - 62);
  g.beginPath(); g.moveTo(tx - 34, 64); g.lineTo(tx, 14); g.lineTo(tx + 34, 64); g.fill();
  g.strokeStyle = 'rgba(150,140,200,.35)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = 'rgba(255,210,130,.85)'; g.beginPath(); g.arc(tx, 86, 10, 0, 7); g.fill();
  g.fillStyle = '#0f2019'; g.fillRect(x0 - 10, ground - 40, ROOM.w * PPU + 20, 44);
}

const has = (room, id) => room.game.mod.inventory.has(id);
const bloom = (h) => h.type === 'powers' && h.id === 'bloom';

function takeBucket(room) {
  room.game.flags.bucketTaken = true;
  room.game.mod.inventory.add('bucket');
  room.game.sound.play('select');
  room.speak('garden.bucket');
}

// Something Bloom wakes: `flag` remembers it, and `line` is said as it grows.
function grow(room, p, flag, line) {
  room.game.flags[flag] = true;
  room.game.sound.play('grow');
  room.burst(p.center.x, p.center.y, 70, '140,255,170');
  room.speak(line);
  return true;
}

// A sprite drawn exactly over its partner: both were rendered with the same frame.
const over = (ctx, sprite, p) => ctx.drawImage(sprite.dirs[0].img, p.rect.x, p.rect.y, p.rect.w, p.rect.h);

export const buildGarden = sprites => makeRoom(definition(sprites), () => {
  const props = [];

  const step = makeSprite({ id: 'gate-step', name: 'Garden gate', solid: false, ...GATE, w: 2.2, d: 0.6, h: 0.3,
    use: { x: GATE.x, y: 0.45 },
    onUse: (room) => { room.game.sound.play('gate'); room.game.travel('courtyard'); } }, sprites.gateStep);
  step.sortY = ROOM.d;                                // flat on the ground: anyone standing on it is drawn over it
  props.push(step);

  props.push(makeSprite({ id: 'shed', name: 'Potting shed', ...SHED, w: 1.95, d: 1.1, h: 1.9,
    use: { x: 1.2, y: 4.15 },
    onUse: (room) => {
      const f = room.game.flags;
      if (f.vinesGrown && !f.bucketTaken) return takeBucket(room);
      room.speak(f.bucketTaken ? 'garden.shed.after' : 'garden.shed');
    },
    overlay: (ctx, p, f, room) => {                   // the bucket, stranded up on the roof until the vines fetch it
      const g = room.game.flags;
      if (!g.vinesGrown && !g.bucketTaken) { const a = toScreen(SHED.x + .55, SHED.y - .5, 1.72); stamp(ctx, sprites.bucket, a.x, a.y, { turn: .2, shadow: .5 }); }
    } }, sprites.pottingShed));

  const hung = toScreen(3.2, 5.1, .55);                  // where the bucket hangs once the vines have fetched it
  let hanging = false;
  const trellis = makeSprite({ id: 'trellis', name: 'Trellis', x: 3.15, y: 5.45, w: 1.1, d: 0.35, h: 2.0,
    use: { x: 2.25, y: 4.7 },                          // to one side, so she doesn't hide the bucket
    onUse: (room) => {
      const f = room.game.flags;
      if (!f.vinesGrown) return room.speak('garden.trellis.bare');
      if (f.bucketTaken) return room.speak('garden.trellis.grown');
      takeBucket(room);
    },
    onItem: (room, h, p) => {
      if (room.game.flags.vinesGrown) return false;
      if (bloom(h)) return grow(room, p, 'vinesGrown', 'garden.trellis.bloom');
      if (h.id !== 'loosen') return false;
      room.speak('garden.vines.loosen');
      return true;
    },
    overlay: (ctx, p, f, room) => {
      const g = room.game.flags;
      hanging = !!g.vinesGrown && !g.bucketTaken;
      if (!g.vinesGrown) return;
      over(ctx, sprites.trellisVines, p);
      if (hanging) stamp(ctx, sprites.bucket, hung.x, hung.y, { turn: -.15, shadow: .4 });
    } }, sprites.trellis);
  const wood = trellis.hit;                               // the bucket is clickable too, not just the wood and leaves
  trellis.hit = (x, y) => wood(x, y) || (hanging && Math.hypot(x - hung.x, y - hung.y) < 30);
  props.push(trellis);

  const can = makeSprite({ id: 'watering-can', name: 'Watering can', solid: false, x: 2.75, y: 3.95, w: 0.7, d: 0.35, h: 0.45,
    use: { x: 2.75, y: 3.4 },
    onUse: (room) => {
      room.game.flags.canTaken = true;
      room.game.mod.inventory.add('wateringCan');
      room.game.sound.play('select');
      room.speak('garden.can');
    } }, sprites.wateringCan);
  const drawCan = can.draw, hitCan = can.hit;           // gone once picked up
  can.draw = (ctx, room) => { can.taken = !!room.game.flags.canTaken; if (!can.taken) drawCan(ctx, room); };
  can.hit = (sx, sy) => !can.taken && hitCan(sx, sy);
  props.push(can);

  props.push(makeSprite({ id: 'washing', name: 'Washing line', x: 1.9, y: 2.3, w: 2.1, d: 0.3, h: 1.45,
    use: { x: 2.0, y: 1.6 },
    onUse: (room) => room.speak('garden.washing') }, sprites.washingLine));

  props.push(lining(sprites, 'wool', { x: 3.3, y: 2.2 }, { x: 3.4, y: 1.5 }));
  props.push(lining(sprites, 'straw', { x: 7.6, y: 1.9 }, { x: 7.0, y: 1.7 }));

  props.push(makeSprite({ id: 'arch', name: 'Rose arch', ...ARCH, w: 1.7, d: 0.4, h: 2.3,
    use: { x: 5.3, y: 4.6 },
    onUse: (room) => room.speak(room.game.flags.fireflyGarden ? 'garden.arch.after' : 'garden.arch'),
    onItem: (room, h, p) => {
      if (room.game.flags.fireflyGarden || !bloom(h)) return false;
      return grow(room, p, 'fireflyGarden', 'garden.arch.bloom');
    },
    overlay: (ctx, p, f, room) => over(ctx, room.game.flags.fireflyGarden ? sprites.roseBloom : sprites.roseBud, p) }, sprites.roseArch));

  const well = makeSprite({ id: 'well', name: 'Well', ...WELL, w: 1.45, d: 1.15, h: 1.8,
    use: { x: WELL.x, y: 1.85 },
    onUse: (room) => {
      const f = room.game.flags;
      if (f.wellRope) return room.game.travel('well');
      room.speak(f.wellUnlocked ? 'garden.well.open' : f.wellUncovered ? 'garden.well.locked' : 'garden.well');
    },
    onItem: (room, h, p) => {
      const f = room.game.flags, key = h.type === 'inventory' && h.id === 'wellKey';
      if (f.wellRope) return false;
      if (f.wellUnlocked) return bloom(h) && grow(room, p, 'wellRope', 'garden.well.rope');
      if (!f.wellUncovered) {
        if (bloom(h)) return grow(room, p, 'wellUncovered', 'garden.well.bloom');
        if (key) { room.speak('garden.well'); return true; }
        if (h.id !== 'loosen') return false;
        room.speak('garden.vines.loosen');
        return true;
      }
      if (bloom(h)) { room.speak('garden.well.locked'); return true; }
      if (!key) return false;
      f.wellUnlocked = true;
      room.game.mod.inventory.remove('wellKey');
      room.game.sound.play('lock-open');
      room.speak('garden.well.unlock');
      return true;
    },
    overlay: (ctx, p, f, room) => {
      if (!room.game.flags.wellUncovered) over(ctx, sprites.wellVines, p);
      if (room.game.flags.wellRope) over(ctx, sprites.wellRope, p);
    } }, sprites.well);
  const lidded = well.draw;                             // unlocked, the same well with its lid set aside
  well.draw = (ctx, room) => {
    if (!room.game.flags.wellUnlocked) return lidded(ctx, room);
    over(ctx, sprites.wellOpen, well);
    if (room.game.flags.wellRope) over(ctx, sprites.wellRope, well);
  };
  props.push(well);

  props.push(makeSprite({ id: 'tree', name: 'Apple tree', x: 7.2, y: 5.4, w: 0.6, d: 0.5, h: 2.4,
    use: { x: 7.2, y: 4.6 },
    onUse: (room) => room.speak('garden.tree') }, sprites.gardenTree));

  props.push(makeSprite({ id: 'greenhouse', name: 'Greenhouse', ...GREENHOUSE, w: 2.9, d: 1.0, h: 2.4,
    use: { x: GREENHOUSE.x, y: 4.35 },
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('greenhouse'); } }, sprites.greenhouse));

  props.push(makeSprite({ id: 'beds', name: 'Seed beds', x: 9.3, y: 2.2, w: 2.4, d: 1.1, h: 0.4,
    use: { x: 8.9, y: 1.25 },
    onUse: (room) => room.speak('garden.beds') }, sprites.seedBeds));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 3.9, y: 1.5,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('garden'),
    hints: (room) => {
      const f = room.game.flags;
      if (liningHint(f, 'wool')) return liningHint(f, 'wool');
      if (liningHint(f, 'straw')) return liningHint(f, 'straw');
      if (f.replaySeen && !room.game.mod.powers.has('mend') && !(taken(f, 'greenhouse') && taken(f, 'well'))) return ['frog.garden.hunt'];
      if (!f.canTaken && !has(room, 'wateringCan')) return ['frog.garden.can'];
      if (!room.game.mod.powers.has('bloom')) return ['frog.garden.1', 'frog.garden.2'];
      if (!f.vinesGrown || !f.wellUncovered) return ['frog.garden.bloom'];
      if (!f.bucketTaken) return ['frog.garden.bucket'];
      if (f.wellRope) return [room.game.mod.powers.has('flow') ? 'frog.garden.done' : 'frog.garden.down'];
      if (f.wellUnlocked) return ['frog.garden.rope'];
      if (has(room, 'wellKey')) return ['frog.garden.key'];
      return ['frog.garden.done'];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-garden',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { courtyard: { x: GATE.x, y: 0.9, dir: 4 }, greenhouse: { x: GREENHOUSE.x, y: 4.35, dir: 0 }, well: { x: WELL.x + .7, y: 1.8, dir: 0 } },
    wallLook: WALL,
    floorLook: LAWN,
    backdrop,
    window: { x: 7.0 },                                    // moonlight on the lawn
    glows: [{ x: 1.82, y: 4.6, z: 1.13, r: 60 }, { x: 5.75, y: 5.05, z: 1.6, r: 45 }],
    lights: [{ x: 1.8, y: 4.3, z: 0.8, r: 210 }, { x: 3.2, y: 5.0, z: 1.0, r: 150 }, { x: 5.2, y: 4.9, z: 1.2, r: 210 }, { x: WELL.x, y: WELL.y, z: 0.8, r: 220 },
      { x: 9.5, y: 4.8, z: 0.9, r: 250 }, { x: 9.3, y: 2.2, z: 0.3, r: 170 }, { x: 1.9, y: 2.4, z: 0.8, r: 180 }, { x: GATE.x, y: 0.4, z: 0.2, r: 170 }],
    onArrive(room) {
      if (room.game.flags.seenGarden) return;
      room.game.flags.seenGarden = true;
      room.speak('garden.enter');
    },
  };
}
