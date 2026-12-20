// The Headmistress's Study, behind the study door off the Fountain Court: her empty bed, her sleep journal, and on the desk the
// broken china nest that has to be made whole before her Mend page can be read.
import { makeSprite, stamp } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { makeCompanion } from '../../../engine/mechanics/companion/index.js';
import { ReplayScene } from '../closeups/replay.js';
import { MendScene, drawNest } from '../closeups/mend.js';
import { NoteScene } from '../closeups/note.js';
import { PLACES, taken } from './pieces.js';
import { leadFrom } from './follow.js';

const ROOM = { w: 9.5, d: 5.6, wallH: 2.6, spawn: { x: 4.8, y: 0.9 } };
const DOOR = { x: 4.8, y: 0.32 };
const BED = { x: 1.6, y: 4.3 }, DESK = { x: 6.6, y: 3.4 }, JOURNAL = { x: 4.1, y: 2.9 };
const RUG = { x: 4.8, y: 2.3, rx: 2.1, ry: 1.15 };

// Deep green paper with little gold moons and stars, over dark panelling.
const WALL = {
  face(g, w, h) {
    const r = rng(95), dado = h - 0.85 * PPU * COS;
    g.fillStyle = '#1f4440'; g.fillRect(0, 0, w, h);
    for (let y = 30, row = 0; y < dado - 16; y += 46, row++) for (let x = 24 + (row % 2) * 28; x < w; x += 56) {
      g.fillStyle = 'rgba(226,190,100,.34)';
      if ((row + Math.round(x / 56)) % 2) { g.beginPath(); g.arc(x, y, 7, .7, 5.3); g.arc(x + 4, y, 5.5, 4.9, 1.1, true); g.fill(); }
      else for (let a = 0; a < 4; a++) { g.beginPath(); g.ellipse(x, y, 1.3, 7, a * Math.PI / 4, 0, 7); g.fill(); }
    }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,10,10,${r() * .09})`; g.beginPath(); g.ellipse(r() * w, r() * dado, 3 + r() * 18, 2 + r() * 8, 0, 0, 7); g.fill(); }
    g.fillStyle = '#3a2014'; g.fillRect(0, dado, w, h - dado);
    for (let x = 6; x < w; x += 74) { g.fillStyle = 'rgba(255,215,170,.1)'; g.fillRect(x, dado + 14, 60, h - dado - 26); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 6, dado + 20, 48, h - dado - 38); }
    g.fillStyle = '#5a3520'; g.fillRect(0, dado - 7, w, 10); g.fillRect(0, 0, w, 14);
    g.fillStyle = 'rgba(226,190,100,.5)'; g.fillRect(0, dado - 7, w, 2); g.fillRect(0, 13, w, 2);
  },
  sideFace(g, quad) {                                                       // the same wall, seen edge on
    const dado = 0.85 / ROOM.wallH;
    quad(0, 1, 0, 1, '#163330');
    quad(0, 1, 0, dado, '#27150d');
    quad(0, 1, dado, dado + .03, '#432718');
    quad(0, 1, .95, 1, '#432718');
  },
  cap: '#3c6e66',
};

// Warm boards with a round-ended plum rug.
const FLOOR = {
  paint(g, w, h) {
    const r = rng(96), k = h / (ROOM.d * PPU), row = 0.36 * h / ROOM.d;
    g.fillStyle = '#20100a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += row) {
      for (let x = -r() * 90, len; x < w; x += len) {
        len = 100 + r() * 130;
        g.fillStyle = `hsl(${18 + r() * 10},${38 + r() * 10}%,${22 + r() * 9}%)`;
        g.fillRect(x + 1, y + 1, len - 2, row - 2);
      }
    }
    const cx = RUG.x * PPU, cy = h * (1 - RUG.y / ROOM.d), rx = RUG.rx * PPU, ry = RUG.ry * PPU * k;
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
    for (const [s, col] of [[1, '#c79a48'], [.95, '#3c1c52'], [.78, '#c79a48'], [.75, '#52286c'], [.34, '#c79a48'], [.31, '#3c1c52']]) { g.fillStyle = col; g.beginPath(); g.arc(0, 0, rx * s, 0, 7); g.fill(); }
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.fillStyle = 'rgba(226,190,100,.55)'; g.beginPath(); g.arc(Math.cos(a) * rx * .56, Math.sin(a) * rx * .56, 6, 0, 7); g.fill(); }
    g.restore();
  },
};

const has = (room, id) => room.game.mod.inventory.has(id);
const knows = (room, id = 'mend') => room.game.mod.powers.has(id);

export const buildStudy = sprites => makeRoom(definition(sprites), () => {
  const props = [];

  const step = makeSprite({ id: 'court-door', name: 'Door to the court', solid: false, ...DOOR, w: 1.9, d: 0.6, h: 0.1,
    use: { x: DOOR.x, y: 0.45 },
    onUse: (room) => { room.game.sound.play('door'); room.game.travel('courtyard'); } }, sprites.hallStep);
  step.sortY = ROOM.d;                                // flat on the ground: anyone standing on it is drawn over it
  props.push(step);

  props.push(makeSprite({ id: 'bed', name: "The Headmistress's bed", ...BED, w: 1.85, d: 1.85, h: 2.0,
    use: { x: 3.0, y: 3.5 },
    onUse: (room) => room.speak(room.game.flags.replaySeen ? 'study.bed.after' : 'study.bed'),
    onItem: (room, h, p) => {
      if (h.type !== 'powers' || h.id !== 'recall') return false;
      room.game.flags.replaySeen = true;                  // on the cast, like the journal: leaving early loses nothing
      room.game.sound.play('recall');
      room.game.push(new ReplayScene(sprites), p.center);
      return true;
    } }, sprites.studyBed));

  props.push(makeSprite({ id: 'journal', name: 'Sleep journal', ...JOURNAL, w: 0.65, d: 0.45, h: 1.2,
    use: { x: JOURNAL.x, y: 2.1 },
    onUse: (room, p) => room.game.flags.journalRead ? room.game.push(new NoteScene('study.journal'), p.center) : room.speak('study.journal.sealed'),
    onItem: (room, h, p) => {
      if (h.type !== 'powers' || h.id !== 'recall') return false;
      room.game.flags.journalRead = true;
      room.game.sound.play('recall');
      room.game.push(new NoteScene('study.journal'), p.center);
      return true;
    } }, sprites.journalStand));

  function atDesk(room, p) {
    const f = room.game.flags;
    if (knows(room)) return room.speak('study.desk.after');
    if (!f.journalRead || !f.replaySeen) return room.speak('study.desk.faded');
    room.game.push(new MendScene(), p.center);
  }
  props.push(makeSprite({ id: 'desk', name: 'Desk', ...DESK, w: 1.65, d: 0.72, h: 0.95,
    use: { x: DESK.x, y: 2.4 },
    onUse: atDesk,
    onItem: (room, h, p) => {
      const recall = h.type === 'powers' && h.id === 'recall' && !knows(room);   // the natural thing to try after the bed
      if (!recall && (h.type !== 'inventory' || h.id !== 'porcelain')) return false;
      atDesk(room, p);
      return true;
    },
    overlay: (ctx, p, f, room) => {                        // the nest, as far as it has been put together
      const at = toScreen(DESK.x - .15, DESK.y, .82);
      ctx.save(); ctx.translate(at.x, at.y); ctx.scale(.17, .11);
      drawNest(ctx, room.game.flags);
      ctx.restore();
    } }, sprites.studyDesk));

  props.push(makeSprite({ id: 'wardrobe', name: 'Wardrobe', x: 4.0, y: 5.2, w: 1.35, d: 0.55, h: 2.0,
    use: { x: 3.9, y: 4.3 },
    onUse: (room) => room.speak('study.wardrobe') }, sprites.studyWardrobe));

  props.push(makeSprite({ id: 'chair', name: 'Armchair', x: 8.5, y: 4.5, w: 0.95, d: 0.8, h: 1.2,
    use: { x: 7.9, y: 3.9 },
    onUse: (room) => room.speak('study.chair') }, sprites.readingChair));

  props.push(makeCompanion(sprites.frog, {
    id: 'frog', name: 'Button', x: 3.3, y: 1.5,
    reactions: { powers: 'frog.spell', inventory: 'frog.item' },
    lead: leadFrom('study'),
    hints: (room) => {
      const f = room.game.flags;
      if (knows(room)) return ['frog.study.done'];
      if (!f.journalRead) return ['frog.study.journal'];
      if (!f.replaySeen) return ['frog.study.bed'];
      if (PLACES.every(id => taken(f, id))) return ['frog.study.desk'];
      return ['frog.study.away'];
    },
  }));

  return props;
});

function definition(sprites) {
  return {
    ...ROOM,
    ambient: 'amb-study',
    player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give },
    entries: { courtyard: { x: DOOR.x, y: 0.9, dir: 4 } },
    wallLook: WALL,
    floorLook: FLOOR,
    window: { x: 6.7 },                                    // moonlight on the desk and rug
    decor: [{ sprite: sprites.window, x: 6.7, z0: 1.0 }, ...[0.3, 9.2].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
    glows: [0.3, 9.2].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 85 })),
    lights: [{ x: BED.x, y: 3.6, z: 1.0, r: 250 }, { x: DESK.x, y: DESK.y, z: 1.0, r: 250 }, { x: JOURNAL.x, y: JOURNAL.y, z: 1.0, r: 210 },
      { x: 4.0, y: 4.6, z: 1.2, r: 200 }, { x: 8.4, y: 4.0, z: 0.8, r: 180 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 170 }],
    onArrive(room) {
      if (room.game.flags.seenStudy) return;
      room.game.flags.seenStudy = true;
      room.speak('study.enter');
    },
    onResume(room, result) {
      if (result?.replay) {
        const c = room.props.find(p => p.id === 'bed').center;
        room.burst(c.x, c.y, 60, '200,140,255');
        return;
      }
      if (!result?.mend) return;
      const c = room.props.find(p => p.id === 'desk').center;
      room.burst(c.x, c.y, 90, '225,245,255');
      room.speak('mend.learned');
    },
  };
}
