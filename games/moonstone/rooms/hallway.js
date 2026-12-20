// The upstairs hallway: the bedroom, the tower (with the library in it) and the courtyard all open off it.
import { makeSprite, makeWallSpot } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { inWall } from '../../../engine/core/walldecor.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { PortraitScene } from '../closeups/portrait.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 9, d: 6, wallH: 2.6, spawn: { x: 1.2, y: 4.8 } };
const BEDROOM = { x: 1.2, w: 1.3, h: 2.2 }, TOWER = { x: 4.7, w: 1.35, h: 2.25 }, COURT = { x: 7.5, w: 1.6, h: 2.3 };
const PORTRAIT = { x: 2.8, z0: 1.0, w: 0.8, h: 1.36 };

// Teal paper with pale stripes, and little gilt moons and stars set between them.
const WALLS = {
  paint: '#2e4a57', side: ['#2a434f', '#253c47'],
  paper(g, w, h) {
    for (let x = 0, col = 0; x < w; x += 34, col++) {
      g.fillStyle = 'rgba(190,230,225,.07)'; g.fillRect(x, 0, 14, h);
      g.fillStyle = 'rgba(214,176,90,.22)'; g.fillRect(x + 14, 0, 1.5, h);
      for (let y = col % 2 ? 26 : 10, row = 0; y < h - 4; y += 32, row++) {
        g.strokeStyle = g.fillStyle = 'rgba(226,190,100,.34)';
        if ((row + col) % 2) { g.lineWidth = 2; g.beginPath(); g.arc(x + 25, y, 4, 0.6, 4.4); g.stroke(); }
        else { g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 1.3 : 4.5; g.lineTo(x + 25 + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
      }
    }
  },
};

export const buildHallway = sprites => makeRoom(definition(sprites), () => {
  const props = [];
  const wall = def => makeWallSpot({ lean: 0, ...def }, ROOM.d, ROOM.w, ROOM.wallH);

  props.push(makeSprite({ id: 'runner', flat: true, solid: false, x: 4.6, y: 2.9, w: 2.8, d: 2.9, h: 0.07 }, sprites.rug));

  props.push(wall({ id: 'bedroom-door', name: 'Bedroom door', ...BEDROOM,
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('bedroom'); } }));

  props.push(wall({ id: 'tower-door', name: 'Tower door', ...TOWER,
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('library'); } }));

  props.push(wall({ id: 'courtyard-door', name: 'Courtyard door', ...COURT,
    onUse: (room) => {
      if (!room.game.flags.courtyardOpen) return room.speak('hall.courtyard.stuck');
      room.game.sound.play('door');
      room.game.travel('courtyard');
    },
    onItem: (room, h) => {
      if (room.game.flags.courtyardOpen || (h.id !== 'loosen' && h.id !== 'gardenKey')) return false;
      if (h.id === 'loosen') { room.speak('hall.courtyard.loosen'); return true; }
      room.game.flags.courtyardOpen = true;
      room.game.mod.inventory.remove('gardenKey');
      room.game.sound.play('lock-turn');
      room.speak('hall.courtyard.unlock');
      return true;
    } }));

  props.push(wall({ id: 'portrait', name: 'Portrait', ...PORTRAIT, use: { x: PORTRAIT.x, y: 4.7 },
    onUse: (room, p) => room.game.push(new PortraitScene(sprites.ottoline), p.center),
    onItem: (room, h, p) => {
      if (h.id !== 'spectacles') return false;
      room.game.mod.inventory.remove('spectacles');
      room.game.flags.spectacles = 'done';
      room.game.push(new PortraitScene(sprites.ottoline, { thanks: true }), p.center);
      return true;
    } }));

  props.push(makeSprite({ id: 'side-table', name: 'Side table', x: PORTRAIT.x, y: 5.7, w: 0.78, d: 0.46, h: 1.1,
    use: { x: 2.1, y: 4.8 },
    onUse: (room) => room.speak('hall.table') }, sprites.sideTable));

  props.push(makeSprite({ id: 'lamp', name: 'Lamp', x: 6.0, y: 5.55, w: 0.4, d: 0.4, h: 1.45,
    use: { x: 6.0, y: 4.7 },
    onUse: (room) => room.speak('hall.lamp') }, sprites.gemLamp));

  props.push(makeSprite({ id: 'armour', name: 'Suit of armour', x: 0.6, y: 2.9, w: 0.9, d: 0.56, h: 2.2,
    use: { x: 1.6, y: 2.7 },
    onUse: (room) => room.speak('hall.armour') }, sprites.armour));

  props.push(makeSprite({ id: 'plant', name: 'Potted plant', x: 8.35, y: 3.4, w: 0.56, d: 0.54, h: 0.92,
    use: { x: 7.45, y: 3.2 },
    onUse: (room) => room.speak('hall.plant') }, sprites.plant));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 2.2, y: 3.6,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('hallway'),
    hints: (room) => room.game.mod.inventory.has('spectacles') ? ['frog.hall.specs']
      : room.game.flags.courtyardOpen ? ['frog.hall.open']
      : room.game.mod.inventory.has('gardenKey') ? ['frog.hall.key'] : ['frog.hall.1', 'frog.hall.2', 'frog.hall.3'],
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-hallway',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { bedroom: { x: BEDROOM.x, y: 4.8, dir: 0 }, library: { x: TOWER.x, y: 4.8, dir: 0 }, courtyard: { x: COURT.x, y: 4.8, dir: 0 } },
    wallLook: WALLS,
    decor: [inWall(sprites.doorJuniper, BEDROOM.x), inWall(sprites.doorTower, TOWER.x), inWall(sprites.doorCourt, COURT.x),
      { sprite: sprites.banner, x: 3.58, z0: 0.55 }, { sprite: sprites.pictures, x: 6.02, z0: 1.18 },
      { sprite: sprites.portrait, x: PORTRAIT.x, z0: PORTRAIT.z0 },
      { sprite: sprites.sconce, x: 0.3, z0: 1.4 }, { sprite: sprites.sconce, x: 8.7, z0: 1.4 }],
    glows: [{ x: 0.15, y: 5.9, z: 1.9, r: 80 }, { x: 8.55, y: 5.9, z: 1.9, r: 80 }],
    lights: [{ x: 0.9, y: 5.2, z: 1.2, r: 220 }, { x: 8.1, y: 5.2, z: 1.2, r: 220 }, { x: 3.0, y: 4.8, z: 1.0, r: 200 }, { x: 4.6, y: 2.2, z: 0.3, r: 240 }],
    onArrive(room) {
      if (room.game.flags.seenHallway) return;
      room.game.flags.seenHallway = true;
      room.speak('hall.enter');
    },
  };
}
