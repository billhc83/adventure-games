// The Librarian behind the desk in the Archive (docs/npcs.md), amethyst from the waist down until the stone is home:
// what they say as the story goes on, what each spell does to them, and the register of Keepers on their desk.
import { makeSprite, stamp } from '../../../engine/core/props.js';
import { PPU, COS, toScreen } from '../../../engine/core/proj.js';
import { RegisterScene } from '../closeups/register.js';
import { tell } from '../../../engine/rooms/news.js';

export const LIBRARIAN = { x: 4.65, y: 5.12 };

const stuck = g => !g.flags.stonePlaced;

// What the Librarian has to say, each once it has been earned. What only makes sense while they are stuck is dropped
// if it was not heard in time.
const NEWS = [
  ['librarian.hello', stuck],
  ['librarian.furniture', stuck],
  ['librarian.moon', g => g.flags.shelfOpen],
  ['librarian.tobin', g => g.flags.tobinHeard],
  ['librarian.cold', g => g.flags.coldScrapRead],
  ['librarian.spectacles', g => g.flags['cabinet-leftTaken']],
  ['librarian.cinnamon', g => g.flags.cinnamonGiven],
  ['librarian.fireflies', g => ['fireflyGarden', 'fireflyWell', 'fireflyLamp'].every(f => g.flags[`${f}Given`])],
  ['librarian.recall', g => g.mod.powers.has('recall')],
  ['librarian.painting', g => g.flags.paintingThawed && stuck(g)],
  ['librarian.stone', g => g.flags.stonePlaced],
];

const talk = room => tell(room, 'librarian', NEWS, stuck(room.game) ? 'librarian.idle' : 'librarian.idle.free');

// The first time into the Archive they speak up unasked, after the narrator, and Button answers.
export function greet(room, after) {
  if (room.game.flags.librarianHeard) return room.speak(after);
  room.game.flags.librarianHeard = ['librarian.hello'];
  room.speakAll(after, 'librarian.hello', 'frog.archive.librarian');
}

// What each spell does. None of it lasts, and none of it is needed. `stuck`: only while they are amethyst.
const SPELLS = {
  flow: { sound: 'pour', burst: '150,210,255' },
  kindle: { sound: 'candle', burst: '255,170,90', stuck: true },
  mend: { sound: 'mend', burst: '255,230,150', stuck: true },
  recall: { sound: 'recall', burst: '200,140,255' },
};
const LASTS = { kindle: 5, mend: 6.5, recall: 9.5 };          // seconds each is seen for
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

// Mend takes: their own legs show, and then the amethyst creeps back up from the floor.
function mending(ctx, r, age, stuckImg, freedImg) {
  const took = ease(age / 1.2), back = ease((age - 2.8) / 3.2);
  const edge = r.y + r.h * (.85 - .47 * back);                 // how high the crystal has got again
  ctx.drawImage(stuckImg, r.x, r.y, r.w, r.h);
  ctx.save();
  ctx.beginPath(); ctx.rect(r.x, r.y, r.w, edge - r.y); ctx.clip();
  ctx.globalAlpha = took; ctx.drawImage(freedImg, r.x, r.y, r.w, r.h);
  ctx.restore();
  if (back <= 0 || back >= 1) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';         // a glint along the creeping edge
  const g = ctx.createLinearGradient(0, edge - 9, 0, edge + 9), x = r.x + r.w * .36, w = r.w * .34;
  g.addColorStop(0, 'rgba(190,120,255,0)'); g.addColorStop(.5, 'rgba(210,160,255,.55)'); g.addColorStop(1, 'rgba(190,120,255,0)');
  ctx.fillStyle = g; ctx.fillRect(x, edge - 9, w, 18);
  ctx.restore();
}

// Recall: that night. They nod off in their chair, and Willow tiptoes past with the gold spectacles, to the cabinet.
function memory(ctx, room, age, r, now, sprites) {
  const seen = Math.min(ease(age / 1.2), ease((LASTS.recall - age) / 1.2));
  ctx.drawImage(now, r.x, r.y, r.w, r.h);
  const mid = toScreen(LIBRARIAN.x, LIBRARIAN.y, .9), size = 120;
  const glow = ctx.createRadialGradient(mid.x, mid.y, 0, mid.x, mid.y, size);
  glow.addColorStop(0, `rgba(180,130,255,${.38 * seen})`); glow.addColorStop(1, 'rgba(180,130,255,0)');
  ctx.save();
  ctx.globalAlpha = seen; ctx.filter = 'brightness(1.15) saturate(.6)';
  ctx.drawImage(sprites.librarianAsleep.dirs[0].img, r.x, r.y, r.w, r.h);
  ctx.restore();
  ctx.fillStyle = glow; ctx.fillRect(mid.x - size, mid.y - size, size * 2, size * 2);

  ctx.save();
  ctx.textAlign = 'center';
  for (let i = 0; i < 3; i++) {                                  // a gentle snore
    const t = (age * .55 + i / 3) % 1;
    ctx.fillStyle = `rgba(226,208,255,${seen * Math.sin(t * Math.PI) * .9})`;
    ctx.font = `italic ${12 + t * 12}px Georgia, serif`;
    ctx.fillText('z', mid.x + 26 + t * 24, mid.y - 34 - t * 40);
  }
  // Willow, on tiptoe: in from the right, past the front of the chair, away to the left-hand cabinet
  const walk = Math.min(1, Math.max(0, (age - 1) / 7.5)), at = toScreen(6.6 - walk * 5.2, 4.5 + walk * .2);
  const bob = Math.abs(Math.sin(age * 4.2)) * 5 * (walk > 0 && walk < 1);
  const m = sprites.willow.meta, k = PPU / m.ppu;
  ctx.globalAlpha = .7 * seen; ctx.filter = 'brightness(1.35) saturate(.55)';
  ctx.drawImage(sprites.willow.dirs[0].img, at.x - m.anchorX * k, at.y - bob - m.anchorY * k, m.size * k, m.size * k);
  ctx.filter = 'none';
  stamp(ctx, sprites.spectacles, at.x - 17, at.y - bob - .62 * COS * PPU, { scale: .65 });
  ctx.restore();
}

export function makeLibrarian(sprites) {
  let cast;                                                      // { id, at }: the spell still being seen
  const prop = makeSprite({ id: 'librarian', name: 'Librarian', ...LIBRARIAN, w: 1.15, d: 0.6, h: 1.6,
    use: { x: 5.75, y: 4.3 },
    onUse: (room) => {
      const first = !room.game.flags.librarianHeard;
      talk(room);
      if (first) room.next = ['frog.archive.librarian'];
    },
    onItem: (room, h, p) => {
      const spell = h.type === 'powers' && SPELLS[h.id];
      if (!spell || (spell.stuck && !stuck(room.game))) return false;
      cast = { id: h.id, at: room.t };
      room.game.sound.play(spell.sound);
      room.burst(p.center.x, p.center.y, 45, spell.burst);
      room.speak(`librarian.spell.${h.id}`);
      return true;
    } }, sprites.librarian);
  prop.draw = (ctx, room) => {
    const r = prop.rect, free = !stuck(room.game);
    const now = (free ? sprites.librarianFreed : sprites.librarian).dirs[0].img;
    const age = cast ? room.t - cast.at : 0;
    if (cast && (age < 0 || age > (LASTS[cast.id] ?? 0))) cast = null;
    if (cast?.id === 'recall') return memory(ctx, room, age, r, now, sprites);
    if (cast?.id === 'mend' && !free) return mending(ctx, r, age, now, sprites.librarianFreed.dirs[0].img);
    ctx.drawImage(now, r.x, r.y, r.w, r.h);
    if (cast?.id !== 'kindle') return;
    const warm = Math.min(ease(age / .6), ease((LASTS.kindle - age) / 2.5));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const dx of [-.3, .3]) {                                // their hands, and no further
      const at = toScreen(LIBRARIAN.x + dx, LIBRARIAN.y - .24, .92);
      const g = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, 28);
      g.addColorStop(0, `rgba(255,150,60,${.7 * warm})`); g.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = g; ctx.fillRect(at.x - 28, at.y - 28, 56, 56);
    }
    ctx.restore();
  };
  return prop;
}

// The register of Keepers, lying open on the desk. Its ink has faded; Recall brings it back for a moment.
export function makeRegister(sprites, desk) {
  const prop = makeSprite({ id: 'register', name: 'Old register', x: desk.x + .25, y: desk.y - desk.d / 2 - .01, w: 0.5, d: 0, h: 0.1, solid: false,
    use: desk.use,
    onUse: (room) => room.speak('archive.register'),
    onItem: (room, h, p) => {
      if (h.type !== 'powers' || h.id !== 'recall') return false;
      room.game.flags.registerRead = true;
      room.game.push(new RegisterScene(), p.center);
      return true;
    } }, sprites.keepersRegister);
  // it is up on the desk top, not on the floor under it
  const on = toScreen(desk.x + .25, desk.y - .1, .84), m = sprites.keepersRegister.meta, k = PPU / m.ppu;
  prop.rect = { ...prop.rect, x: on.x - m.anchorX * k, y: on.y - m.anchorY * k };
  prop.center = on;
  return prop;
}
