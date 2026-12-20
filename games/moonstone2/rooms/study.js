// The headmistress's study, in the academy off the Fountain Court: her room, with her bed. Empty for now.
import { makeSprite } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { doorstep, passage, furniture } from './school.js';
import { button } from './people.js';
import { makeWillow, willowOpening } from './folk.js';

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


export const buildStudy = sprites => makeRoom({
  ...ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
  entries: { court: { x: DOOR.x, y: 0.9, dir: 4 } },
  wallLook: WALL,
  floorLook: FLOOR,
  window: { x: 6.7 },                                    // moonlight
  decor: [{ sprite: sprites.window, x: 6.7, z0: 1.0 }, ...[0.3, 9.2].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 }))],
  glows: [0.3, 9.2].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 85 })),
  lights: [{ x: BED.x, y: 3.6, z: 1.0, r: 250 }, { x: DESK.x, y: DESK.y, z: 1.0, r: 250 }, { x: 4.0, y: 4.6, z: 1.2, r: 200 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 170 }],
  art: ['willowOffer'],                  // played on first coming in: unpacked with the room
  onResume(room, result) {
    if (result?.learned === 'seek') room.speakAll('willow.taught', 'juniper.warm', 'willow.misses');          // the book closed on the finished lesson
  },
  onArrive(room) {
    willowOpening(room, sprites);        // the fading, once
  },
}, () => {
  return [
    ...furniture(sprites, [['studyBed', BED.x, BED.y, 1.85, 1.85, 2.0], ['journalStand', JOURNAL.x, JOURNAL.y, .65, .45, 1.2], ['studyDesk', DESK.x, DESK.y, 1.65, .72, .95],
      ['studyWardrobe', 4.0, 5.2, 1.35, .55, 2.0], ['readingChair', 8.5, 4.5, .95, .8, 1.2]]),
    doorstep(sprites, 'court-door', 'Door to the court', DOOR.x, 'court'),
    makeWillow(sprites),
    button(sprites, { x: 3.2, y: 2.4 }),
  ];
});
