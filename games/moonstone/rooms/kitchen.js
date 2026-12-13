// The kitchen, off the Fountain Court: the cold range with Ember asleep in it, Cook Marigold half turned to ruby,
// and Willow's third nest, which was far too hot. The hatch by the pantry goes down to the Boiler Room.
import { makeSprite, makeFlat } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { KindleScene } from '../closeups/kindle.js';
import { NoteScene } from '../closeups/note.js';
import { PaperScene } from '../closeups/papers.js';
import { hide, huntHint } from './pieces.js';

const ROOM = { w: 10, d: 5.6, wallH: 2.6, spawn: { x: 5, y: 0.9 } };
const DOOR = { x: 5, y: 0.32 };
const STOVE = { x: 3.5, y: 4.95 }, COOK = { x: 5.9, y: 3.6 }, HATCH = { x: 8.6, y: 2.4 };
const RING = { x: 4.3, y: 3.9, rx: 0.55, ry: 0.4 };

// Warm plaster under dark beams, with a band of tiles where the splashes go.
const WALL = {
  face(g, w, h) {
    const r = rng(81), tiles = h - 0.95 * PPU * COS;
    g.fillStyle = '#6b4a42'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,220,180' : '30,12,10'},${r() * .07})`; g.beginPath(); g.ellipse(r() * w, r() * tiles, 3 + r() * 20, 2 + r() * 9, 0, 0, 7); g.fill(); }
    const size = 30;
    for (let y = tiles, row = 0; y < h; y += size, row++) for (let x = 0; x < w; x += size) {
      g.fillStyle = (row + Math.round(x / size)) % 2 ? `hsl(${196 + r() * 14},30%,${30 + r() * 7}%)` : `hsl(36,30%,${58 + r() * 8}%)`;
      g.fillRect(x + 1, y + 1, size - 2, size - 2);
    }
    g.fillStyle = '#3a2016';
    g.fillRect(0, 0, w, 16); g.fillRect(0, tiles - 7, w, 9);
    for (let x = 0; x < w; x += w / 5) g.fillRect(x - 7, 0, 14, tiles);
    g.fillRect(w - 14, 0, 14, tiles);
    g.fillStyle = 'rgba(255,220,170,.18)'; g.fillRect(0, tiles - 7, w, 2);
    const foot = g.createLinearGradient(0, h - 24, 0, h); foot.addColorStop(0, 'rgba(20,6,6,0)'); foot.addColorStop(1, 'rgba(20,6,6,.5)');
    g.fillStyle = foot; g.fillRect(0, h - 24, w, 24);
  },
  sideFace(g, quad) {                                                       // the same wall, seen edge on
    const r = rng(82), dado = 0.95 / ROOM.wallH;
    quad(0, 1, 0, 1, '#4e342f');
    for (let row = 0; row < 3; row++) for (let s = 0, i = 0; s < .99; s += .055, i++)
      quad(s + .003, Math.min(1, s + .052), row * dado / 3 + .006, (row + 1) * dado / 3, (row + i) % 2 ? `hsl(203,30%,${22 + r() * 6}%)` : `hsl(36,24%,${42 + r() * 8}%)`);
    quad(0, 1, dado, dado + .03, '#2a1610');
    quad(0, 1, .95, 1, '#2a1610');
    for (const s of [0, .5, .975]) quad(s, s + .025, dado, 1, '#2a1610');
  },
  cap: '#8a6450',
};

// Terracotta flags, with the round black scorch by the oven door.
const FLOOR = {
  paint(g, w, h) {
    const r = rng(83), k = h / (ROOM.d * PPU), size = 0.66 * PPU;
    g.fillStyle = '#2b140e'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += size * k, row++) for (let x = -(row % 2) * size / 2; x < w; x += size) {
      g.fillStyle = `hsl(${13 + r() * 10},${38 + r() * 12}%,${25 + r() * 9}%)`;
      g.beginPath(); g.roundRect(x + 2, y + 2, size - 4, size * k - 4, 5); g.fill();
      g.fillStyle = 'rgba(255,210,170,.08)'; g.fillRect(x + 5, y + 4, size - 10, 2);
    }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,236,200,${r() * .12})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 4, 1 + r() * 2, 0, 0, 7); g.fill(); }   // flour
    const cx = RING.x * PPU, cy = h * (1 - RING.y / ROOM.d), rx = RING.rx * PPU, ry = RING.ry * PPU * k;
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
    const soot = g.createRadialGradient(0, 0, rx * .45, 0, 0, rx * 1.3);
    soot.addColorStop(0, 'rgba(15,6,4,.15)'); soot.addColorStop(.5, 'rgba(12,4,2,.85)'); soot.addColorStop(1, 'rgba(12,4,2,0)');
    g.fillStyle = soot; g.fillRect(-rx * 1.4, -rx * 1.4, rx * 2.8, rx * 2.8);
    g.restore();
    for (let i = 0; i < 40; i++) {
      const a = r() * 6.28, d = .7 + r() * .35;
      g.fillStyle = `rgba(255,${90 + r() * 80},30,${.2 + r() * .4})`; g.fillRect(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 2, 2);
    }
  },
};

const has = (room, id) => room.game.mod.inventory.has(id);
const knows = (room) => room.game.mod.powers.has('kindle');

// Both things are in the pot: tell the player what the card said to do next.
function added(room, flag, item, line) {
  const f = room.game.flags;
  f[flag] = true;
  room.game.mod.inventory.remove(item);
  room.game.sound.play('pour');
  room.speak(f.stoveSage && f.stoveWater ? 'kitchen.stove.stirready' : line);
}

export const buildKitchen = sprites => makeRoom(definition(sprites), () => {
  const props = [];

  const step = makeSprite({ id: 'court-door', name: 'Door to the court', solid: false, ...DOOR, w: 1.9, d: 0.6, h: 0.1,
    use: { x: DOOR.x, y: 0.45 },
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('courtyard'); } }, sprites.hallStep);
  step.sortY = ROOM.d;                                // flat on the ground: anyone standing on it is drawn over it
  props.push(step);

  // the scorch is painted on the floor; this is only its place to click
  const ring = makeFlat({ id: 'ring', name: 'Scorch ring', x: RING.x, y: RING.y, w: RING.rx * 2, d: RING.ry * 2,
    use: { x: RING.x, y: 3.0 },
    onUse: (room) => room.speak('kitchen.ring') }, () => {});
  ring.hit = (sx, sy) => ((sx - ring.rect.x) / ring.rect.w * 2 - 1) ** 2 + ((sy - ring.rect.y) / ring.rect.h * 2 - 1) ** 2 < 1.2;
  ring.sortY = ROOM.d;
  props.push(ring);
  props.push(hide(sprites, ring, { place: 'kitchen', spot: { x: 3.7, y: 3.85, z: .12 }, use: { x: 3.4, y: 3.2 } }));

  const stove = makeSprite({ id: 'stove', name: 'Stove', ...STOVE, w: 1.7, d: 0.75, h: 1.95,
    use: { x: 3.2, y: 4.0 },
    onUse: (room) => {
      const f = room.game.flags;
      if (f.stoveLit) return room.speak('kitchen.ember.lit');
      if (f.stoveSage && f.stoveWater) {
        f.stoveLit = true;
        room.game.sound.play('stove-light');
        room.burst(stove.center.x - 34, stove.center.y + 40, 70, '255,150,60');
        return room.speakAll('kitchen.stove.lights', 'kitchen.ember.egg', 'kitchen.ember.forgot');
      }
      room.speak(f.stoveSage ? 'kitchen.stove.needwater' : f.stoveWater ? 'kitchen.stove.needsage' : 'kitchen.stove.cold');
    },
    onItem: (room, h) => {
      if (h.type !== 'inventory') return false;
      if (h.id === 'recipeCard') { room.game.push(new PaperScene({ line: 'library.recipe' }), stove.center); return true; }
      if (room.game.flags.stoveLit) return false;
      if (h.id === 'sage') { added(room, 'stoveSage', 'sage', 'kitchen.stove.sage'); return true; }
      if (h.id === 'coldWater') { added(room, 'stoveWater', 'coldWater', 'kitchen.stove.water'); return true; }
      return false;
    } }, sprites.stove);
  const cold = stove.draw;
  stove.draw = (ctx, room) => {
    if (!room.game.flags.stoveLit) return cold(ctx, room);
    ctx.drawImage(sprites.stoveLit.dirs[0].img, stove.rect.x, stove.rect.y, stove.rect.w, stove.rect.h);
  };
  props.push(stove);

  props.push(makeSprite({ id: 'cook', name: 'Cook Marigold', ...COOK, w: 0.8, d: 0.6, h: 1.6,
    use: { x: 6.0, y: 2.7 },
    onUse: (room, p) => {
      if (!room.game.flags.stoveLit) return room.speak('kitchen.cook.cold');
      if (!knows(room)) return room.game.push(new KindleScene(sprites.cook), p.center);
      room.speak(room.game.flags.cinnamonGiven ? 'kitchen.cook.thanked' : 'kitchen.cook.after');
    },
    onItem: (room, h) => {
      if (h.type !== 'inventory' || h.id !== 'cinnamon' || !knows(room)) return false;
      room.game.mod.inventory.remove('cinnamon');
      room.game.flags.cinnamonGiven = true;
      room.game.sound.play('select');
      room.speakAll('kitchen.cook.cinnamon', 'kitchen.cook.egg');
      return true;
    } }, sprites.cook));

  props.push(makeSprite({ id: 'table', name: 'Work table', x: 2.2, y: 2.1, w: 1.7, d: 0.85, h: 1.02,
    use: { x: 3.4, y: 2.0 },
    onUse: (room) => room.speak('kitchen.table') }, sprites.workTable));

  props.push(makeSprite({ id: 'note', name: 'Note', x: 1.4, y: 4.3, w: 0.5, d: 0.45, h: 0.55,
    use: { x: 2.0, y: 3.7 },
    onUse: (room, p) => {
      room.game.flags.ovenNoteRead = true;
      room.game.push(new NoteScene('kitchen.note'), p.center);
    } }, sprites.stoolNote));

  props.push(makeSprite({ id: 'spices', name: 'Spice shelf', x: 7.2, y: 5.25, w: 1.1, d: 0.4, h: 1.25,
    use: { x: 7.2, y: 4.4 },
    onUse: (room) => room.speak('kitchen.spices') }, sprites.spiceShelf));

  props.push(makeSprite({ id: 'sacks', name: 'Sacks and apples', x: 9.0, y: 4.8, w: 1.4, d: 0.7, h: 0.65,
    use: { x: 8.5, y: 4.0 },
    onUse: (room) => room.speak('kitchen.sacks') }, sprites.barrelsAndSacks));

  props.push(makeSprite({ id: 'hatch', name: 'Cellar hatch', ...HATCH, w: 1.25, d: 1.0, h: 0.75,
    use: { x: 7.6, y: 2.2 },
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('boiler'); } }, sprites.pantryHatch));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 4.0, y: 1.6,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    hints: (room) => {
      const f = room.game.flags;
      if (huntHint(f, 'kitchen')) return huntHint(f, 'kitchen');
      if (has(room, 'cinnamon')) return ['frog.kitchen.cinnamon'];
      if (knows(room)) return [f.boilerLit ? 'frog.kitchen.done' : 'frog.kitchen.down'];
      if (f.stoveLit) return ['frog.kitchen.cook'];
      if (f.stoveSage && f.stoveWater) return ['frog.kitchen.stir'];
      if (!f.stoveSage && !has(room, 'sage')) return ['frog.kitchen.sage'];
      if (!f.stoveWater && !has(room, 'coldWater')) return ['frog.kitchen.water'];
      return ['frog.kitchen.stove'];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-kitchen',
    player: sprites.juniper,
    entries: { courtyard: { x: DOOR.x, y: 0.9, dir: 4 }, boiler: { x: 7.6, y: 2.2, dir: 6 } },
    wallLook: WALL,
    floorLook: FLOOR,
    decor: [{ sprite: sprites.potRack, x: 1.9, z0: 1.3 }, { sprite: sprites.hangingHerbs, x: 5.6, z0: 1.45 },
      ...[0.35, 8.3].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
    glows: [0.35, 8.3].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 85 })),
    lights: [{ x: STOVE.x, y: 4.4, z: 0.7, r: 270 }, { x: COOK.x, y: 3.4, z: 1.0, r: 240 }, { x: 2.2, y: 2.2, z: 0.9, r: 210 },
      { x: 1.4, y: 4.2, z: 0.5, r: 160 }, { x: 8.0, y: 4.8, z: 1.0, r: 210 }, { x: HATCH.x, y: HATCH.y, z: 0.4, r: 170 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 170 }],
    onArrive(room) {
      const f = room.game.flags;
      if (f.paintingThawed && !f.emberRemembered) {                     // the painting has jogged Ember's memory
        f.emberRemembered = true;
        return room.speakAll('kitchen.ember.remember', 'kitchen.cook.mum');
      }
      if (f.seenKitchen) return;
      f.seenKitchen = true;
      room.speak('kitchen.enter');
    },
    onResume(room, result) {
      if (!result?.kindle) return;
      const c = room.props.find(p => p.id === 'cook').center;
      room.burst(c.x, c.y, 80, '255,120,90');
      room.speakAll('kitchen.learned', 'kitchen.cook.fire');
    },
  };
}
