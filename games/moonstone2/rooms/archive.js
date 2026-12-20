// The archive, off the Fountain Court, as in the first story: the Librarian at the desk, and the painting of the old tower that
// knocks on its hook (docs/build/larkhollow-trail.md, Part B: the scrap is behind it).
import { makeSprite, makeWallSpot } from '../../../engine/core/props.js';
import { makeRoom } from '../../../engine/core/room.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { rng } from '../../../engine/core/util.js';
import { stonework, ivy, hedges, nightSky } from '../../../engine/rooms/outdoors.js';
import { doorstep, passage, furniture } from './school.js';
import { button } from './people.js';
import { makeLibrarian } from './folk.js';

const ROOM = { w: 9.5, d: 5.6, wallH: 2.6, spawn: { x: 4.6, y: 0.9 } };
const DOOR = { x: 4.6, y: 0.32 };
const SHELF = { x: 2.0, y: 3.2 }, PRINT = { x: 2.3, y: 2.0 }, PEDESTAL = { x: 6.2, y: 2.6 };
const PAINTING = { x: 7.0, w: 1.4, h: 1.05, z0: 1.0 }, DESK = { x: 3.3, y: 4.1 };

// Faded plum paper with gilt music staves, grey with dust near the top.
const WALL = {
  face(g, w, h) {
    const r = rng(91), dado = h - 0.8 * PPU * COS;
    g.fillStyle = '#453456'; g.fillRect(0, 0, w, h);
    for (let y = 26; y < dado - 20; y += 52) {
      g.fillStyle = 'rgba(214,176,90,.2)';
      for (let i = 0; i < 3; i++) g.fillRect(0, y + i * 6, w, 1);
      for (let x = 20 + r() * 40; x < w; x += 46 + r() * 50) {
        const at = y + Math.floor(r() * 5) * 3;
        g.beginPath(); g.ellipse(x, at, 4.5, 3.2, -.4, 0, 7); g.fill(); g.fillRect(x + 3, at - 17, 1.6, 17);
      }
    }
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(220,210,200,${r() * .06})`; g.beginPath(); g.ellipse(r() * w, r() * r() * h, 2 + r() * 14, 1 + r() * 5, 0, 0, 7); g.fill(); }
    g.fillStyle = '#2c1a14'; g.fillRect(0, dado, w, h - dado);
    for (let x = 0; x < w; x += 44) { g.fillStyle = 'rgba(255,220,180,.09)'; g.fillRect(x + 6, dado + 12, 32, h - dado - 22); }
    g.fillStyle = '#4a2c1c'; g.fillRect(0, dado - 6, w, 9); g.fillRect(0, 0, w, 12);
    g.strokeStyle = 'rgba(225,225,235,.35)'; g.lineWidth = 1;                // cobwebs in the corners
    for (const [x, s] of [[0, 1], [w, -1]]) {
      for (let a = 0; a <= 4; a++) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + s * Math.cos(a * Math.PI / 8) * 80, Math.sin(a * Math.PI / 8) * 80); g.stroke(); }
      for (const d of [28, 50, 70]) { g.beginPath(); g.arc(x, 0, d, s > 0 ? 0 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI); g.stroke(); }
    }
  },
  sideFace(g, quad) {                                                       // the same wall, seen edge on
    const dado = 0.8 / ROOM.wallH;
    quad(0, 1, 0, 1, '#32253f');
    quad(0, 1, 0, dado, '#21130f');
    quad(0, 1, dado, dado + .03, '#38210f');
    quad(0, 1, .96, 1, '#38210f');
  },
  cap: '#6a5478',
};

// Old boards under a skin of dust.
const FLOOR = {
  paint(g, w, h) {
    const r = rng(92), row = 0.34 * h / ROOM.d;
    g.fillStyle = '#1c1210'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += row) {
      for (let x = -r() * 90, len; x < w; x += len) {
        len = 90 + r() * 130;
        g.fillStyle = `hsl(${20 + r() * 10},${20 + r() * 8}%,${20 + r() * 8}%)`;
        g.fillRect(x + 1, y + 1, len - 2, row - 2);
      }
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(215,205,190,${r() * .11})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 16, 1 + r() * 7, 0, 0, 7); g.fill(); }
  },
};


export const buildArchive = sprites => makeRoom({
  ...ROOM,
  player: sprites.juniper, actions: { cast: sprites.cast, give: sprites.give, swing: sprites.swing },
  entries: { court: { x: DOOR.x, y: 0.9, dir: 4 } },
  wallLook: WALL,
  floorLook: FLOOR,
  decor: [0.3, 9.2].map(x => ({ sprite: sprites.sconce, x, z0: 1.4 })),
  glows: [0.3, 9.2].map(x => ({ x: x - .15, y: ROOM.d - .1, z: 1.9, r: 80 })),
  lights: [{ x: 1.2, y: 4.6, z: 1.0, r: 220 }, { x: 4.65, y: 4.0, z: 1.0, r: 250 }, { x: 8.2, y: 4.6, z: 1.0, r: 220 }, { x: DOOR.x, y: 0.4, z: 0.2, r: 170 }],
}, () => {
  return [
    ...furniture(sprites, [['libraryShelf', 2.75, 5.2, 1.55, .5, 2.0], ['libraryShelf', 8.7, 5.2, 1.55, .5, 2.0], ['recordStacks', 8.55, 2.0, 1.15, .5, .85], ['candleStand', 7.35, 3.5, .5, .45, 1.3]]),
    doorstep(sprites, 'court-door', 'Door to the court', DOOR.x, 'court'),
    makeSprite({ id: 'desk', name: 'Desk', ...DESK, w: 1.5, d: .8, h: .9, use: { x: DESK.x + 1.3, y: 3.4 } }, sprites.readingDesk),
    makeLibrarian(sprites),
    painting(sprites),
    button(sprites, { x: 1.8, y: 2.6 }),
  ];
});

// The painting of the old tower, with its arch open. It knocks on its hook when clicked, and a paper edge shows at the frame.
// Without the stick it is too heavy to reach behind; held up with the stick, the scrap slides out.
// The picture is a sprite (art/props/tower-painting.py): our tower stair with the arch under the landing open.
// Its frame sits at pixels FRAME in the 320 px sheet; it is drawn into the wall rect and swings from its top centre.
const FRAME = { x: 56, y: 92, w: 208, h: 111 };
function painting(sprites) {
  const art = sprites.towerPainting;               // named while the room is built, so art.js knows the room uses it
  let knocked = -9, propped = -9;
  const p = makeWallSpot({ id: 'painting', name: 'Painting', ...PAINTING, lean: 0, use: { x: PAINTING.x, y: 4.4 },
    onUse: room => {
      const f = room.game.flags;
      knocked = room.t;
      if (f.scrap_held) return;                  // it only swings: the clue is in the picture
      f.painting_seen = true;
      room.speak('painting.heavy');
    },
    // use the stick on it: it props the frame out and the scrap slides out
    onItem: (room, h) => {
      if (h.type !== 'inventory' || h.id !== 'stick') return false;
      const f = room.game.flags, inv = room.game.mod.inventory;
      if (f.scrap_held) { room.speak('painting.stick'); return true; }
      propped = room.t;
      f.painting_seen = f.scrap_held = f.arch_known = true;
      inv.add('scrap');
      room.speak('painting.scrap');
      return true;
    },
    paint: (ctx, q, room) => {
      const { x, y, w, h } = q.rect, f = room.game.flags, tk = room.t - knocked, tilt = f.scrap_held ? 0 : -.035 + Math.sin(tk * 26) * .05 * Math.exp(-tk * 3.5);
      ctx.save();
      ctx.translate(x + w / 2, y);                                          // hangs from its hook at the top
      ctx.rotate(tilt + (room.t - propped < 1.5 ? .05 * Math.min(1, (room.t - propped) * 4) : 0));
      ctx.translate(-w / 2, 0);
      ctx.drawImage(art.dirs[0].img, FRAME.x, FRAME.y, FRAME.w, FRAME.h, 0, 0, w, h);          // frame and picture, one sprite
      if (!f.scrap_held && (f.painting_seen || tk < 1.2)) { ctx.fillStyle = '#e6d6a8'; ctx.beginPath(); ctx.moveTo(w - 8, h - 4); ctx.lineTo(w + 5, h + 2); ctx.lineTo(w + 1, h + 14); ctx.lineTo(w - 12, h + 8); ctx.fill(); }  // a paper edge
      ctx.restore();
      if (room.t - propped < 4 && f.scrap_held) {                                   // the stick, holding it out for a moment
        ctx.strokeStyle = '#b5793f'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + w * .78, y + h + 40); ctx.lineTo(x + w * .66, y + h - 6); ctx.stroke();
      }
    },
  }, ROOM.d, ROOM.w, ROOM.wallH);
  return p;
}
