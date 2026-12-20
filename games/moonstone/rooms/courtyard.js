// The Fountain Court, the middle of the school: the hallway behind the player, the kitchen, study and archive
// doors round the walls and the gate to the night garden. The same plan as the courtyard in The Missing Moonstone.
// Here too: the stone owl that turns moonlight onto the bench's hidden catch, and the sapphire fountain with
// Pip, a very small frog, caught in mid-leap until Kindle can warm them.
import { makeSprite, makeWallSpot, makeFlat, stamp } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { inWall } from '../../../engine/core/walldecor.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { PLACES, taken } from './pieces.js';
import { NestScene } from '../closeups/nest.js';
import { lined } from './pickup.js';
import { TOBIN, makeTobin, benchMemory } from './tobin.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 11, d: 5.2, wallH: 2.6, spawn: { x: 5.5, y: 0.9 } };
const KITCHEN = { x: 1.25, w: 1.5, h: 2.15 }, POTION = { x: 3.2, w: 1.45, h: 2.1 }, GATE = { x: 5.9, w: 2.1, h: 1.75 }, MUSIC = { x: 9.35, w: 1.65, h: 2.15 };
const LOW = [4.3, 7.5];                  // the stretch where the wall drops to waist height, with the gate in it
const LOW_H = 0.85;
const SCONCES = [2.22, 8.05];
const OWL = { x: 9.2, y: 3.1 }, BENCH = { x: 2.2, y: 3.3 };
const AIMED = 3;                         // the owl's quarter turn that faces the bench
const BATH = { x: 7.45, y: 4.15 }, FALLEN = { x: 7.3, y: 2.9 };     // the little bird's perch, and its old nest

// Moonlight through the owl's gem, bent onto one carving of the bench. Lies behind everything standing.
function beam(ctx, p, room) {
  if ((room.game.flags.owlTurn || 0) !== AIMED) return;
  const moon = { x: toScreen(6.9, 0).x + 14, y: 56 }, gem = toScreen(OWL.x - 0.27, OWL.y, 0.84), spot = toScreen(BENCH.x + 0.46, BENCH.y - 0.22, 0.24);
  const shimmer = 1 + Math.sin(room.t * 3) * .12;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const [a, b, col] of [[moon, gem, '255,244,200'], [gem, spot, '200,150,255']]) {
    for (const [width, alpha] of [[16, .09], [7, .2], [2, .55]]) {
      ctx.strokeStyle = `rgba(${col},${alpha * shimmer})`; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  const glow = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, 30);
  glow.addColorStop(0, `rgba(240,220,255,${.95 * shimmer})`); glow.addColorStop(1, 'rgba(180,120,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(spot.x - 30, spot.y - 30, 60, 60);
  ctx.restore();
}

// Once Flow has found it, a thread of water keeps running out of the sapphire.
function trickle(ctx, p, f, room) {
  if (!room.game.flags.coldWater) return;
  const lip = toScreen(FOUNTAIN.x + .42, FOUNTAIN.y - .98, .47), foot = toScreen(FOUNTAIN.x + .46, FOUNTAIN.y - 1.14, 0);
  ctx.save(); ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(110,185,255,.55)'; ctx.beginPath(); ctx.ellipse(foot.x + 2, foot.y + 1, 19, 7, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(220,240,255,.75)'; ctx.lineWidth = 1.5;
  const ring = (room.t * 1.3) % 1;                                        // ripples where it lands
  ctx.globalAlpha = 1 - ring; ctx.beginPath(); ctx.ellipse(foot.x, foot.y, 4 + ring * 17, 2 + ring * 6, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.moveTo(lip.x, lip.y - 3); ctx.quadraticCurveTo(foot.x + 4, lip.y, foot.x, foot.y);
  ctx.strokeStyle = '#5fb4ff'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = '#eaf7ff'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -room.t * 55; ctx.stroke();
  ctx.restore();
}

// A great blob of purple wax over the join of the archive doors, with its runs.
function waxSeal(ctx, p, room) {
  if (room.game.flags.archiveOpen) return;
  const { x, y } = p.center;
  ctx.save(); ctx.fillStyle = '#7a2fa0';
  for (const [dx, len] of [[-9, 22], [-2, 12], [6, 28], [11, 9]]) { ctx.beginPath(); ctx.roundRect(x + dx - 3, y, 6, len, 3); ctx.fill(); }
  ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 2 ? 15 : 19; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.fill();
  ctx.fillStyle = '#a24fd0'; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#e6bd55'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,235,255,.5)'; ctx.beginPath(); ctx.arc(x - 5, y - 6, 3, 0, 7); ctx.fill();
  ctx.restore();
}

// The school's own walls left and right, and the low garden wall between them.
const WALLS = {
  cap: '#5d5b78',
  face(g, w, h) {
    const r = rng(21), a = LOW[0] * PPU, b = LOW[1] * PPU, low = h - LOW_H * PPU * COS;
    stonework(g, 0, 0, a, h, r); stonework(g, b, 0, w, h, r); stonework(g, a, low, b, h, r, 225);
    for (const [x0, x1, y] of [[0, a, 0], [b, w, 0], [a, b, low]]) {         // coping stones
      g.fillStyle = '#6a6788'; g.fillRect(x0, y, x1 - x0, 9);
      g.fillStyle = '#9995b4'; g.fillRect(x0, y, x1 - x0, 2);
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x0, y + 9, x1 - x0, 3);
    }
    for (const x of [a, b]) { g.fillStyle = '#4b4868'; g.fillRect(x - 9, 0, 18, h); g.fillStyle = '#77739a'; g.fillRect(x - 9, 0, 3, h); }
    ivy(g, a + 6, 40, 26, 60, 150, r); ivy(g, b - 4, 20, 34, 34, 130, r); ivy(g, w - 10, 70, 30, 90, 160, r); ivy(g, 8, 20, 30, 50, 90, r);
    const foot = g.createLinearGradient(0, h - 26, 0, h); foot.addColorStop(0, 'rgba(8,6,25,0)'); foot.addColorStop(1, 'rgba(8,6,25,.45)');
    g.fillStyle = foot; g.fillRect(0, h - 26, a, 26); g.fillRect(b, h - 26, w - b, 26); g.fillRect(a, h - 26, b - a, 26);
  },
  sideFace: hedges,                        // tall clipped hedges close the court on both sides
};

// Stone flags, with a paler ring set round the fountain.
const PAVING = {
  paint(g, w, h) {
    const r = rng(14), row = 0.55 * h / ROOM.d;
    g.fillStyle = '#171624'; g.fillRect(0, 0, w, h);
    for (let y = 0, n = 0; y < h; y += row, n++) {
      for (let x = -r() * 60, len; x < w; x += len) {
        len = 50 + r() * 55;
        g.fillStyle = `hsl(${230 + r() * 25},${10 + r() * 8}%,${22 + r() * 9}%)`;
        g.beginPath(); g.roundRect(x + 1.5, y + 1.5, len - 3, row - 3, 6); g.fill();
        if (r() > .82) ivy(g, x + 2, y + row - 2, 9, 4, 8, r);
      }
    }
    const cx = FOUNTAIN.x * PPU, cy = h * (1 - FOUNTAIN.y / ROOM.d), k = h / (ROOM.d * PPU);
    g.lineWidth = 9; g.strokeStyle = 'rgba(190,185,215,.16)'; g.beginPath(); g.ellipse(cx, cy, 150, 150 * k, 0, 0, 7); g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(214,176,90,.35)'; g.beginPath(); g.ellipse(cx, cy, 162, 162 * k, 0, 0, 7); g.stroke();
  },
};
const FOUNTAIN = { x: 5.6, y: 2.6 };

// Night sky, moon, the hills beyond the garden and the school's roofs.
function backdrop(g) {
  const r = rng(8), wallTop = toScreen(0, ROOM.d, ROOM.wallH).y, ground = toScreen(0, ROOM.d, 0).y;
  nightSky(g, r, ground, 6.9);
  for (let i = 0; i < 40; i++) {                                    // the garden's trees, seen over the wall
    const x = toScreen(LOW[0], 0).x + r() * (LOW[1] - LOW[0]) * PPU, y = ground - 62 - r() * 22;
    g.fillStyle = `hsl(${150 + r() * 30},30%,${9 + r() * 6}%)`; g.beginPath(); g.arc(x, y, 9 + r() * 15, 0, 7); g.fill();
  }
  g.fillStyle = '#0f2019'; g.fillRect(toScreen(LOW[0], 0).x - 20, ground - 64, (LOW[1] - LOW[0]) * PPU + 40, 68);
  const roof = (x0, x1, peak, lit) => {
    const a = toScreen(x0, 0).x, b = toScreen(x1, 0).x;
    g.fillStyle = '#1a1533'; g.beginPath(); g.moveTo(a, wallTop + 2); g.lineTo((a + b) / 2, wallTop - peak); g.lineTo(b, wallTop + 2); g.fill();
    g.strokeStyle = 'rgba(150,140,200,.35)'; g.lineWidth = 2; g.stroke();
    if (lit) { g.fillStyle = 'rgba(255,200,110,.8)'; g.fillRect((a + b) / 2 - 5, wallTop - peak * .5, 10, 14); }
  };
  roof(-0.8, 1.9, 56, true); roof(1.5, 4.3, 38); roof(7.5, 10.2, 44); roof(9.6, 11.8, 60, true);
}

export const buildCourtyard = sprites => makeRoom(definition(sprites), () => {
  const props = [];
  const wall = (id, name, at, line) => makeWallSpot({ id, name, lean: 0, ...at, onUse: (room) => room.speak(line) }, ROOM.d, ROOM.w, ROOM.wallH);

  // the cook draws the bolt for someone who brings water; after that the door is simply open
  props.push(makeWallSpot({ id: 'kitchen-door', name: 'Kitchen door', lean: 0, ...KITCHEN,
    onUse: (room) => {
      const f = room.game.flags;
      if (f.kitchenOpen) { room.game.sound.play('door'); return room.game.travel('kitchen'); }
      if (!f.coldWater) return room.speak('court.kitchen');
      f.kitchenOpen = true;
      room.game.sound.play('door');
      room.speak('court.kitchen.open');
    } }, ROOM.d, ROOM.w, ROOM.wallH));
  // the study is up the stair behind it; the key comes rattling out of the boiler pipes
  props.push(makeWallSpot({ id: 'potion-door', name: 'Study door', lean: 0, ...POTION,
    onUse: (room) => {
      if (!room.game.flags.studyOpen) return room.speak('court.potion');
      room.game.sound.play('door');
      room.game.travel('study');
    },
    onItem: (room, h) => {
      if (h.type !== 'inventory' || h.id !== 'studyKey' || room.game.flags.studyOpen) return false;
      room.game.flags.studyOpen = true;
      room.game.mod.inventory.remove('studyKey');
      room.game.sound.play('lock-open');
      room.speak('court.potion.open');
      return true;
    } }, ROOM.d, ROOM.w, ROOM.wallH));
  props.push(makeWallSpot({ id: 'gate', name: 'Garden gate', lean: 0, ...GATE,
    onUse: (room) => { room.game.sound.play('gate'); room.game.travel('garden'); } }, ROOM.d, ROOM.w, ROOM.wallH));
  // sealed with wax until Kindle melts it; the Archive is behind it
  props.push(makeWallSpot({ id: 'music-door', name: 'Archive door', lean: 0, ...MUSIC,
    onUse: (room) => {
      if (!room.game.flags.archiveOpen) return room.speak('court.music');
      room.game.sound.play('door');
      room.game.travel('archive');
    },
    onItem: (room, h, p) => {
      if (h.type !== 'powers' || h.id !== 'kindle' || room.game.flags.archiveOpen) return false;
      room.game.flags.archiveOpen = true;
      room.game.sound.play('wax-melt');
      room.burst(p.center.x, p.center.y, 60, '200,120,255');
      room.speak('court.music.open');
      return true;
    },
    paint: waxSeal }, ROOM.d, ROOM.w, ROOM.wallH));

  // the way back is behind the player: its doorstep lies at the front of the court
  const step = makeSprite({ id: 'hall-step', name: 'Hallway door', solid: false, x: 5.5, y: 0.32, w: 1.9, d: 0.6, h: 0.1,
    use: { x: 5.5, y: 0.4 },
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('hallway'); } }, sprites.hallStep);
  step.sortY = ROOM.d;                                // flat on the ground: anyone standing on it is drawn over it
  props.push(step);

  props.push(makeFlat({ id: 'beam', name: 'Moonbeam', x: 5.5, y: 3.0, w: 1, d: 1 }, beam));

  props.push(makeSprite({ id: 'fountain', name: 'Fountain', ...FOUNTAIN, w: 2.1, d: 1.7, h: 1.75,
    use: { x: FOUNTAIN.x, y: 1.35 },
    onUse: (room) => {
      const f = room.game.flags;
      room.speak(f.pipThawed ? 'court.fountain.free' : f.coldWater ? 'court.fountain.after' : 'court.fountain');
    },
    onItem: (room, h, p) => {
      const g = room.game, bag = g.mod.inventory;
      if (h.type === 'inventory' && h.id === 'bucket') { room.speak('court.fountain.solid'); return true; }
      if (h.type === 'powers' && h.id === 'kindle' && !g.flags.pipThawed) {
        g.flags.pipThawed = true;
        g.sound.play('shatter');
        room.burst(p.center.x - 30, p.center.y, 60, '255,170,90');
        room.speak('court.pip.thaw');
        return true;
      }
      if (h.id !== 'flow') return false;
      if (g.flags.coldWater) { room.speak('court.fountain.after'); return true; }
      g.sound.play('pour');
      room.burst(p.center.x, p.center.y, 50, '150,210,255');
      if (!bag.has('bucket')) { room.speak('court.fountain.trickle'); return true; }
      bag.remove('bucket');
      bag.add('coldWater');
      g.flags.coldWater = true;
      room.speak('court.fountain.fill');
      return true;
    },
    overlay: (ctx, p, f, room) => {
      trickle(ctx, p, f, room);
      if (!room.game.flags.pipThawed) {                                  // caught mid-leap, as blue as the water
        const at = toScreen(FOUNTAIN.x - .52, FOUNTAIN.y - .7, .86);
        ctx.save();
        ctx.shadowColor = '#dff2ff'; ctx.shadowBlur = 10;                 // pale against the water
        ctx.filter = 'brightness(2.3) saturate(.9)';
        stamp(ctx, sprites.frogSapphire, at.x, at.y, { scale: .72, turn: -.35 });
        ctx.restore();
        ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.globalAlpha = .5 + .5 * Math.sin(room.t * 2.2);
        ctx.beginPath(); ctx.moveTo(at.x + 6, at.y - 14); ctx.lineTo(at.x + 16, at.y - 14); ctx.moveTo(at.x + 11, at.y - 19); ctx.lineTo(at.x + 11, at.y - 9); ctx.stroke();
        ctx.restore();
        return;
      }
      const at = toScreen(FOUNTAIN.x - 1.25, FOUNTAIN.y - .85, .1);      // out, and very pleased about it
      stamp(ctx, sprites.frog, at.x, at.y - Math.max(0, Math.sin(room.t * 2.6)) * 7, { scale: .55, shadow: .4 });
    } }, sprites.fountain));

  props.push(makeSprite({ id: 'bench', name: 'Bench', ...BENCH, w: 1.36, d: 0.5, h: 0.5,
    use: { x: BENCH.x + 1.05, y: 2.75 },
    onUse: (room) => {
      const f = room.game.flags;
      if (f.wellKeyTaken) return room.speak('court.bench.after');
      if ((f.owlTurn || 0) !== AIMED) return room.speak('court.bench');
      f.wellKeyTaken = true;
      room.game.mod.inventory.add('wellKey');
      room.game.sound.play('shelf-open');
      room.speak('court.bench.open');
    },
    onItem: (room, h) => {
      if (h.type !== 'powers' || h.id !== 'recall') return false;
      room.game.sound.play('recall');
      room.memory = room.t;                       // no words: the two of them are seen, and Tobin says who
      room.speak('tobin.memory');
      return true;
    },
    overlay: (ctx, p, f, room) => benchMemory(ctx, room, BENCH, sprites) }, sprites.stoneBench));

  // the mason's statue of themself, keeping an eye on the work
  props.push(makeTobin(sprites));

  const owl = makeSprite({ id: 'owl', name: 'Owl statue', ...OWL, w: 0.62, d: 0.62, h: 1.55,
    use: { x: 8.4, y: 2.8 },
    onUse: (room) => {
      const f = room.game.flags, first = f.owlTurn === undefined;
      f.owlTurn = ((f.owlTurn || 0) + 1) % 4;
      room.game.sound.play('stone-turn');
      if (first) return room.speak('court.owl');
      if (f.owlTurn === AIMED && !f.wellKeyTaken) room.speak('court.owl.lit');
    } }, sprites.gemStatue);
  owl.draw = (ctx, room) => ctx.drawImage(sprites.gemStatue.dirs[room.game.flags.owlTurn || 0].img, owl.rect.x, owl.rect.y, owl.rect.w, owl.rect.h);
  props.push(owl);

  // once Pennywhistle has asked for another egg, a little bird turns up, sitting on just the thing
  function atBird(room, p) {
    const f = room.game.flags;
    if (f.nestBuilt) return room.speak('court.bird.happy');
    if (!f.birdAsked) { f.birdAsked = true; room.game.sound.play('chirp'); return room.speak('court.bird.first'); }
    if (!lined(f)) return room.speak('court.bird.waiting');
    room.game.push(new NestScene(sprites), p.center);
  }
  const bath = makeSprite({ id: 'bird-bath', name: 'Bird bath', ...BATH, w: 0.8, d: 0.7, h: 1.2,
    use: { x: 7.3, y: 3.5 },
    onUse: (room, p) => room.game.flags.owlMet ? atBird(room, p) : room.speak('court.bath'),
    onItem: (room, h, p) => {
      if (h.type !== 'inventory' || h.id !== 'linings' || !room.game.flags.owlMet) return false;
      atBird(room, p);
      return true;
    },
    overlay: (ctx, p, f, room) => {
      const flags = room.game.flags;
      if (!flags.owlMet) return;
      const top = toScreen(BATH.x, BATH.y, .8), hop = Math.abs(Math.sin(room.t * (flags.nestBuilt ? 4 : 1.3))) * 3;
      if (flags.nestBuilt) stamp(ctx, sprites.newNest, top.x, top.y - 4);
      else stamp(ctx, sprites.moonPebble, top.x, top.y - 4, { shadow: .4 });
      const shiver = flags.nestBuilt ? 0 : Math.sin(room.t * 26) * 1.2;
      stamp(ctx, sprites.littleBird, top.x + shiver, top.y - 26 - hop, { shadow: .3 });
    } }, sprites.birdBath);
  props.push(bath);

  const fallen = makeSprite({ id: 'old-nest', name: 'Fallen nest', ...FALLEN, solid: false, w: 0.7, d: 0.4, h: 0.45,
    use: { x: 6.9, y: 2.3 },
    onUse: (room) => room.speak('court.oldnest') }, sprites.oldNest);
  const lying = fallen.draw, hitFallen = fallen.hit;
  fallen.draw = (ctx, room) => { const f = room.game.flags; fallen.gone = !f.owlMet || !!f.nestBuilt; if (!fallen.gone) lying(ctx, room); };
  fallen.gone = true;
  fallen.hit = (sx, sy) => !fallen.gone && hitFallen(sx, sy);
  props.push(fallen);

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 3.6, y: 1.6,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('courtyard'),
    hints: (room) => {
      const f = room.game.flags, bag = room.game.mod.inventory;
      if (f.owlMet && !f.nestBuilt) return [!f.birdAsked ? 'frog.court.bird' : lined(f) ? 'frog.court.nest' : 'frog.court.oldnest'];
      if (f.replaySeen && !room.game.mod.powers.has('mend')) return [PLACES.every(id => taken(f, id)) ? 'frog.hunt.back' : 'frog.court.hunt'];
      if (bag.has('studyKey')) return ['frog.court.study'];
      if (!room.game.mod.powers.has('bloom')) return ['frog.court.1', 'frog.court.2', 'frog.court.3'];
      if (!f.wellKeyTaken) return ['frog.court.owl'];
      if (room.game.mod.powers.has('kindle') && !f.archiveOpen) return ['frog.court.music', ...(f.pipThawed ? [] : ['frog.court.pip'])];
      if (room.game.mod.powers.has('kindle') && !f.pipThawed) return ['frog.court.pip'];
      if (f.coldWater && !room.game.mod.powers.has('kindle')) return ['frog.court.kitchen'];
      if (room.game.mod.powers.has('flow') && bag.has('bucket')) return ['frog.court.fill'];
      return ['frog.court.3'];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-courtyard',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { hallway: { x: 5.5, y: 0.9, dir: 4 }, kitchen: { x: 1.6, y: 4.3, dir: 0 }, garden: { x: GATE.x, y: 4.3, dir: 0 }, archive: { x: MUSIC.x, y: 4.3, dir: 0 }, study: { x: POTION.x, y: 4.3, dir: 0 } },
    onResume(room, result) {
      if (!result?.nest) return;
      const g = room.game;
      g.flags.nestBuilt = true;
      g.mod.inventory.remove('linings');
      g.mod.inventory.add('pebble');
      const c = room.props.find(p => p.id === 'bird-bath').center;
      room.burst(c.x, c.y, 60, '150,210,255');
      room.speak('court.bird.pebble');
    },
    wallLook: WALLS,
    floorLook: PAVING,
    backdrop,
    window: { x: 6.2 },                                    // moonlight on the paving
    decor: [inWall(sprites.doorKitchen, KITCHEN.x), inWall(sprites.doorStudy, POTION.x), inWall(sprites.gardenGate, GATE.x),
      inWall(sprites.doorArchive, MUSIC.x), ...SCONCES.map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
    glows: SCONCES.map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 80 })),
    lights: [{ x: 1.3, y: 4.4, z: 1.0, r: 190 }, { x: 3.2, y: 4.4, z: 1.0, r: 170 }, { x: 5.6, y: 2.6, z: 1.0, r: 260 },
      { x: 9.3, y: 4.2, z: 1.0, r: 200 }, { x: 5.5, y: 0.4, z: 0.2, r: 170 },
      { x: TOBIN.x, y: TOBIN.y, z: 1.0, r: 120 }],
    onArrive(room) {
      if (room.game.flags.seenCourtyard) return;
      room.game.flags.seenCourtyard = true;
      room.speak('court.enter');
    },
  };
}
