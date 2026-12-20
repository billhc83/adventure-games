// The library, on the ground floor of the tower: the sealed shelf of moon books, the clues to it, the globe
// with the map in its moss, and the stairs up to the clock tower.
import { makeSprite, makeWallSpot, stamp } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { ShelfScene } from '../closeups/shelf.js';
import { PaperScene } from '../closeups/papers.js';
import { inWall, drawWallDecor } from '../../../engine/core/walldecor.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 9, d: 6, wallH: 2.6, spawn: { x: 1.1, y: 4.8 } };
const HALL = { x: 1.1, w: 1.2, h: 2.15 };
const STAIR = { x: 7.85, w: 1.5, h: 2.25 };          // the doorway to the spiral stair
const SCONCES = [.25, 6.55];

const scrap = (moons) => (room, p) => room.game.push(new PaperScene({ line: 'library.scrap', moons }), p.center);

export const buildLibrary = sprites => makeRoom(definition(sprites), () => {
  const props = [];

  props.push(makeSprite({ id: 'rug', flat: true, solid: false, x: 4.4, y: 2.7, w: 2.8, d: 2.9, h: 0.07 }, sprites.rug));

  props.push(makeWallSpot({ id: 'hall-door', name: 'Hallway door', lean: 0, ...HALL,
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('hallway'); } }, ROOM.d, ROOM.w, ROOM.wallH));

  props.push(makeSprite({ id: 'bookshelf', name: 'Bookshelf', x: 2.66, y: 5.5, w: 1.68, d: 0.5, h: 2.3,
    use: { x: 2.66, y: 4.7 },
    onUse: scrap([.125, .25, .5]),
    overlay: (ctx, p, f) => stamp(ctx, sprites.noteShelf, f.x + 44, f.y - 30, { turn: .07, shadow: .5 }) }, sprites.libraryShelf));

  props.push(makeSprite({ id: 'sealed-shelf', name: 'Sealed shelf', x: 4.5, y: 5.5, w: 1.68, d: 0.5, h: 2.3,
    use: { x: 4.5, y: 4.7 },
    onUse: (room, p) => room.game.push(room.game.flags.shelfOpen ? new PaperScene({ line: 'library.recipe' }) : new ShelfScene(), p.center),
    overlay: (ctx, p, f, room) => {
      if (room.game.flags.shelfOpen) stamp(ctx, sprites.drawer, f.x, f.y - 3, { scale: .88 });     // the little drawer, pulled out
    } }, sprites.sealedShelf));

  props.push(makeSprite({ id: 'ladder', name: 'Rolling ladder', x: 5.9, y: 5.56, w: 0.95, d: 0.85, h: 2.19,
    use: { x: 5.9, y: 4.6 },
    onUse: scrap([.875, 0, .125]),
    overlay: (ctx, p, f) => stamp(ctx, sprites.noteLadder, f.x + 2, f.y - 83, { shadow: .4 }) }, sprites.ladder));

  props.push(makeWallSpot({ id: 'stairs', name: 'Stair door', lean: 0, ...STAIR, z0: -.4, h: STAIR.h + .5, use: { x: STAIR.x, y: 5.3 },
    onUse: (room) => {
      if (!room.game.flags.stairMended) return room.speak('library.stairs');
      room.game.sound.play('door');
      room.game.travel('towerstairs');
    },
    onItem: (room, h, p) => {
      if (h.type !== 'powers' || h.id !== 'mend' || room.game.flags.stairMended) return false;
      room.game.flags.stairMended = true;
      room.game.sound.play('mend');
      room.burst(p.center.x, p.center.y, 90, '216,242,255');
      room.speak('library.stairs.mended');
      return true;
    },
    paint: (ctx, p, room) => {                            // the fallen stones, until Mend puts them back
      if (!room.game.flags.stairMended) drawWallDecor(ctx, inWall(sprites.stairRubble, STAIR.x), ROOM.w, ROOM.d, ROOM.wallH);
    } }, ROOM.d, ROOM.w, ROOM.wallH));

  props.push(makeSprite({ id: 'desk', name: 'Reading desk', x: 6.6, y: 2.3, w: 1.3, d: 0.7, h: 1.09,
    use: { x: 6.6, y: 1.4 },
    onUse: (room, p) => room.game.push(new PaperScene({ line: 'library.note' }), p.center),
    onItem: (room, h, p) => {
      if (h.type !== 'powers' || h.id !== 'kindle' || room.game.flags.fireflyLamp) return false;
      room.game.flags.fireflyLamp = true;
      room.game.sound.play('stove-light');
      room.burst(p.center.x + 26, p.center.y - 30, 60, '255,230,130');
      room.speak('library.lamp.lit');
      return true;
    },
    overlay: (ctx, p, f) => stamp(ctx, sprites.noteDesk, f.x - 22, f.y - 44, { shadow: .45 }) }, sprites.readingDesk));

  props.push(makeSprite({ id: 'chair', name: 'Reading chair', x: 3.5, y: 2.6, w: 0.7, d: 0.6, h: 1.33,
    use: { x: 3.5, y: 1.7 },
    onUse: scrap([.5, .75, .875]),
    overlay: (ctx, p, f) => stamp(ctx, sprites.noteChair, f.x + 3, f.y - 32, { shadow: .45 }) }, sprites.readingChair));

  props.push(makeSprite({ id: 'globe', name: 'Globe', x: 1.2, y: 2.4, w: 0.63, d: 0.55, h: 1.2,
    use: { x: 2.1, y: 2.3 },
    onUse: (room) => {
      if (room.game.mod.map.owned) return room.speak('library.globe.again');
      room.game.mod.map.give();
      room.game.sound.play('paper');
      room.speak('library.globe');
    } }, sprites.globe));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 2.2, y: 3.8,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('library'),
    hints: (room) => {
      if (room.game.flags.stairMended) return ['frog.lib.tower'];
      if (room.game.mod.powers.has('mend')) return ['frog.lib.rubble'];
      if (!room.game.flags.shelfOpen) return ['frog.lib.1', 'frog.lib.2', 'frog.lib.3'];
      if (!room.game.mod.map.owned) return ['frog.lib.globe'];
      return ['frog.lib.done'];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-library',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { hallway: { x: HALL.x, y: 4.8, dir: 0 }, towerstairs: { x: STAIR.x, y: 4.8, dir: 0 } },
    decor: [inWall(sprites.doorTower, HALL.x), inWall(sprites.stairDoor, STAIR.x),
      ...SCONCES.map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
    glows: [...SCONCES.map(x => ({ x: x - .15, y: 5.9, z: 1.9, r: 80 })), { x: 7.05, y: 2.3, z: 1.35, r: 55 }],
    lights: [{ x: 0.9, y: 5.2, z: 1.2, r: 200 }, { x: 4.4, y: 4.8, z: 1.0, r: 230 }, { x: 6.6, y: 2.4, z: 0.8, r: 230 }, { x: 2.4, y: 2.4, z: 0.3, r: 200 }, { x: STAIR.x, y: 5.9, z: 1.1, r: 120 }],
    onArrive(room) {
      if (room.game.flags.seenLibrary) return;
      room.game.flags.seenLibrary = true;
      room.speakAll('library.enter', 'library.story');
    },
    onResume(room, result) {
      if (!result?.shelf) return;
      room.game.mod.inventory.add('gardenKey');
      room.game.mod.inventory.add('recipeCard');
      const c = room.props.find(p => p.id === 'sealed-shelf').center;
      room.burst(c.x, c.y, 60);
      // the card is shown as soon as the line is done, so the player knows what they are carrying
      room.speakAll('library.shelf.open', () => room.game.push(new PaperScene({ line: 'library.recipe' }), c));
    },
  };
}
