// The Boiler Room, under the kitchen: fill the boiler with Flow, light it with Kindle, then set the gauges so the
// steam warms the Headmistress's study, and the key to it comes rattling down the pipe.
import { makeSprite, makeWallSpot } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { GaugeScene, PlateScene } from '../closeups/gauges.js';
import { WinterScene, paintWinter } from '../closeups/winter.js';
import { stonework } from '../../../engine/rooms/outdoors.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 9, d: 5.4, wallH: 2.6, spawn: { x: 2.2, y: 3.0 } };
const STAIR = { x: 1.1, y: 4.5 }, VALVE = { x: 3.0, y: 4.4 }, BOILER = { x: 4.5, y: 4.55 }, BOARD = { x: 6.9, y: 4.85 };
const PLATE = { x: 8.35, w: 0.8, z0: 1.0, h: 0.75 };
const PAINTING = { x: 5.65, w: 0.7, z0: 1.05, h: 0.8 };
const OLD_PIPE = 3.75;            // the older pipe, out of the boiler and straight up to the Heartstone's cradle

// Old stone, hung with copper pipes, and the brass plate by the gauges.
const WALL = {
  face(g, w, h) {
    const r = rng(91);
    stonework(g, 0, 0, w, h, r, 20);
    const pipe = (pts, wide) => {
      g.lineJoin = 'round'; g.lineCap = 'butt';
      for (const [width, col] of [[wide + 4, '#2a140a'], [wide, '#8a4a22'], [wide * .3, 'rgba(255,200,140,.45)']]) {
        g.strokeStyle = col; g.lineWidth = width; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
      }
    };
    pipe([[0, 30], [w, 30]], 16);
    pipe([[1.9 * PPU, 0], [1.9 * PPU, h * .55], [2.9 * PPU, h * .55]], 11);
    pipe([[5.15 * PPU, 30], [5.15 * PPU, h * .5], [BOILER.x * PPU, h * .5]], 13);
    for (const [width, col] of [[18, '#14201a'], [13, '#4f6b52'], [4, 'rgba(190,230,200,.4)']]) {
      g.strokeStyle = col; g.lineWidth = width; g.beginPath(); g.moveTo(OLD_PIPE * PPU, 0); g.lineTo(OLD_PIPE * PPU, h * .5); g.lineTo(BOILER.x * PPU, h * .5); g.stroke();
    }
    g.fillStyle = '#2f4436'; for (const y of [22, h * .25]) g.fillRect(OLD_PIPE * PPU - 12, y, 24, 7);
    const px = (PLATE.x - PLATE.w / 2) * PPU, ph = PLATE.h * PPU * COS, py = h - (PLATE.z0 + PLATE.h) * PPU * COS, pw = PLATE.w * PPU;
    g.fillStyle = '#a8802f'; g.fillRect(px, py, pw, ph);
    g.strokeStyle = '#e6c66a'; g.lineWidth = 3; g.strokeRect(px + 3, py + 3, pw - 6, ph - 6);
    for (let i = 0; i < 3; i++) {                                           // three little dials
      const x = px + pw * (i + .5) / 3, y = py + ph * .58;
      g.fillStyle = '#f1e2b8'; g.beginPath(); g.arc(x, y, pw * .13, 0, 7); g.fill();
      g.strokeStyle = '#4a3320'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (i - 1) * 5, y - 7); g.stroke();
    }
    g.fillStyle = '#4a3320'; g.fillRect(px + pw * .2, py + 9, pw * .6, 3);
    const foot = g.createLinearGradient(0, h - 30, 0, h); foot.addColorStop(0, 'rgba(10,4,2,0)'); foot.addColorStop(1, 'rgba(10,4,2,.6)');
    g.fillStyle = foot; g.fillRect(0, h - 30, w, 30);
  },
  sideFace(g, quad) {
    const r = rng(92);
    quad(0, 1, 0, 1, '#1d1512');
    for (let row = 0; row < 14; row++) for (let s = -(row % 2) * .06; s < 1; s += .12)
      quad(Math.max(0, s + .006), Math.min(1, s + .114), row / 14 + .006, (row + 1) / 14 - .006, `hsl(${16 + r() * 14},14%,${16 + r() * 9}%)`);
    quad(0, 1, .84, .89, '#7a401e'); quad(0, 1, .875, .887, '#c98a55');
  },
};

// Brick underfoot, black with old coal dust round the firebox.
const FLOOR = {
  paint(g, w, h) {
    const r = rng(93), k = h / (ROOM.d * PPU), size = 0.55 * PPU;
    g.fillStyle = '#170d0a'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += size * k / 2, row++) for (let x = -(row % 2) * size / 2; x < w; x += size) {
      g.fillStyle = `hsl(${10 + r() * 14},${24 + r() * 14}%,${17 + r() * 9}%)`;
      g.fillRect(x + 1.5, y + 1, size - 3, size * k / 2 - 2);
    }
    for (let i = 0; i < 900; i++) {
      const x = BOILER.x * PPU + (r() - .5) * r() * 560, y = h * (1 - BOILER.y / ROOM.d) + r() * r() * h * .6;
      g.fillStyle = `rgba(4,3,4,${.25 + r() * .5})`; g.beginPath(); g.ellipse(x, y, 1 + r() * 5, 1 + r() * 3, 0, 0, 7); g.fill();
    }
  },
};

function backdrop(g) {
  const top = toScreen(0, ROOM.d, ROOM.wallH).y;
  g.fillStyle = '#0c0706'; g.fillRect(0, 0, 1280, top + 40);
}

const knows = (room, id) => room.game.mod.powers.has(id);

// A prop that shows a second picture, rendered in the same frame, once `flag` is set.
function changes(prop, sprite, flag) {
  const draw = prop.draw;
  prop.draw = (ctx, room) => {
    if (!room.game.flags[flag]) return draw(ctx, room);
    ctx.drawImage(sprite.dirs[0].img, prop.rect.x, prop.rect.y, prop.rect.w, prop.rect.h);
  };
  return prop;
}

// Wisps of steam leaking from a pipe joint, once there is steam to leak.
function wisps(ctx, x, y, t) {
  for (let i = 0; i < 6; i++) {
    const k = (t * .45 + i / 6) % 1;
    ctx.fillStyle = `rgba(225,232,250,${.28 * (1 - k)})`;
    ctx.beginPath(); ctx.arc(x + Math.sin(k * 7 + i) * 9, y - k * 70, 5 + k * 16, 0, 7); ctx.fill();
  }
}

export const buildBoiler = sprites => makeRoom(definition(sprites), () => {
  const props = [];
  const needles = (room) => room.game.flags.needles ||= [0, 0, 0];

  props.push(makeSprite({ id: 'stairs', name: 'Stairs', ...STAIR, w: 1.2, d: 1.1, h: 2.0,
    use: { x: 1.9, y: 3.4 },
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('kitchen'); } }, sprites.boilerStairs));

  props.push(makeSprite({ id: 'valve', name: 'Water valve', ...VALVE, w: 0.9, d: 0.55, h: 1.4,
    use: { x: 2.8, y: 3.5 },
    onUse: (room) => room.speak(room.game.flags.boilerFilled ? 'boiler.valve.after' : 'boiler.valve'),
    onItem: (room, h, p) => {
      if (h.type !== 'powers' || h.id !== 'flow' || room.game.flags.boilerFilled) return false;
      room.game.flags.boilerFilled = true;
      room.game.sound.play('pour');
      room.burst(p.center.x, p.center.y, 50, '150,210,255');
      room.speakAll('boiler.valve.flow', 'boiler.pipe.old');
      return true;
    } }, sprites.pipesAndValve));

  props.push(changes(makeSprite({ id: 'boiler', name: 'Boiler', ...BOILER, w: 1.45, d: 1.0, h: 2.3,
    use: { x: BOILER.x, y: 3.4 },
    onUse: (room) => {
      const f = room.game.flags;
      room.speak(f.boilerLit ? 'boiler.lit' : f.boilerFilled ? 'boiler.full' : 'boiler.empty');
    },
    onItem: (room, h) => {
      const f = room.game.flags;
      if (h.type !== 'powers' || f.boilerLit) return false;
      if (h.id === 'flow') { room.speak(f.boilerFilled ? 'boiler.full' : 'boiler.flow.here'); return true; }
      if (h.id !== 'kindle') return false;
      if (!f.boilerFilled) { room.speak('boiler.kindle.dry'); return true; }
      f.boilerLit = true;
      room.game.sound.play('stove-light');
      room.game.sound.play('steam');
      const at = toScreen(BOILER.x, BOILER.y - .5, .25);
      room.burst(at.x, at.y, 70, '255,150,60');
      room.speakAll('boiler.kindle', 'boiler.kindle.warm');
      return true;
    } }, sprites.boiler), sprites.boilerLit, 'boilerLit'));

  props.push(makeSprite({ id: 'gauges', name: 'Gauges', ...BOARD, w: 1.55, d: 0.3, h: 1.6,
    use: { x: BOARD.x, y: 3.9 },
    onUse: (room, p) => {
      const f = room.game.flags;
      if (f.studyKeyTaken) return room.speak('boiler.gauges.after');
      if (!f.boilerLit) return room.speak('boiler.gauges.cold');
      room.game.push(new GaugeScene(needles(room)), p.center);
    },
    overlay: (ctx, p, f, room) => {
      if (!room.game.flags.boilerLit) return;
      const at = toScreen(BOARD.x + .66, BOARD.y, 1.9);
      wisps(ctx, at.x, at.y, room.t);
    } }, sprites.gaugePanel));

  props.push(makeWallSpot({ id: 'plate', name: 'Brass plate', lean: 0, ...PLATE, use: { x: 8.2, y: 4.3 },
    onUse: (room, p) => room.game.push(new PlateScene(), p.center) }, ROOM.d, ROOM.w, ROOM.wallH));

  props.push(makeWallSpot({ id: 'painting', name: 'Painting', lean: 0, ...PAINTING, use: { x: 5.7, y: 3.6 },
    onUse: (room, p) => room.game.flags.paintingThawed ? room.game.push(new WinterScene(sprites), p.center) : room.speak('boiler.painting.frozen'),
    onItem: (room, h, p) => {
      const f = room.game.flags;
      if (h.type !== 'powers' || h.id !== 'flow' || f.paintingThawed) return false;
      f.paintingThawed = true;
      room.game.sound.play('pour');
      room.burst(p.center.x, p.center.y, 50, '190,225,255');
      room.game.push(new WinterScene(sprites), p.center);
      return true;
    },
    paint: (ctx, p, room) => {
      const { x, y, w, h } = p.rect;
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x + 4, y + 6, w, h);
      paintWinter(ctx, x + 5, y + 5, w - 10, h - 10, sprites, !room.game.flags.paintingThawed);
      ctx.strokeStyle = '#d9b75c'; ctx.lineWidth = 5; ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);       // wide enough to read as a frame
    } }, ROOM.d, ROOM.w, ROOM.wallH));

  props.push(makeSprite({ id: 'barrels', name: 'Barrels', x: 8.0, y: 2.2, w: 1.3, d: 0.85, h: 0.85,
    use: { x: 6.9, y: 2.0 },
    onUse: (room) => room.speak('boiler.barrels') }, sprites.barrels));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 4.0, y: 1.6,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('boiler'),
    hints: (room) => {
      const f = room.game.flags;
      const frost = f.boilerLit && !f.paintingThawed ? ['frog.boiler.painting'] : [];
      if (f.studyKeyTaken) return [...frost, 'frog.boiler.done'];
      if (!f.boilerFilled) return ['frog.boiler.valve'];
      if (!f.boilerLit) return [knows(room, 'kindle') ? 'frog.boiler.fire' : 'frog.boiler.cook'];
      return ['frog.boiler.plate', ...frost];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-boiler',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { kitchen: { x: 2.0, y: 3.2, dir: 2 } },
    wallLook: WALL,
    floorLook: FLOOR,
    backdrop,
    decor: [{ sprite: sprites.sconce, x: 0.3, z0: 1.4 }],
    glows: [{ x: 0.15, y: ROOM.d - .1, z: 1.9, r: 85 }],
    lights: [{ x: STAIR.x, y: 4.0, z: 1.0, r: 200 }, { x: VALVE.x, y: 3.9, z: 0.8, r: 180 }, { x: BOILER.x, y: 3.8, z: 0.6, r: 280 },
      { x: BOARD.x, y: 4.3, z: 1.0, r: 240 }, { x: 8.3, y: 4.8, z: 1.3, r: 150 }, { x: 8.0, y: 2.2, z: 0.6, r: 160 }, { x: 4.0, y: 1.6, z: 0.2, r: 170 }],
    onArrive(room) {
      if (room.game.flags.seenBoiler) return;
      room.game.flags.seenBoiler = true;
      room.speakAll('boiler.enter', 'boiler.name');
    },
    onResume(room, result) {
      if (!result?.gauges) return;
      room.game.flags.studyKeyTaken = true;
      room.game.mod.inventory.add('studyKey');
      const c = room.props.find(p => p.id === 'gauges').center;
      room.burst(c.x, c.y, 70);
      room.speak('boiler.key');
    },
  };
}
