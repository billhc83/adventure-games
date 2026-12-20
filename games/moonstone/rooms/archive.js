// The Archive, behind the archive doors off the Fountain Court: the Librarian at their desk, two cabinets sealed with wax, Willow's fourth
// nest (far too dusty) with a footprint beside it, and the Recall pedestal that the matching slipper wakes.
import { makeSprite, makeFlat, stamp } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { RecallScene } from '../closeups/recall.js';
import { NoteScene } from '../closeups/note.js';
import { hide, huntHint } from './pieces.js';
import { makeLibrarian, makeRegister, greet } from './librarian.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 9.5, d: 5.6, wallH: 2.6, spawn: { x: 4.6, y: 0.9 } };
const DOOR = { x: 4.6, y: 0.32 };
const SHELF = { x: 2.0, y: 3.2 }, PRINT = { x: 2.3, y: 2.0 }, PEDESTAL = { x: 6.2, y: 2.6 };

// Faded plum paper with gilt music staves, grey with dust near the top.
const WALL = {
  face(g, w, h) {
    const r = rng(91), dado = h - 0.8 * PPU * COS;
    g.fillStyle = '#453456'; g.fillRect(0, 0, w, h);
    for (let y = 26; y < dado - 20; y += 52) {
      g.fillStyle = 'rgba(214,176,90,.2)';
      for (let i = 0; i < 3; i++) g.fillRect(0, y + i * 6, w, 1);
      for (let x = 20 + r() * 40; x < w; x += 46 + r() * 50) {
        const at = y + Math.floor(r() * 5) * 3;
        g.beginPath(); g.ellipse(x, at, 4.5, 3.2, -.4, 0, 7); g.fill(); g.fillRect(x + 3, at - 17, 1.6, 17);
      }
    }
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(220,210,200,${r() * .06})`; g.beginPath(); g.ellipse(r() * w, r() * r() * h, 2 + r() * 14, 1 + r() * 5, 0, 0, 7); g.fill(); }
    g.fillStyle = '#2c1a14'; g.fillRect(0, dado, w, h - dado);
    for (let x = 0; x < w; x += 44) { g.fillStyle = 'rgba(255,220,180,.09)'; g.fillRect(x + 6, dado + 12, 32, h - dado - 22); }
    g.fillStyle = '#4a2c1c'; g.fillRect(0, dado - 6, w, 9); g.fillRect(0, 0, w, 12);
    g.strokeStyle = 'rgba(225,225,235,.35)'; g.lineWidth = 1;                // cobwebs in the corners
    for (const [x, s] of [[0, 1], [w, -1]]) {
      for (let a = 0; a <= 4; a++) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + s * Math.cos(a * Math.PI / 8) * 80, Math.sin(a * Math.PI / 8) * 80); g.stroke(); }
      for (const d of [28, 50, 70]) { g.beginPath(); g.arc(x, 0, d, s > 0 ? 0 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI); g.stroke(); }
    }
  },
  sideFace(g, quad) {                                                       // the same wall, seen edge on
    const dado = 0.8 / ROOM.wallH;
    quad(0, 1, 0, 1, '#32253f');
    quad(0, 1, 0, dado, '#21130f');
    quad(0, 1, dado, dado + .03, '#38210f');
    quad(0, 1, .96, 1, '#38210f');
  },
  cap: '#6a5478',
};

// Old boards under a skin of dust.
const FLOOR = {
  paint(g, w, h) {
    const r = rng(92), row = 0.34 * h / ROOM.d;
    g.fillStyle = '#1c1210'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += row) {
      for (let x = -r() * 90, len; x < w; x += len) {
        len = 90 + r() * 130;
        g.fillStyle = `hsl(${20 + r() * 10},${20 + r() * 8}%,${20 + r() * 8}%)`;
        g.fillRect(x + 1, y + 1, len - 2, row - 2);
      }
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(215,205,190,${r() * .11})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 16, 1 + r() * 7, 0, 0, 7); g.fill(); }
  },
};

const has = (room, id) => room.game.mod.inventory.has(id);
const knows = (room) => room.game.mod.powers.has('recall');

// One soft-soled footprint lying on the floor.
function sole(ctx, x, y, turn, fill) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .7); ctx.rotate(turn); ctx.fillStyle = fill;
  ctx.beginPath(); ctx.ellipse(10, 0, 16, 11, 0, 0, 7); ctx.ellipse(-14, 0, 10, 9, 0, 0, 7); ctx.fill();
  ctx.restore();
}

// The print by the dusty shelf; once the slipper is in it, ghostly ones walk from it to the pedestal.
const footprints = sprites => (ctx, p, room) => {
  const at = toScreen(PRINT.x, PRINT.y);
  if (!room.game.flags.slipperMatched) {
    ctx.save(); ctx.strokeStyle = 'rgba(230,220,205,.4)'; ctx.lineWidth = 2;
    sole(ctx, at.x, at.y, -.2, 'rgba(10,4,3,.6)');
    ctx.beginPath(); ctx.ellipse(at.x, at.y, 33, 15, -.1, 0, 7); ctx.setLineDash([2, 6]); ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const t = (i + 1) / 7.6, step = toScreen(PRINT.x + (PEDESTAL.x - .2 - PRINT.x) * t, PRINT.y - Math.sin(t * Math.PI) * .75 + (PEDESTAL.y - .55 - PRINT.y) * t + (i % 2 ? .13 : -.13));
    sole(ctx, step.x, step.y, Math.cos(t * Math.PI) * .45, `rgba(190,140,255,${.34 + .26 * Math.sin(room.t * 3 - i * .8)})`);
  }
  ctx.restore();
  stamp(ctx, sprites.slipper, at.x, at.y - 3, { shadow: .5 });
};

// A sealed cabinet: Kindle melts the wax, then whatever is on the shelf can be taken.
function cabinet(sprites, { id, name, x, item, itemSprite, scale }) {
  const opened = `${id}Open`, taken = `${id}Taken`;
  const prop = makeSprite({ id, name, x, y: 5.15, w: 1.25, d: 0.55, h: 1.75,
    use: { x, y: 4.3 },
    onUse: (room) => {
      const f = room.game.flags;
      if (!f[opened]) return room.speak('archive.cabinet.sealed');
      if (f[taken]) return room.speak('archive.cabinet.empty');
      f[taken] = true;
      room.game.mod.inventory.add(item);
      room.game.sound.play('select');
      room.speak(`archive.cabinet.${item}`);
    },
    onItem: (room, h, p) => {
      if (h.type !== 'powers' || h.id !== 'kindle' || room.game.flags[opened]) return false;
      room.game.flags[opened] = true;
      room.game.sound.play('wax-melt');
      room.burst(p.center.x, p.center.y, 60, '200,120,255');
      room.speak('archive.cabinet.melt');
      return true;
    } }, sprites.sealedCabinet);
  const shut = prop.draw;
  prop.draw = (ctx, room) => {
    if (!room.game.flags[opened]) return shut(ctx, room);
    ctx.drawImage(sprites.cabinetOpen.dirs[0].img, prop.rect.x, prop.rect.y, prop.rect.w, prop.rect.h);
    if (room.game.flags[taken]) return;
    const at = toScreen(x, 5.11, .93);
    stamp(ctx, itemSprite, at.x, at.y, { scale, shadow: .4 });
  };
  return prop;
}

export const buildArchive = sprites => makeRoom(definition(sprites), () => {
  const props = [];

  const step = makeSprite({ id: 'court-door', name: 'Door to the court', solid: false, ...DOOR, w: 1.9, d: 0.6, h: 0.1,
    use: { x: DOOR.x, y: 0.45 },
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('courtyard'); } }, sprites.hallStep);
  step.sortY = ROOM.d;                                // flat on the ground: anyone standing on it is drawn over it
  props.push(step);

  // the print is drawn here rather than on the floor, because the slipper goes into it
  const print = makeFlat({ id: 'print', name: 'Footprint', x: PRINT.x, y: PRINT.y, w: 0.8, d: 0.55,
    use: { x: PRINT.x, y: 1.3 },
    onUse: (room) => room.speak(room.game.flags.slipperMatched ? 'archive.print.after' : 'archive.print'),
    onItem: (room, h, p) => match(room, h, p) }, footprints(sprites));
  print.hit = (sx, sy) => ((sx - print.rect.x) / print.rect.w * 2 - 1) ** 2 + ((sy - print.rect.y) / print.rect.h * 2 - 1) ** 2 < 1.2;
  print.sortY = ROOM.d;
  props.push(print);

  function match(room, h) {
    if (h.type !== 'inventory' || h.id !== 'slipper') return false;
    room.game.flags.slipperMatched = true;
    room.game.mod.inventory.remove('slipper');
    room.game.sound.play('recall');
    const at = toScreen(PEDESTAL.x, PEDESTAL.y, 1.0);
    room.burst(at.x, at.y, 70, '200,140,255');
    room.speak('archive.print.match');
    return true;
  }

  props.push(makeSprite({ id: 'dust-shelf', name: 'Dusty shelf', ...SHELF, w: 1.55, d: 0.65, h: 0.75,
    use: { x: 3.3, y: 2.6 },
    onUse: (room) => room.speak(room.game.flags.slipperMatched ? 'archive.shelf.after' : 'archive.shelf'),
    onItem: (room, h, p) => match(room, h, p) }, sprites.dustShelf));
  const shelf = props[props.length - 1];
  props.push(hide(sprites, shelf, { place: 'archive', spot: { x: SHELF.x, y: 2.95, z: .85 }, use: { x: 3.3, y: 2.6 },
    found: (ctx, room, age) => {                                   // her ghost, putting it there
      if (age > 4) return;
      const at = toScreen(SHELF.x + 1.0, SHELF.y - .2, .9);
      stamp(ctx, sprites.willow, at.x, at.y, { alpha: .6 * Math.min(1, age * 2, 4 - age) });
    } }));

  props.push(cabinet(sprites, { id: 'cabinet-left', name: 'Cabinet', x: 1.0, item: 'spectacles', itemSprite: sprites.spectacles, scale: 1.25 }));
  props.push(cabinet(sprites, { id: 'cabinet-right', name: 'Cabinet', x: 8.4, item: 'cinnamon', itemSprite: sprites.cinnamonJar, scale: 1.25 }));

  for (const [id, x, sprite] of [['shelves-left', 2.75, sprites.libraryShelf], ['shelves-right', 6.6, sprites.bookshelf]]) {
    props.push(makeSprite({ id, name: 'Bookshelves', x, y: 5.2, w: 1.55, d: 0.5, h: 2.0,
      use: { x, y: 4.35 },
      onUse: (room) => room.speak('archive.books') }, sprite));
  }

  props.push(makeLibrarian(sprites));
  props.push(makeSprite({ id: 'desk', name: 'Desk', x: 4.65, y: 3.6, w: 1.4, d: 0.75, h: 1.0,
    use: { x: 4.65, y: 2.7 },
    onUse: (room, p) => room.game.push(new NoteScene('archive.scrap.damp'), p.center),
    overlay: (ctx) => { const at = toScreen(4.4, 3.35, .86); stamp(ctx, sprites.deskNote, at.x, at.y, { turn: -.2, shadow: .4 }); } }, sprites.readingDesk));
  props.push(makeRegister(sprites, props[props.length - 1]));

  props.push(makeSprite({ id: 'records', name: 'Record boxes', x: 8.55, y: 2.0, w: 1.15, d: 0.5, h: 0.85,
    use: { x: 7.6, y: 1.8 },
    onUse: (room, p) => { room.game.flags.coldScrapRead = true; room.game.push(new NoteScene('archive.scrap.cold'), p.center); },
    overlay: (ctx) => { const at = toScreen(8.32, 1.82, .86); stamp(ctx, sprites.noteLadder, at.x, at.y, { turn: .25, shadow: .4 }); } }, sprites.recordStacks));

  const pedestal = makeSprite({ id: 'pedestal', name: 'Pedestal', ...PEDESTAL, w: 0.75, d: 0.6, h: 1.3,
    use: { x: PEDESTAL.x, y: 1.75 },
    onUse: (room, p) => {
      if (!room.game.flags.slipperMatched) return room.speak('archive.pedestal.dim');
      if (!knows(room)) return room.game.push(new RecallScene(), p.center);
      room.speak('archive.pedestal.after');
    } }, sprites.recallPedestal);
  const asleep = pedestal.draw;
  pedestal.draw = (ctx, room) => {
    if (!room.game.flags.slipperMatched) return asleep(ctx, room);
    ctx.drawImage(sprites.recallPedestalLit.dirs[0].img, pedestal.rect.x, pedestal.rect.y, pedestal.rect.w, pedestal.rect.h);
    const at = toScreen(PEDESTAL.x, PEDESTAL.y, 1.2), r = 46 + Math.sin(room.t * 2.4) * 5;
    const glow = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, r);
    glow.addColorStop(0, 'rgba(200,140,255,.4)'); glow.addColorStop(1, 'rgba(200,140,255,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow; ctx.fillRect(at.x - r, at.y - r, r * 2, r * 2); ctx.restore();
  };
  props.push(pedestal);

  props.push(makeSprite({ id: 'candles', name: 'Candle stand', x: 7.35, y: 3.5, w: 0.5, d: 0.45, h: 1.3,
    use: { x: 7.3, y: 2.7 },
    onUse: (room) => room.speak('archive.candles') }, sprites.candleStand));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 3.6, y: 1.4,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('archive'),
    hints: (room) => {
      const f = room.game.flags, hints = [];
      if (huntHint(f, 'archive')) return huntHint(f, 'archive');
      if (!f.slipperMatched) hints.push(has(room, 'slipper') ? 'frog.archive.print' : 'frog.archive.slipper');
      else if (!knows(room)) hints.push('frog.archive.pedestal');
      if (!f['cabinet-leftTaken'] || !f['cabinet-rightTaken']) hints.push('frog.archive.cabinet');
      return hints.length ? hints : ['frog.archive.done'];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-archive',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { courtyard: { x: DOOR.x, y: 0.9, dir: 4 } },
    wallLook: WALL,
    floorLook: FLOOR,
    decor: [0.3, 9.2].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 })),
    glows: [0.3, 9.2].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 80 })),
    lights: [{ x: 1.2, y: 4.6, z: 1.0, r: 220 }, { x: 4.65, y: 4.0, z: 1.0, r: 250 }, { x: 8.2, y: 4.6, z: 1.0, r: 220 },
      { x: SHELF.x, y: 2.6, z: 0.4, r: 230 }, { x: PEDESTAL.x, y: PEDESTAL.y, z: 1.0, r: 240 }, { x: 8.3, y: 1.9, z: 0.6, r: 170 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 170 }],
    onArrive(room) {
      if (room.game.flags.seenArchive) return;
      room.game.flags.seenArchive = true;
      greet(room, 'archive.enter');
    },
    onResume(room, result) {
      if (!result?.recall) return;
      const c = room.props.find(p => p.id === 'pedestal').center;
      room.burst(c.x, c.y, 80, '200,140,255');
      room.speak('archive.learned');
    },
  };
}
