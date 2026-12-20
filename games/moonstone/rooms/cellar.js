// The Cellar Well, under the Night Garden: the well sprite on their dry basin, a frost ring with one slipper in
// it (Willow's second nest: too cold) and a firefly held in the frost.
import { makeSprite, makeFlat } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { ChannelScene } from '../closeups/channels.js';
import { stonework, ivy } from '../../../engine/rooms/outdoors.js';
import { hide, huntHint } from './pieces.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 9, d: 5.6, wallH: 2.6, spawn: { x: 2.2, y: 3.5 } };
const ROPE = { x: 1.2, y: 4.5 }, SPRITE = { x: 5.6, y: 3.8 }, ICE = { x: 7.7, y: 2.0 };
const RING = { x: 3.4, y: 1.9, rx: 0.8, ry: 0.55 };

const WALL = {
  face(g, w, h) {
    const r = rng(71);
    stonework(g, 0, 0, w, h, r, 215);
    for (const [x, sx, n] of [[60, 60, 80], [w - 40, 50, 60]]) ivy(g, x, h - 20, sx, 24, n, r);
    for (let i = 0; i < 46; i++) {                                          // damp running down
      const x = r() * w, len = 20 + r() * 80;
      g.fillStyle = 'rgba(120,180,220,.14)'; g.fillRect(x, r() * (h - len), 2, len);
    }
    const foot = g.createLinearGradient(0, h - 30, 0, h); foot.addColorStop(0, 'rgba(4,6,20,0)'); foot.addColorStop(1, 'rgba(4,6,20,.55)');
    g.fillStyle = foot; g.fillRect(0, h - 30, w, 30);
  },
  sideFace(g, quad) {                                                       // the same stone, seen edge on
    const r = rng(72);
    quad(0, 1, 0, 1, '#1a1f30');
    for (let row = 0; row < 14; row++) for (let s = -(row % 2) * .06; s < 1; s += .12)
      quad(Math.max(0, s + .006), Math.min(1, s + .114), row / 14 + .006, (row + 1) / 14 - .006, `hsl(${210 + r() * 20},16%,${18 + r() * 9}%)`);
  },
};

// Big wet flagstones, with the ring of frost where something round and cold rested.
const FLOOR = {
  paint(g, w, h) {
    const r = rng(73), k = h / (ROOM.d * PPU), row = 0.7 * PPU * k;
    g.fillStyle = '#10131f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += row) {
      for (let x = -r() * 70, len; x < w; x += len) {
        len = 60 + r() * 70;
        g.fillStyle = `hsl(${212 + r() * 22},${12 + r() * 8}%,${20 + r() * 9}%)`;
        g.beginPath(); g.roundRect(x + 2, y + 2, len - 4, row - 4, 8); g.fill();
      }
    }
    for (let i = 0; i < 16; i++) {                                          // puddles
      g.fillStyle = 'rgba(90,150,215,.16)'; g.beginPath(); g.ellipse(r() * w, r() * h, 12 + r() * 30, (6 + r() * 12) * k, 0, 0, 7); g.fill();
    }
    const cx = RING.x * PPU, cy = h * (1 - RING.y / ROOM.d), rx = RING.rx * PPU, ry = RING.ry * PPU * k;
    const haze = g.createRadialGradient(cx, cy, rx * .4, cx, cy, rx * 1.35);
    haze.addColorStop(0, 'rgba(210,240,255,0)'); haze.addColorStop(.55, 'rgba(210,240,255,.45)'); haze.addColorStop(1, 'rgba(210,240,255,0)');
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.translate(-cx, -cy); g.fillStyle = haze; g.fillRect(cx - rx * 1.4, cy - rx * 1.4, rx * 2.8, rx * 2.8); g.restore();
    g.strokeStyle = 'rgba(232,248,255,.85)';
    for (let i = 0; i < 90; i++) {                                          // needles of frost round the edge
      const a = r() * 6.28, d = .86 + r() * .28, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, len = 3 + r() * 9;
      g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * k); g.stroke();
    }
  },
};

// The dark above the cellar.
function backdrop(g) {
  const top = toScreen(0, ROOM.d, ROOM.wallH).y, sky = g.createLinearGradient(0, 0, 0, top + 40);
  sky.addColorStop(0, '#04050c'); sky.addColorStop(1, '#12162a');
  g.fillStyle = sky; g.fillRect(0, 0, 1280, top + 40);
}

const knows = (room) => room.game.mod.powers.has('flow');

// Moonlight down the well shaft, and the rope carrying on up into it, out of sight.
function upTheShaft(ctx) {
  const top = toScreen(ROPE.x, ROPE.y, 2.72), r = rng(74);
  const light = ctx.createLinearGradient(0, 0, 0, top.y + 190);
  light.addColorStop(0, 'rgba(190,215,255,.30)'); light.addColorStop(1, 'rgba(190,215,255,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = light;
  ctx.beginPath(); ctx.moveTo(top.x - 26, 0); ctx.lineTo(top.x + 30, 0); ctx.lineTo(top.x + 62, top.y + 190); ctx.lineTo(top.x - 58, top.y + 190); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#2f7a3a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(top.x + 2, top.y + 8); ctx.quadraticCurveTo(top.x - 9, top.y / 2, top.x + 3, 0); ctx.stroke();
  for (let y = top.y; y > 4; y -= 13) {
    const side = r() > .5 ? 1 : -1;
    ctx.fillStyle = `hsl(${120 + r() * 30},45%,${30 + r() * 18}%)`;
    ctx.beginPath(); ctx.ellipse(top.x - 3 + side * 8, y, 8, 4, side * .5, 0, 7); ctx.fill();
  }
}

// A prop that is gone once `gone` says so.
function until(prop, gone) {
  const draw = prop.draw, hit = prop.hit;
  prop.draw = (ctx, room) => { prop.gone = gone(room); if (!prop.gone) draw(ctx, room); };
  prop.hit = (x, y) => !prop.gone && hit(x, y);
  return prop;
}

export const buildCellar = sprites => makeRoom(definition(sprites), () => {
  const props = [];

  props.push(makeSprite({ id: 'rope', name: 'Vine rope', ...ROPE, w: 0.8, d: 0.6, h: 2.6,
    use: { x: 1.9, y: 3.9 },
    onUse: (room) => room.game.travel('garden'), overlay: upTheShaft }, sprites.vineRope));

  // the ring is painted on the floor; this is only its place to click
  const ring = makeFlat({ id: 'ring', name: 'Frost ring', x: RING.x, y: RING.y, w: RING.rx * 2, d: RING.ry * 2,
    use: { x: RING.x, y: 1.0 },
    onUse: (room) => room.speak(room.game.flags.slipperTaken ? 'well.ring.after' : 'well.ring') }, () => {});
  ring.hit = (sx, sy) => ((sx - ring.rect.x) / ring.rect.w * 2 - 1) ** 2 + ((sy - ring.rect.y) / ring.rect.h * 2 - 1) ** 2 < 1.2;
  ring.sortY = ROOM.d;                                  // anything lying on it is picked first
  props.push(ring);
  props.push(hide(sprites, ring, { place: 'well', spot: { x: 4.05, y: 1.9, z: .25 }, use: { x: 4.6, y: 1.8 },
    found: (ctx, room) => {                                        // the water that floated it up
      const at = toScreen(4.05, 1.9, 0);
      ctx.fillStyle = 'rgba(110,185,255,.5)'; ctx.beginPath(); ctx.ellipse(at.x, at.y, 34, 14, 0, 0, 7); ctx.fill();
      const ring = (room.t * 1.1) % 1;
      ctx.strokeStyle = `rgba(230,245,255,${1 - ring})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(at.x, at.y, 8 + ring * 34, 3 + ring * 14, 0, 0, 7); ctx.stroke();
    } }));

  props.push(until(makeSprite({ id: 'slipper', name: 'Slipper', solid: false, x: 3.55, y: 1.85, w: 0.45, d: 0.25, h: 0.15,
    use: { x: 3.6, y: 1.25 },
    onUse: (room) => {
      room.game.flags.slipperTaken = true;
      room.game.mod.inventory.add('slipper');
      room.game.sound.play('select');
      room.speak('well.slipper');
    } }, sprites.slipper), room => !!room.game.flags.slipperTaken));

  const sprite = makeSprite({ id: 'sprite', name: 'Well sprite', ...SPRITE, w: 1.25, d: 1.0, h: 1.0,
    use: { x: SPRITE.x, y: 2.75 },
    onUse: (room, p) => {
      if (!knows(room)) return room.game.push(new ChannelScene(sprites.wellSpriteDry), p.center);
      room.speak('well.sprite.after');
    } }, sprites.wellSpriteDry);
  const dry = sprite.draw;
  sprite.draw = (ctx, room) => {
    if (!knows(room)) return dry(ctx, room);
    ctx.drawImage(sprites.wellSprite.dirs[0].img, sprite.rect.x, sprite.rect.y, sprite.rect.w, sprite.rect.h);
  };
  props.push(sprite);

  props.push(until(makeSprite({ id: 'ice', name: 'Frost', ...ICE, w: 0.7, d: 0.45, h: 0.7,
    use: { x: 6.9, y: 1.7 },
    onUse: (room) => room.speak('well.ice'),
    onItem: (room, h, p) => {
      if (h.type !== 'powers') return false;
      if (h.id === 'loosen') { room.speak('well.ice.loosen'); return true; }
      if (h.id !== 'flow') return false;
      room.game.flags.fireflyWell = true;
      room.game.sound.play('pour');
      room.burst(p.center.x, p.center.y, 60, '255,230,130');
      room.speak('well.ice.thaw');
      return true;
    } }, sprites.frozenFirefly), room => !!room.game.flags.fireflyWell));

  props.push(makeSprite({ id: 'shelves', name: 'Shelves', x: 3.2, y: 5.3, w: 1.45, d: 0.45, h: 1.7,
    use: { x: 3.2, y: 4.5 },
    onUse: (room) => room.speak('well.shelves') }, sprites.cellarShelves));

  props.push(makeSprite({ id: 'barrels', name: 'Barrels', x: 7.9, y: 4.8, w: 1.3, d: 0.85, h: 0.85,
    use: { x: 7.4, y: 3.9 },
    onUse: (room) => room.speak('well.barrels') }, sprites.barrels));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 4.7, y: 1.3,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('well'),
    hints: (room) => {
      const f = room.game.flags;
      if (huntHint(f, 'well')) return huntHint(f, 'well');
      if (!knows(room)) return ['frog.well.basin'];
      if (!f.slipperTaken) return ['frog.well.slipper'];
      if (!f.fireflyWell) return ['frog.well.ice'];
      return ['frog.well.up'];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-cellar',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { garden: { x: 2.2, y: 3.5, dir: 0 } },
    wallLook: WALL,
    floorLook: FLOOR,
    backdrop,
    window: { x: ROPE.x + 0.4 },                           // moonlight falling down the shaft
    lights: [{ x: ROPE.x, y: 4.0, z: 1.0, r: 250 }, { x: SPRITE.x, y: 3.6, z: 0.6, r: 250 }, { x: RING.x, y: RING.y, z: 0.2, r: 210 },
      { x: ICE.x, y: ICE.y, z: 0.4, r: 180 }, { x: 3.2, y: 4.9, z: 1.0, r: 190 }, { x: 7.9, y: 4.4, z: 0.6, r: 170 }],
    onArrive(room) {
      if (room.game.flags.seenCellar) return;
      room.game.flags.seenCellar = true;
      room.speak('well.enter');
    },
    onResume(room, result) {
      if (!result?.flow) return;
      const c = room.props.find(p => p.id === 'sprite').center;
      room.burst(c.x, c.y, 70, '150,210,255');
      room.speak('well.learned');
    },
  };
}
