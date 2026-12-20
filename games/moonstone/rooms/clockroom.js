// The clock room: frozen gears, the great clock seen from behind, the flooded lift up to the rafters, and the
// Heartstone's empty cradle.
import { makeSprite, makeWallSpot, stamp } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { ClockScene, drawDial } from '../closeups/clock.js';
import { Cutscene } from '../../../engine/core/cutscene.js';
import { STONE, floor } from './towerlook.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 10, d: 5.6, wallH: 2.6, spawn: { x: 5, y: 0.9 } };
const DOOR = { x: 5, y: 0.32 }, GEARS = { x: 1.9, y: 4.5 }, LIFT = { x: 8.2, y: 4.0 }, CRADLE = { x: 4.9, y: 2.9 };
const STRIKES = [1.6, 3.2], REPLAY = 5.5;          // the bell struck two

const knows = (room, id) => room.game.mod.powers.has(id);
const spell = (h, id) => h.type === 'powers' && h.id === id;

// Frost and icicles hanging on the gears.
function frost(ctx, p, f, room) {
  if (room.game.flags.gearsThawed) return;
  const c = p.center;
  ctx.save();
  ctx.fillStyle = 'rgba(190,230,255,.4)';
  for (const [dx, dy, r] of [[-38, 6, 34], [20, -20, 26], [30, 24, 22], [-8, -30, 18]]) { ctx.beginPath(); ctx.arc(c.x + dx, c.y + dy, r, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(225,245,255,.92)';
  for (const [dx, dy, len] of [[-66, -44, 26], [-44, -44, 40], [-12, -44, 22], [16, -44, 34], [46, -44, 20], [64, -44, 30], [-30, 34, 18], [34, 40, 16]]) {
    ctx.beginPath(); ctx.moveTo(c.x + dx - 5, c.y + dy); ctx.lineTo(c.x + dx + 5, c.y + dy); ctx.lineTo(c.x + dx, c.y + dy + len); ctx.fill();
  }
  ctx.restore();
}

export const buildClockRoom = sprites => makeRoom(definition(sprites), () => {
  const props = [];
  let ghost = null;                                  // when the cradle's memory began to play

  const step = makeSprite({ id: 'stair-down', name: 'Stair down', solid: false, ...DOOR, w: 1.9, d: 0.6, h: 0.1,
    use: { x: DOOR.x, y: 0.45 },
    onUse: (room) => { room.game.sound.play('step'); room.game.travel('towerstairs'); } }, sprites.hallStep);
  step.sortY = ROOM.d;
  props.push(step);

  props.push(makeWallSpot({ id: 'clock', name: 'The great clock', lean: 0, x: 4.9, w: 1.7, z0: 0.45, h: 2.0, use: { x: 3.7, y: 4.4 },
    onUse: (room, p) => {
      const f = room.game.flags;
      if (f.clockSet) return room.speak('tower.clock.after');
      if (!f.gearsThawed) return room.speak('tower.clock.stuck');
      room.game.push(new ClockScene(), p.center);
    },
    paint: (ctx, p, room) => {
      const set = room.game.flags.clockSet;
      ctx.save(); ctx.translate(p.center.x, p.center.y);
      drawDial(ctx, 62, set ? 2 : 12, set ? 4 : 0);
      ctx.restore();
    } }, ROOM.d, ROOM.w, ROOM.wallH));

  props.push(makeSprite({ id: 'gears', name: 'Gears', ...GEARS, w: 2.0, d: 0.5, h: 1.75,
    use: { x: 2.3, y: 3.5 },
    onUse: (room) => room.speak(room.game.flags.gearsThawed ? 'tower.gears.free' : 'tower.gears.frozen'),
    onItem: (room, h, p) => {
      if (room.game.flags.gearsThawed || !spell(h, 'kindle')) return false;
      room.game.flags.gearsThawed = true;
      room.game.sound.play('gears');
      room.burst(p.center.x, p.center.y, 80, '255,170,90');
      room.speak('tower.gears.thaw');
      return true;
    },
    overlay: frost }, sprites.gears));

  const lift = makeSprite({ id: 'lift', name: 'Lift', ...LIFT, w: 1.45, d: 1.05, h: 2.6,
    use: { x: 7.6, y: 2.8 },
    onUse: (room) => {
      const f = room.game.flags;
      if (!f.liftDrained) return room.speak('tower.lift.flooded');
      if (!f.clockSet) return room.speak('tower.lift.slack');
      room.game.sound.play('gears');
      room.game.travel('rafters');
    },
    onItem: (room, h, p) => {
      if (room.game.flags.liftDrained || !spell(h, 'flow')) return false;
      room.game.flags.liftDrained = true;
      room.game.sound.play('drain');
      room.burst(p.center.x, p.center.y + 40, 70, '150,210,255');
      room.speak('tower.lift.drain');
      return true;
    } }, sprites.liftDry);
  const dry = lift.draw;
  lift.draw = (ctx, room) => {
    if (room.game.flags.liftDrained) return dry(ctx, room);
    ctx.drawImage(sprites.liftFlooded.dirs[0].img, lift.rect.x, lift.rect.y, lift.rect.w, lift.rect.h);
  };
  props.push(lift);

  props.push(makeSprite({ id: 'cradle', name: 'The cradle', ...CRADLE, w: 1.05, d: 1.0, h: 1.0,
    use: { x: 4.9, y: 1.85 },
    onUse: (room, p) => {
      const f = room.game.flags;
      if (f.ended) return room.speak('tower.cradle.after');
      if (f.stonePlaced) return room.speak('tower.cradle.ready');
      room.speakAll('tower.cradle.empty', 'tower.cradle.plate', ...(f.boilerLit ? ['tower.cradle.pipe'] : []));
    },
    onItem: (room, h, p) => {
      const f = room.game.flags;
      if (h.type === 'inventory' && h.id === 'heartstone') {
        f.stonePlaced = true;
        room.game.mod.inventory.remove('heartstone');
        room.game.sound.play('select');
        room.speak('tower.cradle.placed');
        return true;
      }
      if (spell(h, 'mend') && f.stonePlaced && !f.ended) {
        room.game.sound.play('mend');
        const fireflies = !!(f.jarHung || room.game.mod.inventory.has('fireflyJar')), { cutscenes } = room.game;
        room.game.push(new Cutscene({
          ...cutscenes.ending, shots: cutscenes.ending.shots.filter(s => s.when !== 'fireflies' || fireflies),
          title: room.game.line('ui.end.title'), result: { ended: true },
        }), p.center);
        return true;
      }
      if (spell(h, 'recall') && !f.stonePlaced && !f.stoneHeld && !f.ended) {
        ghost = { at: room.t, struck: 0 };
        room.game.sound.play('recall');
        room.speak('tower.cradle.recall');
        return true;
      }
      return false;
    },
    overlay: (ctx, p, f, room) => {
      if (room.game.flags.stonePlaced) {
        const a = toScreen(CRADLE.x, CRADLE.y, 1.1);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(a.x, a.y, 4, a.x, a.y, 70 + Math.sin(room.t * 2) * 8);
        g.addColorStop(0, 'rgba(255,150,170,.6)'); g.addColorStop(1, 'rgba(255,120,150,0)');
        ctx.fillStyle = g; ctx.fillRect(a.x - 80, a.y - 80, 160, 160);
        ctx.restore();
        stamp(ctx, sprites.heartstone, a.x, a.y - 4);
      }
      if (!ghost) return;
      const age = room.t - ghost.at;
      if (age > REPLAY) { ghost = null; return; }
      if (ghost.struck < STRIKES.length && age > STRIKES[ghost.struck]) { ghost.struck++; room.game.sound.play('bell'); }
      const a = toScreen(CRADLE.x - .8, CRADLE.y, 0);
      ctx.save(); ctx.filter = 'brightness(1.3) saturate(.5)';
      stamp(ctx, sprites.willow, a.x, a.y - 55, { alpha: .65 * Math.min(1, age, REPLAY - age) });
      ctx.restore();
      for (const at of STRIKES) {                    // each stroke of the bell, seen as a ring spreading from above
        const k = (age - at) / 1.2;
        if (k < 0 || k > 1) continue;
        const b = toScreen(CRADLE.x, CRADLE.y, 2.1);
        ctx.strokeStyle = `rgba(255,225,140,${1 - k})`; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(b.x, b.y, 12 + k * 70, 0, 7); ctx.stroke();
        ctx.fillStyle = `rgba(255,225,140,${1 - k})`;                                          // and a little bell
        ctx.beginPath(); ctx.moveTo(b.x - 13, b.y + 10); ctx.quadraticCurveTo(b.x - 9, b.y - 16, b.x, b.y - 16); ctx.quadraticCurveTo(b.x + 9, b.y - 16, b.x + 13, b.y + 10); ctx.fill();
        ctx.beginPath(); ctx.arc(b.x, b.y + 14, 4, 0, 7); ctx.fill();
      }
    } }, sprites.stoneCradle));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 3.2, y: 1.5,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('clockroom'),
    hints: (room) => {
      const f = room.game.flags, bag = room.game.mod.inventory;
      if (f.ended) return ['frog.end'];
      if (f.stonePlaced) return ['frog.clockroom.mend'];
      if (bag.has('heartstone')) return ['frog.clockroom.stone'];
      if (!f.gearsThawed) return ['frog.clockroom.gears'];
      if (!f.liftDrained) return ['frog.clockroom.lift'];
      if (!f.clockSet) return ['frog.clockroom.clock'];
      return ['frog.clockroom.up'];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-clock',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { towerstairs: { x: DOOR.x, y: 0.9, dir: 4 }, rafters: { x: 7.6, y: 2.8, dir: 0 } },
    wallLook: STONE(81),
    floorLook: floor(ROOM, 82, 222, 12, 21, 0.55),
    window: { x: 6.7 },
    decor: [{ sprite: sprites.window, x: 6.7, z0: 1.0 }, ...[0.4, 9.6].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
    glows: [0.4, 9.6].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 85 })),
    lights: [{ x: GEARS.x, y: 4.2, z: 1.0, r: 240 }, { x: CRADLE.x, y: CRADLE.y, z: 0.8, r: 260 }, { x: LIFT.x, y: 3.8, z: 1.0, r: 240 },
      { x: 4.9, y: 5.4, z: 1.2, r: 200 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 180 }],
    onArrive(room) {
      if (room.game.flags.seenClockRoom) return;
      room.game.flags.seenClockRoom = true;
      room.speak('tower.clockroom.enter');
    },
    onResume(room, result) {
      if (result?.clock) {
        room.game.flags.clockSet = true;
        const c = room.props.find(p => p.id === 'clock').center;
        room.burst(c.x, c.y, 70);
        room.speak('tower.clock.right');
      }
      if (result?.ended) {
        room.game.flags.ended = true;
        room.speak('end.after');
      }
    },
  };
}
