// Tobin the mason's statue of themself in the Fountain Court (docs/npcs.md): what they say as the story goes on, what
// each spell does to them, and what the bench beside them remembers.
import { makeSprite, stamp } from '../../../engine/core/props.js';
import { PPU, toScreen } from '../../../engine/core/proj.js';
import { tell } from '../../../engine/rooms/news.js';

export const TOBIN = { x: 1.5, y: 1.5 };

// What Tobin has to say, each once it has been earned.
const NEWS = [
  ['tobin.hello'],
  ['tobin.keeper'],
  ['tobin.owl', g => g.flags.owlTurn !== undefined],
  ['tobin.bench', g => g.flags.wellKeyTaken],
  ['tobin.flow', g => g.mod.powers.has('flow')],
  ['tobin.pip', g => g.flags.pipThawed],
  ['tobin.librarian', g => g.flags.librarianHeard],
  ['tobin.stairs', g => g.flags.ottolineTobin],                                  // what Ottoline sent back
  ['tobin.painting', g => g.flags.paintingThawed && g.flags.tobinWarmed],      // the pipe is talked of once warm
  ['tobin.stone', g => g.flags.stonePlaced],
];

// flag: what stays changed. None of them is needed to finish.
const SPELLS = {
  loosen: { sound: 'lock-stuck' },
  bloom: { sound: 'grow', flag: 'tobinBloomed', burst: '255,170,200' },
  flow: { sound: 'pour', flag: 'tobinWashed', burst: '150,210,255' },
  kindle: { sound: 'candle', flag: 'tobinWarmed', burst: '255,170,90' },
  mend: { sound: 'mend', flag: 'tobinMended', burst: '255,230,150' },
};

// The parts of the statue each flag changes, as [x, y, width, height] in the sprite's own pixels. They are cut from a
// second render of them with everything done (art/props/tobin-tended.py).
const PATCHES = {
  tobinMended: [[193, 90, 44, 30]],                                                  // the nose
  tobinBloomed: [[108, 70, 80, 64], [248, 76, 60, 38], [108, 286, 48, 30], [292, 264, 32, 40]],   // where the moss is
  tobinWashed: [[157, 275, 120, 27]],                                                // the lettering on the plinth
};

// The statue as it stands now, put together once for each state it has been in.
function looks(sprites) {
  const plain = sprites.tobin.dirs[0].img, tended = sprites.tobinTended.dirs[0].img, made = new Map();
  return flags => {
    const done = Object.keys(PATCHES).filter(k => flags[k]);
    if (!done.length) return plain;
    let c = made.get(`${done}`);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = sprites.tobin.meta.size;
    const g = c.getContext('2d');
    g.drawImage(plain, 0, 0);
    for (const [x, y, w, h] of done.flatMap(k => PATCHES[k])) {
      g.clearRect(x, y, w, h);
      g.drawImage(tended, x, y, w, h, x, y, w, h);
    }
    made.set(`${done}`, c);
    return c;
  };
}

export function makeTobin(sprites) {
  const look = looks(sprites);
  const prop = makeSprite({ id: 'tobin', name: 'Stone mason', ...TOBIN, w: 0.95, d: 0.75, h: 1.67,
    use: { x: 2.55, y: 1.5 },
    onUse: (room) => {
      const first = !room.game.flags.tobinHeard;
      tell(room, 'tobin', NEWS, 'tobin.idle');
      if (first) room.next = ['frog.court.tobin'];       // Button croaks at them, the once
    },
    onItem: (room, h, p) => {
      const spell = h.type === 'powers' && SPELLS[h.id];
      if (!spell) return false;
      room.game.sound.play(spell.sound);
      if (spell.flag && !room.game.flags[spell.flag]) {
        room.game.flags[spell.flag] = true;
        room.burst(p.center.x, p.center.y, 50, spell.burst);
      }
      room.speak(`tobin.spell.${h.id}`);
      return true;
    } }, sprites.tobin);
  prop.draw = (ctx, room) => {
    const f = room.game.flags, r = prop.rect;
    prop.name = f.tobinWashed ? 'Tobin' : 'Stone mason';          // the plinth says so
    ctx.drawImage(look(f), r.x, r.y, r.w, r.h);
    if (!f.tobinWarmed) return;
    const at = toScreen(TOBIN.x, TOBIN.y, .95), size = 52 + Math.sin(room.t * 1.7) * 3;
    const glow = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, size);
    glow.addColorStop(0, 'rgba(255,150,70,.2)'); glow.addColorStop(1, 'rgba(255,150,70,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow; ctx.fillRect(at.x - size, at.y - size, size * 2, size * 2); ctx.restore();
  };
  return prop;
}

// What Recall wakes on the bench: Ottoline and Agnes, faint, and the Keepers' book passing from one to the other.
const LASTS = 9.5;
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

export function benchMemory(ctx, room, bench, sprites) {
  if (room.memory === undefined) return;
  const age = room.t - room.memory;
  if (age > LASTS) return;
  const seen = Math.min(ease(age), ease((LASTS - age) / 1.5));
  const sit = (sprite, dx) => {
    const m = sprite.meta, k = PPU / m.ppu, at = toScreen(bench.x + dx, bench.y - .16);
    ctx.drawImage(sprite.dirs[0].img, at.x - m.anchorX * k, at.y - m.anchorY * k, m.size * k, m.size * k);
    return (x, y) => ({ x: at.x + x * k, y: at.y + y * k });      // a point of the sprite, from its foot
  };
  const mid = toScreen(bench.x, bench.y, .75), size = 90;
  const glow = ctx.createRadialGradient(mid.x, mid.y, 0, mid.x, mid.y, size);
  glow.addColorStop(0, `rgba(180,130,255,${.4 * seen})`); glow.addColorStop(1, 'rgba(180,130,255,0)');
  ctx.save();
  ctx.fillStyle = glow; ctx.fillRect(mid.x - size, mid.y - size, size * 2, size * 2);
  ctx.globalAlpha = .62 * seen; ctx.filter = 'brightness(1.45) saturate(.45)';
  const from = sit(sprites.keeperOttoline, -.33)(32, -66), to = sit(sprites.keeperAgnes, .34)(-34, -72);
  const over = ease((age - 2.4) / 1.8);
  stamp(ctx, sprites.keepersBook, from.x + (to.x - from.x) * over, from.y + (to.y - from.y) * over - Math.sin(over * Math.PI) * 9, { alpha: .95 });
  ctx.restore();
}
