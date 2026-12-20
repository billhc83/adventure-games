// The greenhouse: the long dry planter, the water butt, and the jade sprite who teaches Bloom once it has been
// watered. Willow's first nest was here: too damp.
import { lining, liningHint } from './pickup.js';
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { BloomScene } from '../closeups/bloom.js';
import { stonework, nightSky } from '../../../engine/rooms/outdoors.js';
import { hide, huntHint } from './pieces.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 10, d: 6, wallH: 2.6, spawn: { x: 5, y: 0.9 } };
const DOOR = { x: 5, y: 0.32 };
const PLANTER = { x: 4.6, y: 3.3 }, SPRITE = { x: 7.3, y: 3.7 }, BUTT = { x: 1.55, y: 4.3 };
// The flag set when each is found (`<flag>Given` once it is home), and the sprite's thanks for it.
const FIREFLIES = [['fireflyGarden', 'greenhouse.fireflies.glim'], ['fireflyWell', 'greenhouse.fireflies.flick'], ['fireflyLamp', 'greenhouse.fireflies.wisp']];
const FOOTING = 0.45;
const IRON = '#c3d2d0';

// Panes of glass in white iron over a stone footing, with the night garden dim beyond.
const GLASS = {
  face(g, w, h) {
    const r = rng(61), sill = h - FOOTING * PPU * COS;
    const sky = g.createLinearGradient(0, 0, 0, sill);
    sky.addColorStop(0, '#16224a'); sky.addColorStop(1, '#24485a');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(230,240,255,${.2 + r() * .5})`; g.fillRect(r() * w, r() * sill * .5, 1.6, 1.6); }
    for (let i = 0; i < 260; i++) {                                        // bushes outside
      g.fillStyle = `hsla(${145 + r() * 35},35%,${9 + r() * 10}%,.85)`;
      g.beginPath(); g.arc(r() * w, sill - r() * r() * 70, 8 + r() * 18, 0, 7); g.fill();
    }
    const moon = w * .71;
    g.fillStyle = '#fbf1c9'; g.beginPath(); g.arc(moon, 42, 19, 0, 7); g.fill();
    for (let i = 0; i < 70; i++) {                                         // drops of damp on the panes
      const x = r() * w, y = r() * sill, len = 4 + r() * 16;
      g.fillStyle = 'rgba(200,235,240,.16)'; g.fillRect(x, y, 1.5, len);
      g.beginPath(); g.arc(x + .7, y + len, 2, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(220,250,245,.09)'; g.lineWidth = 14;
    for (let x = 40; x < w; x += 250) { g.beginPath(); g.moveTo(x + 60, 10); g.lineTo(x, sill - 8); g.stroke(); }
    const n = 10, pane = w / n, eave = sill * .3;
    g.fillStyle = IRON;
    for (let i = 0; i <= n; i++) g.fillRect(i * pane - 3, 0, 6, sill);
    for (const y of [0, eave, sill - 6]) g.fillRect(0, y, w, 6);
    g.strokeStyle = IRON; g.lineWidth = 4;
    for (let i = 0; i < n; i++) { g.beginPath(); g.arc(i * pane + pane / 2, eave, Math.min(pane / 2 - 4, eave - 8), Math.PI, 0); g.stroke(); }
    stonework(g, 0, sill, w, h, r, 225);
    g.fillStyle = '#9995b4'; g.fillRect(0, sill, w, 5);
    const foot = g.createLinearGradient(0, h - 20, 0, h); foot.addColorStop(0, 'rgba(8,6,25,0)'); foot.addColorStop(1, 'rgba(8,6,25,.45)');
    g.fillStyle = foot; g.fillRect(0, h - 20, w, 20);
  },
  sideFace(g, quad) {
    const r = rng(62), sill = FOOTING / ROOM.wallH;
    quad(0, 1, 0, 1, '#1d3550');
    for (let i = 0; i < 300; i++) { const s = r() * .96, v = sill + r() * r() * .35; quad(s, s + .035, v, v + .04, `hsla(${145 + r() * 35},35%,${9 + r() * 10}%,.8)`); }
    for (let s = 0; s <= 1; s += .2) quad(Math.min(s, .985), Math.min(s + .015, 1), sill, 1, IRON);
    for (const v of [sill, .7, .97]) quad(0, 1, v, v + .025, IRON);
    quad(0, 1, 0, sill, '#3a3a5a');
    for (let row = 0; row < 3; row++) for (let s = (row % 2) * .04; s < .98; s += .09)
      quad(s + .004, Math.min(1, s + .086), row * sill / 3 + .006, (row + 1) * sill / 3, `hsl(225,14%,${26 + r() * 10}%)`);
  },
  cap: '#c3d2d0',
};

// Old brick laid in pairs, mossy in the joints, with a drain in the middle.
const BRICK = {
  paint(g, w, h) {
    const r = rng(63), k = h / (ROOM.d * PPU), size = 0.5 * PPU;
    g.fillStyle = '#2a2018'; g.fillRect(0, 0, w, h);
    for (let row = 0, y = 0; y < h; row++, y += size * k) {
      for (let col = 0, x = 0; x < w; col++, x += size) {
        const flat = (row + col) % 2 === 0;
        for (let i = 0; i < 2; i++) {
          g.fillStyle = `hsl(${12 + r() * 14},${30 + r() * 18}%,${24 + r() * 12}%)`;
          if (flat) g.fillRect(x + 1.5, y + i * size * k / 2 + 1, size - 3, size * k / 2 - 2);
          else g.fillRect(x + i * size / 2 + 1.5, y + 1, size / 2 - 3, size * k - 2);
        }
      }
    }
    for (let i = 0; i < 700; i++) {                                        // moss
      g.fillStyle = `hsla(${110 + r() * 45},40%,${18 + r() * 18}%,.55)`;
      g.beginPath(); g.ellipse(Math.round(r() * w / size) * size + r() * 8 - 4, r() * h, 2 + r() * 6, 1 + r() * 3, 0, 0, 7); g.fill();
    }
    const dx = 5.9 * PPU, dy = h * (1 - 1.9 / ROOM.d);
    g.fillStyle = '#1b1512'; g.beginPath(); g.ellipse(dx, dy, 24, 24 * k, 0, 0, 7); g.fill();
    g.strokeStyle = '#7b7466'; g.lineWidth = 2;
    for (let i = -16; i <= 16; i += 8) { g.beginPath(); g.moveTo(dx + i, dy - 13); g.lineTo(dx + i, dy + 13); g.stroke(); }
  },
};

// The night sky, seen through the glass roof.
function backdrop(g) {
  const r = rng(64), ground = toScreen(0, ROOM.d, 0).y, x0 = toScreen(0, 0).x, w = ROOM.w * PPU;
  nightSky(g, r, ground, 7.6);
  const top = toScreen(0, ROOM.d, ROOM.wallH).y;
  g.strokeStyle = 'rgba(195,210,208,.75)'; g.lineWidth = 5;
  for (let i = 0; i <= 10; i++) {                                          // ribs leaning in to the ridge
    const x = x0 - 80 + (w + 160) * i / 10;
    g.beginPath(); g.moveTo(x, top); g.lineTo(640 + (x - 640) * .72, 0); g.stroke();
  }
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, top * .45); g.lineTo(1280, top * .45); g.stroke();
}

const has = (room, id) => room.game.mod.inventory.has(id);
const knows = (room) => room.game.mod.powers.has('bloom');

// A prop that shows a second picture, rendered in the same frame, once `flag` is set.
function changes(prop, sprite, flag) {
  const draw = prop.draw;
  prop.draw = (ctx, room) => {
    if (!room.game.flags[flag]) return draw(ctx, room);
    ctx.drawImage(sprite.dirs[0].img, prop.rect.x, prop.rect.y, prop.rect.w, prop.rect.h);
  };
  return prop;
}

export const buildGreenhouse = sprites => makeRoom(definition(sprites), () => {
  const props = [];

  const step = makeSprite({ id: 'glass-door', name: 'Door to the garden', solid: false, ...DOOR, w: 2.2, d: 0.6, h: 0.3,
    use: { x: DOOR.x, y: 0.45 },
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('garden'); } }, sprites.gateStep);
  step.sortY = ROOM.d;                                // flat on the ground: anyone standing on it is drawn over it
  props.push(step);

  props.push(changes(makeSprite({ id: 'planter', name: 'Planter', ...PLANTER, w: 2.2, d: 0.9, h: 0.65,
    use: { x: PLANTER.x, y: 2.4 },
    onUse: (room) => {
      const f = room.game.flags;
      if (!f.watered) return room.speak('greenhouse.planter.dry');
      if (f.sageTaken) return room.speak('greenhouse.planter.after');
      f.sageTaken = true;
      room.game.mod.inventory.add('sage');
      room.game.sound.play('select');
      room.speak('greenhouse.sage');
    },
    onItem: (room, h, p) => {
      if (room.game.flags.watered || h.type !== 'inventory') return false;
      if (h.id === 'wateringCan') { room.speak('greenhouse.planter.emptycan'); return true; }
      if (h.id !== 'wateringCanFull') return false;
      room.game.flags.watered = true;
      room.game.mod.inventory.remove('wateringCanFull');
      room.game.sound.play('pour');
      room.burst(p.center.x, p.center.y - 30, 60, '150,210,255');
      room.speak('greenhouse.planter.water');
      return true;
    } }, sprites.planterDry), sprites.planterWet, 'watered'));
  const planter = props[props.length - 1];
  props.push(hide(sprites, planter, { place: 'greenhouse', spot: { x: 5.2, y: 3.15, z: .85 }, use: { x: 5.9, y: 2.6 },
    found: (ctx, room) => {                                        // the shoot that lifted it
      const foot = toScreen(5.2, 3.2, .5), top = toScreen(5.2, 3.15, .8);
      ctx.strokeStyle = '#4fae5a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(foot.x, foot.y); ctx.quadraticCurveTo(foot.x - 12, (foot.y + top.y) / 2, top.x, top.y + 8); ctx.stroke();
    } }));

  props.push(lining(sprites, 'moss', { x: 6.5, y: 2.25 }, { x: 5.9, y: 2.0 }));

  props.push(makeSprite({ id: 'butt', name: 'Water butt', ...BUTT, w: 0.9, d: 0.85, h: 0.9,
    use: { x: 2.4, y: 3.9 },
    onUse: (room) => room.speak('greenhouse.butt'),
    onItem: (room, h) => {
      if (h.type !== 'inventory') return false;
      if (h.id === 'wateringCanFull') { room.speak('greenhouse.butt.full'); return true; }
      if (h.id !== 'wateringCan') return false;
      room.game.mod.inventory.remove('wateringCan');
      room.game.mod.inventory.add('wateringCanFull');
      room.game.sound.play('pour');
      room.speak('greenhouse.butt.fill');
      return true;
    } }, sprites.rainButt));

  props.push(changes(makeSprite({ id: 'sprite', name: 'Jade sprite', ...SPRITE, w: 1.0, d: 0.85, h: 1.65,
    use: { x: 6.25, y: 3.0 },
    onUse: (room, p) => {
      const f = room.game.flags;
      if (!f.watered) return room.speak('greenhouse.sprite.asleep');
      if (!knows(room)) return room.game.push(new BloomScene({ leaf: sprites.lessonLeaf, buds: [0, 1, 2, 3].map(n => sprites[`lessonBud${n}`]) }), p.center);
      if (!f.fireflyAsked) { f.fireflyAsked = true; return room.speak('greenhouse.fireflies.ask'); }
      const found = FIREFLIES.find(([flag]) => f[flag] && !f[`${flag}Given`]);
      const given = () => FIREFLIES.filter(([flag]) => f[`${flag}Given`]).length;
      if (found) {
        f[`${found[0]}Given`] = true;
        room.game.sound.play('select');
        room.burst(p.center.x, p.center.y - 30, 40);
        if (given() < FIREFLIES.length) return room.speak(found[1]);
        room.game.mod.inventory.add('fireflyJar');
        return room.speakAll('greenhouse.fireflies.all', 'greenhouse.sprite.nightlights');
      }
      if (given() === FIREFLIES.length) return room.speak('greenhouse.fireflies.done');
      room.speak(given() ? 'greenhouse.fireflies.more' : 'greenhouse.fireflies.waiting');
    } }, sprites.jadeSpriteAsleep), sprites.jadeSprite, 'watered'));

  props.push(makeSprite({ id: 'bench', name: 'Potting bench', x: 2.6, y: 5.45, w: 1.9, d: 0.6, h: 1.3,
    use: { x: 2.8, y: 4.6 },
    onUse: (room) => room.speak('greenhouse.bench') }, sprites.pottingBench));

  props.push(makeSprite({ id: 'fern', name: 'Fern', x: 8.7, y: 5.2, w: 1.0, d: 0.8, h: 1.7,
    use: { x: 8.4, y: 4.3 },
    onUse: (room) => room.speak('greenhouse.fern') }, sprites.giantFern));

  props.push(makeSprite({ id: 'shrub', name: 'Jade shrub', x: 1.1, y: 1.9, w: 0.75, d: 0.6, h: 1.3,
    use: { x: 2.0, y: 1.8 },
    onUse: (room) => room.speak('greenhouse.shrub') }, sprites.jadeShrub));

  props.push(makeSprite({ id: 'seedlings', name: 'Seedling boxes', x: 8.3, y: 1.6, w: 2.4, d: 1.1, h: 0.4,
    use: { x: 6.9, y: 1.5 },
    onUse: (room) => room.speak('greenhouse.seedlings') }, sprites.seedBeds));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 3.4, y: 1.5,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('greenhouse'),
    hints: (room) => {
      const f = room.game.flags;
      if (huntHint(f, 'greenhouse')) return huntHint(f, 'greenhouse');
      if (liningHint(f, 'moss')) return liningHint(f, 'moss');
      if (!f.watered) {
        if (has(room, 'wateringCanFull')) return ['frog.green.bed'];
        return [has(room, 'wateringCan') ? 'frog.green.butt' : 'frog.green.nocan'];
      }
      if (!knows(room)) return ['frog.green.sprite'];
      if (!f.sageTaken) return ['frog.green.sage'];
      return ['frog.green.done'];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-greenhouse',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { garden: { x: DOOR.x, y: 0.9, dir: 4 } },
    wallLook: GLASS,
    floorLook: BRICK,
    backdrop,
    decor: [3.9, 5.8, 7.4].map(x => ({ sprite: sprites.hangingBasket, x, z0: 1.05 })),
    window: { x: 6.6 },                                    // moonlight on the bricks
    lights: [{ x: PLANTER.x, y: PLANTER.y, z: 0.5, r: 260 }, { x: SPRITE.x, y: 3.5, z: 0.8, r: 240 }, { x: BUTT.x, y: 4.0, z: 0.8, r: 200 },
      { x: 2.8, y: 4.9, z: 1.0, r: 220 }, { x: 8.6, y: 4.8, z: 1.0, r: 210 }, { x: 5.8, y: 5.4, z: 1.6, r: 200 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 170 }, { x: 1.3, y: 1.9, z: 0.8, r: 160 }],
    onArrive(room) {
      if (room.game.flags.seenGreenhouse) return;
      room.game.flags.seenGreenhouse = true;
      room.speak('greenhouse.enter');
    },
    onResume(room, result) {
      if (!result?.bloom) return;
      const c = room.props.find(p => p.id === 'sprite').center;
      room.burst(c.x, c.y, 70, '140,255,170');
      room.speakAll('greenhouse.learned', 'greenhouse.sprite.moss');
    },
  };
}
