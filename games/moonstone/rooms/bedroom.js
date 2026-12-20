// Juniper's bedroom: the first room. Everything in here is data; the engine does the rest.
import { toScreen, PPU, W, H } from '../../../engine/core/proj.js';
import { makeSprite, makeWallSpot, makeFlat, stamp } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { drawWallDecor, inWall } from '../../../engine/core/walldecor.js';
import { makeCanvas } from '../../../engine/core/util.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { LockScene } from '../../../engine/mechanics/lock/index.js';
import { NoteScene } from '../closeups/note.js';
import { PaintingScene } from '../closeups/painting.js';
import { leadFrom } from './follow.js';

// What the note on the desk asks for: four flames (two sconces here, two candles on the furniture), the one
// moon in the window, and seven stars on the walls. The chest code is those counts.
const SCONCES = [.32, 7.68];
const STARS = [[196, 58, 15], [478, 48, 11], [516, 82, 14], [1056, 46, 12], [1092, 88, 16], [184, 226, 14], [1094, 262, 13]];   // screen x, y, size

const SCONCE_WICKS = [[272, 61], [1008, 61]];                   // screen position of the candle tip in each sconce

// The candle's own flame is too small to read at this size, and these have to be seen to be counted.
function paintFlames(ctx, room, sprite) {
  SCONCE_WICKS.forEach(([x, y], i) => {
    const f = 1 + Math.sin(room.t * 9 + i * 2) * .1 + Math.sin(room.t * 23 + i) * .05;
    const g = ctx.createRadialGradient(x, y - 6, 1, x, y - 6, 22); g.addColorStop(0, 'rgba(255,190,80,.75)'); g.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 22, y - 28, 44, 44);
    stamp(ctx, sprite, x, y - 6, { scale: f });
  });
}

function paintStars(ctx, room, sprite) {
  STARS.forEach(([x, y, s], i) => {
    const a = .75 + .25 * Math.sin(room.t * 2.4 + i * 1.9);      // twinkle, never quite out
    const g = ctx.createRadialGradient(x, y, 0, x, y, s * 2.4); g.addColorStop(0, `rgba(255,225,130,${.5 * a})`); g.addColorStop(1, 'rgba(255,225,130,0)');
    ctx.fillStyle = g; ctx.fillRect(x - s * 2.4, y - s * 2.4, s * 4.8, s * 4.8);
    stamp(ctx, sprite, x, y, { scale: s / 15, turn: (i % 3 - 1) * .22, alpha: a });       // the sprite is 15 px to a point
  });
}

// A candle standing on a piece of furniture, its base at (x, y) on screen.
function paintCandle(ctx, sprite, x, y) {
  const m = sprite.meta, k = PPU / m.ppu * 1.5;                  // a little over life size, so it can be counted
  ctx.drawImage(sprite.dirs[0].img, x - m.anchorX * k, y - m.anchorY * k, m.size * k, m.size * k);
}

const PAINTING = { x: 3.55, z0: 1.15, w: 0.92, h: 0.72 };
const ROOM = { w: 8, d: 6, wallH: 2.6, window: { x: 1.35, z0: 1.2 }, door: { x: 6.7, w: 1.3, h: 2.2 }, spawn: { x: 4, y: 1.2 } };

// Crystal grown through the latch: a rendered overlay sprite (games/moonstone/art/props/door_crystal.py) drawn over the door in exactly
// the same spot, plus a few code glints. It fades with a shower of sparks when Loosen frees the door.
function paintDoor(ctx, p, room) {
  const f = room.game.flags, r = p.rect, t = room.t;
  if (f.doorFree) {                                           // warm corridor light leaking round the open edge
    const a = Math.min(1, (t - (room.doorFreeAt ?? -9)) / .8);    // no time: freed in a saved game
    const g = ctx.createLinearGradient(r.x + r.w - 27, 0, r.x + r.w - 11, 0); g.addColorStop(0, 'rgba(255,200,110,0)'); g.addColorStop(1, `rgba(255,210,120,${.55 * a})`);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(r.x + r.w - 27, r.y + 36, 16, r.h - 43); ctx.restore();
  }
  const k = f.doorFree ? Math.max(0, 1 - (t - (room.doorFreeAt ?? -9)) / .7) : 1;
  if (k <= 0) return;
  if (!room.crustImg) {                                       // bake once: same placement as the door
    room.crustImg = makeCanvas(W, H);
    drawWallDecor(room.crustImg.getContext('2d'), inWall(room.def.crustSprite, ROOM.door.x), ROOM.w, ROOM.d, ROOM.wallH);
  }
  ctx.save(); ctx.globalAlpha = k; ctx.drawImage(room.crustImg, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {                                // slow glints
    const gx = r.x + r.w * (.6 + (i * .17) % .35), gy = r.y + r.h * (.25 + (i * .13) % .5), a = Math.max(0, Math.sin(t * 2 + i * 1.7)) * k;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 9); g.addColorStop(0, `rgba(220,255,235,${a * .9})`); g.addColorStop(1, 'rgba(220,255,235,0)'); ctx.fillStyle = g; ctx.fillRect(gx - 9, gy - 9, 18, 18);
  }
  ctx.restore();
}

export const buildBedroom = sprites => makeRoom(definition(sprites), () => {
  const props = [];

  props.push(makeFlat({ id: 'stars', x: 4, y: 6, w: 0, d: 0 }, (ctx, p, room) => { paintStars(ctx, room, sprites.star); paintFlames(ctx, room, sprites.flame); }));

  props.push(makeSprite({ id: 'rug', flat: true, solid: false, x: 4.1, y: 2.9, w: 2.8, d: 2.9, h: 0.07 }, sprites.rug));

  props.push(makeSprite({ id: 'bed', name: 'Your bed', x: 1.35, y: 4.6, w: 1.77, d: 1.9, h: 1.4,
    use: { x: 2.7, y: 3.9 },
    onUse: (room) => room.speak('bedroom.bed') }, sprites.bed));

  props.push(makeSprite({ id: 'table', name: 'Bedside table', x: 2.85, y: 5.65, w: 0.68, d: 0.54, h: 0.75,
    use: { x: 2.85, y: 4.9 },
    onUse: (room) => room.speak('bedroom.table'),
    overlay: (ctx, p, f) => paintCandle(ctx, sprites.candle, f.x, f.y - 48) }, sprites.table));

  props.push(makeSprite({ id: 'bookshelf', name: 'Bookshelf', x: 5.0, y: 5.6, w: 1.73, d: 0.7, h: 1.9,
    use: { x: 5.0, y: 4.7 },
    onUse: (room) => room.speak('bedroom.bookshelf') }, sprites.bookshelf));

  props.push(makeSprite({ id: 'desk', name: 'Writing desk', x: 6.6, y: 2.0, w: 1.4, d: 0.77, h: 1.0,
    use: { x: 6.6, y: 1.1 },
    onUse: (room, p) => room.game.push(new NoteScene(), p.center),
    overlay: (ctx, p, f) => {
      stamp(ctx, sprites.deskNote, f.x - 6, f.y - 63, { turn: -.1 });          // the clue note, lying on the desk top
      paintCandle(ctx, sprites.candle, f.x + 42, f.y - 62);
    } }, sprites.desk));

  // The chest: a real Meshy render, placed with the metadata the render script wrote.
  props.push(makeSprite({ id: 'chest', name: 'Old chest', x: 1.35, y: 2.95, w: 1.0, d: 0.7, h: 0.8,
    use: { x: 1.35, y: 2.15 },
    onUse: (room, p) => {
      if (room.game.mod.lock.isSolved('bedroom-chest')) return room.speak('bedroom.chest.empty');
      room.game.push(new LockScene({ id: 'bedroom-chest', code: '417' }), p.center);
    } }, sprites.chest));

  props.push(makeWallSpot({ id: 'window', name: 'Window', lean: 0, x: ROOM.window.x, w: 1.62, h: 1.45, z0: .8, use: { x: 2.7, y: 3.9 },
    onUse: (room) => room.speak('bedroom.window') }, ROOM.d, ROOM.w, ROOM.wallH));

  props.push(makeWallSpot({ id: 'door', name: 'Door', lean: 0, x: ROOM.door.x, w: ROOM.door.w, h: ROOM.door.h,
    onUse: (room) => room.game.flags.doorFree ? (room.game.sound.play('door'), room.game.travel('hallway')) : room.speak('bedroom.door.stuck'),
    onItem: (room, h, p) => {
      if (h.id !== 'loosen' || room.game.flags.doorFree) return false;
      room.game.flags.doorFree = true; room.doorFreeAt = room.t;
      room.game.sound.play('shatter');
      room.burst(p.rect.x + p.rect.w * .85, p.rect.y + p.rect.h * .55, 70, '140,255,200');
      room.speak('bedroom.door.loosened');
      return true;
    },
    paint: (ctx, p, room) => paintDoor(ctx, p, room) }, ROOM.d, ROOM.w, ROOM.wallH));

  props.push(makeWallSpot({ id: 'painting', name: 'Painting of stars', lean: 0, x: PAINTING.x, w: PAINTING.w, h: PAINTING.h, z0: PAINTING.z0, use: { x: 3.55, y: 4.9 },
    onUse: (room, p) => room.game.push(new PaintingScene(), p.center) }, ROOM.d, ROOM.w, ROOM.wallH));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 3.1, y: 1.5,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('bedroom'),
    hints: (room) => {
      if (room.game.flags.doorFree) return ['frog.free.1', 'frog.free.2'];
      if (room.game.mod.powers.has('loosen')) return ['frog.loosen.1', 'frog.loosen.2'];
      if (room.game.mod.journal.owned) return ['frog.book.1', 'frog.book.2'];
      return ['frog.start.1', 'frog.start.2', 'frog.start.3'];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-bedroom',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { hallway: { x: ROOM.door.x, y: 5.0, dir: 0 } },
    crustSprite: sprites.doorCrystal,
    glows: [...SCONCES.map(x => ({ x: x - .15, y: 5.9, z: 1.9, r: 80 })),
      { x: 2.85, y: 5.6, z: 1.05, r: 55 }, { x: 7.02, y: 2.0, z: 1.3, r: 55 }],
    decor: [{ sprite: sprites.window, x: ROOM.window.x, z0: ROOM.window.z0 }, inWall(sprites.doorInside, ROOM.door.x),
      ...SCONCES.map(x => ({ sprite: sprites.sconce, x, z0: 1.4 })), { sprite: sprites.painting, x: PAINTING.x, z0: PAINTING.z0 }],
    lights: [{ x: 2.85, y: 5.2, z: 1.0, r: 190 }, { x: 0.9, y: 4.7, z: 1.1, r: 140 }, { x: 6.5, y: 2.2, z: 0.3, r: 200 }, { x: 7.4, y: 5.4, z: 1.7, r: 260 }],
    onResume(room, result) {
      if (result?.learned === 'loosen') room.speak('bedroom.learned.loosen');
      if (result?.solved) {
        room.game.mod.journal.give();
        const c = room.props.find(p => p.id === 'chest').center;
        room.burst(c.x, c.y - 20, 60);
        room.speak('bedroom.chest.book');
      }
    },
  };
}
