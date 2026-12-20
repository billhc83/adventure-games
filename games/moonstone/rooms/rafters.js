// The rafters: the old owl nest where Willow's sleepwalk ended, with Pennywhistle sitting on the Heartstone as
// if it were their own egg. Recall shows where to look, and the owl takes a warm pebble in trade.
import { makeSprite, stamp } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { toScreen } from '../../../engine/core/proj.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { ITEMS } from '../items.js';
import { BOARDS, floor } from './towerlook.js';
import { lining, liningHint } from './pickup.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 8.5, d: 5, wallH: 2.6, spawn: { x: 4.2, y: 0.9 } };
const DOOR = { x: 4.2, y: 0.32 }, POST = { x: 2.6, y: 4.1 }, NEST = { x: 6.3, y: 3.6 };
const HEAP = { x: 1.3, y: 3.1 };
const REPLAY = 5;

export const buildRafters = sprites => makeRoom(definition(sprites), () => {
  const props = [];
  let ghost = null;

  const step = makeSprite({ id: 'lift-down', name: 'Lift down', solid: false, ...DOOR, w: 1.9, d: 0.6, h: 0.1,
    use: { x: DOOR.x, y: 0.45 },
    onUse: (room) => { room.game.sound.play('gears'); room.game.travel('clockroom'); } }, sprites.hallStep);
  step.sortY = ROOM.d;
  props.push(step);

  props.push(makeSprite({ id: 'post', name: 'Old post', ...POST, w: 0.5, d: 0.45, h: 2.3,
    use: { x: 3.0, y: 3.2 },
    onUse: (room) => room.speak(room.game.flags.nestFound ? 'rafters.post.after' : 'rafters.post'),
    onItem: (room, h, p) => {
      const g = room.game;
      if (h.type === 'inventory' && h.id === 'fireflyJar') {
        g.flags.jarHung = true;
        g.mod.inventory.remove('fireflyJar');
        g.sound.play('select');
        lightJar(room);
        room.speak('rafters.jar');
        return true;
      }
      if (h.type !== 'powers' || h.id !== 'recall' || g.flags.nestFound) return false;
      g.flags.nestFound = true;
      ghost = room.t;
      g.sound.play('recall');
      room.speakAll('rafters.recall', 'rafters.asleep');
      return true;
    },
    overlay: (ctx, p, f, room) => {
      const mark = toScreen(POST.x, POST.y - .14, 1.05);
      if (!room.game.flags.nestFound) {                              // the old mark glints: something is remembered here
        const s = Math.max(0, Math.sin(room.t * 2.4)) * 11;
        ctx.save(); ctx.strokeStyle = '#d9b8ff'; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(mark.x - s, mark.y); ctx.lineTo(mark.x + s, mark.y); ctx.moveTo(mark.x, mark.y - s); ctx.lineTo(mark.x, mark.y + s); ctx.stroke(); ctx.restore();
      }
      if (room.game.flags.jarHung) {
        const a = toScreen(POST.x - .5, POST.y - .1, 1.6);
        ctx.save(); ctx.translate(a.x, a.y); ITEMS.fireflyJar.icon(ctx); ctx.restore();
      }
    } }, sprites.rafterPost));

  const nest = makeSprite({ id: 'nest', name: 'Owl nest', ...NEST, w: 1.0, d: 0.85, h: 0.9,
    use: { x: 5.3, y: 2.8 },
    onUse: (room) => {
      const f = room.game.flags;
      if (!f.nestFound) return room.speak('rafters.dark');
      if (f.stoneHeld) return room.speak('owl.happy');
      if (f.pebbleDown) return room.speak('owl.cold');
      if (f.owlMet) return room.speak('owl.again');
      f.owlMet = true;
      room.game.sound.play('hoot');
      room.speak('owl.first');
    },
    onItem: (room, h, p) => {
      const g = room.game, f = g.flags;
      if (!f.nestFound || f.stoneHeld) return false;
      if (h.type === 'inventory' && h.id === 'pebble') {
        f.owlMet = f.pebbleDown = true;
        g.mod.inventory.remove('pebble');
        g.sound.play('hoot');
        room.speak('owl.cold');
        return true;
      }
      if (h.type !== 'powers' || h.id !== 'kindle' || !f.pebbleDown) return false;
      f.stoneHeld = true;
      g.mod.inventory.add('heartstone');
      g.sound.play('stove-light');
      room.burst(p.center.x, p.center.y, 90, '255,190,120');
      room.speakAll('owl.swap', 'owl.sat');
      return true;
    } }, sprites.owlNest);
  const sticks = nest.draw;
  nest.draw = (ctx, room) => {
    const f = room.game.flags;
    sticks(ctx, room);
    const on = (z, dx = 0) => { const a = toScreen(NEST.x + dx, NEST.y - .2, z); return [a.x, a.y]; };
    if (f.nestFound) {
      stamp(ctx, sprites.owl, ...on(.55, .05), { shadow: .4 });
      if (!f.stoneHeld) stamp(ctx, sprites.heartstone, ...on(.25, -.3), { scale: .8, shadow: .4 });
      else stamp(ctx, sprites.moonPebble, ...on(.22, -.3), { shadow: .4 });
      if (f.pebbleDown && !f.stoneHeld) { const a = toScreen(NEST.x - .75, NEST.y - .45, .08); stamp(ctx, sprites.moonPebble, a.x, a.y, { shadow: .5 }); }
    }
    if (ghost !== null) {                                            // Willow, tucking the stone in
      const age = room.t - ghost;
      if (age > REPLAY) ghost = null;
      else {
        const a = toScreen(NEST.x - 1.0 + Math.min(1, age / 2) * .3, NEST.y, 0);
        ctx.save(); ctx.filter = 'brightness(1.3) saturate(.5)';
        stamp(ctx, sprites.willow, a.x, a.y - 55, { alpha: .65 * Math.min(1, age, REPLAY - age) });
        ctx.restore();
      }
    }
    if (!f.nestFound) {                                              // too dark up here to make out: only two eyes
      const [x, y] = on(.35);
      const g = ctx.createRadialGradient(x, y, 20, x, y, 120);
      g.addColorStop(0, 'rgba(4,2,10,.96)'); g.addColorStop(.6, 'rgba(4,2,10,.9)'); g.addColorStop(1, 'rgba(4,2,10,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 130, y - 130, 260, 260);
      if (room.t % 4 > .25) { ctx.fillStyle = '#f5b82a'; for (const dx of [-11, 11]) { ctx.beginPath(); ctx.arc(x + dx, y - 18, 4.5, 0, 7); ctx.fill(); } }
    }
  };
  nest.hit = (sx, sy) => { const a = toScreen(NEST.x, NEST.y - .2, .4); return Math.abs(sx - a.x) < 62 && Math.abs(sy - a.y) < 50; };
  props.push(nest);

  // The Headmistress, asleep behind the straw from the moment the post has shown where the night ended.
  const heap = makeSprite({ id: 'asleep', name: 'Straw', solid: false, ...HEAP, w: 1.3, d: 0.7, h: 0.4,
    use: { x: 2.0, y: 2.4 },
    onUse: (room) => { room.game.sound.play('snore'); room.speak('rafters.asleep'); } }, sprites.sleepingWillow);
  const straw = heap.draw;
  heap.draw = (ctx, room) => {
    heap.gone = !room.game.flags.nestFound || !!room.game.flags.ended;
    if (heap.gone) return;
    straw(ctx, room);
    const a = toScreen(HEAP.x - .45, HEAP.y, .5);
    ctx.save(); ctx.font = 'italic 20px Georgia, serif'; ctx.fillStyle = '#d9d2ff';
    for (let i = 0; i < 3; i++) {                                    // snores, drifting up
      const k = (room.t * .35 + i / 3) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI) * .8;
      ctx.fillText('z', a.x - k * 24, a.y - k * 52);
    }
    ctx.restore();
  };
  heap.gone = true;                                                  // until first drawn
  heap.hit = (sx, sy) => { const a = toScreen(HEAP.x, HEAP.y, .15); return !heap.gone && Math.abs(sx - a.x) < 62 && Math.abs(sy - a.y) < 34; };
  props.push(heap);

  props.push(lining(sprites, 'feather', { x: 4.3, y: 2.0 }, { x: 3.7, y: 1.8 }));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 2.2, y: 1.6,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('rafters'),
    hints: (room) => {
      const f = room.game.flags, bag = room.game.mod.inventory;
      if (!f.nestFound) return ['frog.rafters.post'];
      if (liningHint(f, 'feather')) return liningHint(f, 'feather');
      if (f.stoneHeld) return ['frog.rafters.down'];
      if (f.pebbleDown) return ['frog.rafters.warm'];
      if (!f.owlMet) return ['frog.rafters.owl'];
      return [bag.has('pebble') ? 'frog.rafters.pebble' : 'frog.rafters.egg'];
    },
  }));

  return props;
});

// The jar on its beam lights the whole loft.
function lightJar(room) {
  if (!room.def.lights.some(l => l.jar)) room.def.lights.push({ jar: true, x: 3.6, y: 3.2, z: 0.8, r: 420 });
}

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-rafters',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { clockroom: { x: DOOR.x, y: 0.9, dir: 4 } },
    wallLook: BOARDS,
    floorLook: floor(ROOM, 91, 16, 36, 15, 0.4),
    window: { x: 4.4 },
    decor: [{ sprite: sprites.window, x: 4.4, z0: 1.0 }],
    glows: [],
    lights: [{ x: POST.x, y: 3.8, z: 1.0, r: 220 }, { x: NEST.x, y: NEST.y, z: 0.4, r: 210 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 160 }],
    onArrive(room) {
      const f = room.game.flags;
      if (f.jarHung) lightJar(room);
      if (f.seenRafters) return;
      f.seenRafters = true;
      room.speak('rafters.enter');
    },
  };
}
