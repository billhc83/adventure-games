// The people of the Larkhollow trail and what each says as the story goes on (docs/larkhollow-cards.md, "Who says what").
// Lines are in text/lines.js; what changes what they say is the flags in the cards' ledger. Willow, Clover, Cook Marigold, Barley, Mr. Keel, the Librarian and Tobin breathe and have habits (all but Tobin turn too).
// A line with a pointer in it hints at the next step and never says what to do with what.
import { tell } from '../../../engine/rooms/news.js';
import { makeFollower } from '../../../engine/mechanics/follower/index.js';

// Someone who keeps their place turns only across the front of the room: their back is never loaded.
const BEHIND = [6, 7, 0, 1, 2];

// ---- Willow, in her study
export const WILLOW = { x: 4.8, y: 3.6 };

// Opens the book at its lesson (the Keepers' crescent, which she teaches), from wherever the player stands.
const openBook = room => room.game.mod.journal.hud().slots[0].open({ x: 640, y: 360 });

// (the opening, `willow.fading`, is said once on first coming into the study, below)
// The book is written with her: the entry is in once she has said so, and the book on the bar glows again.
function writeScroll(room) {
  room.game.flags.scroll_written = true;
  room.game.mod.journal.data.seen = false;
}
const WILLOW_NEWS = [
  [['willow.glow', 'juniper.glow', 'willow.pleased'], g => g.flags.spell_known && !g.flags.scroll_found],
  [['juniper.arch', 'willow.mason', 'juniper.open', 'willow.stair'], g => g.flags.arch_seen && !g.flags.scroll_found],
  ['willow.newcomer', g => g.flags.arch_seen && !g.flags.keel_met && !g.flags.scroll_found],
  [['juniper.scroll', 'willow.scroll', 'juniper.saying', 'willow.four', 'juniper.which', 'willow.headings', 'juniper.someone', 'willow.legs', 'willow.write', writeScroll], g => g.flags.scroll_found],
];
const willowIdle = f => f.scroll_found ? ['willow.idle.scroll', 'juniper.agreed', 'willow.thank'] : f.spell_known ? ['willow.idle.glow', 'juniper.wait', 'willow.not'] : f.fading_known ? ['willow.idle.fading', 'juniper.asking', 'willow.ramble'] : 'willow.idle';

// Said to the player on first coming into the study: the fading, and the book with its note of what to do.
export function willowOpening(room, sprites) {
  const f = room.game.flags;
  if (f.fading_known) return;
  f.fading_known = true;
  const journal = room.game.mod.journal;
  journal.give();
  const offer = r => {                   // she holds the book out as she comes to it
    r.props.find(p => p.id === 'willow').play('offer', sprites.willowOffer, { show: journal.hud().slots[0].icon, linger: 1.2 });
    r.speakAll('willow.book', 'juniper.book', 'willow.rest');
  };
  room.speakAll('willow.fading', 'juniper.fading', 'willow.worried', 'juniper.together', 'willow.little', offer);
}

// She sees the scrap: the mark is the Keepers', and she half remembers a finding spell. Her lesson is the book's right-hand page.
function willowLesson(room) {
  const f = room.game.flags;
  f.mark_known = true;
  if (f.willow_lesson) return room.speakAll('willow.lesson.again', openBook);
  f.willow_lesson = true;
  room.speakAll('juniper.found', 'willow.scrap', 'juniper.important', 'willow.torn', 'willow.lesson', openBook);
}
const willowSees = g => g.flags.scrap_held && !g.flags.spell_known && !g.flags.scroll_found;

export function makeWillow(sprites) {
  // she keeps her place, leaning on her stick, and turns to whoever is near (art/characters/willow.py)
  return makeFollower(sprites.willow, { id: 'willow', name: 'Willow', ...WILLOW, use: { x: WILLOW.x, y: WILLOW.y - 1.1 },
    mode: () => 'stay', footprint: [.7, .5], animate: true, shadow: false, habits: ['fret', 'specs'], every: 9, faces: BEHIND,
    onUse: room => willowSees(room.game) ? willowLesson(room) : tell(room, 'willow', WILLOW_NEWS, willowIdle(room.game.flags)),
    onItem: (room, h) => {
      if (h.type !== 'inventory' || h.id !== 'scrap' || !willowSees(room.game)) return false;     // shown the scrap, she asks to see it close
      willowLesson(room);
      return true;
    } });
}

// ---- Clover Dibble, keeper of the flower shop
export const CLOVER = { x: 5.2, y: 4.75 };

const CLOVER_NEWS = [
  [['clover.fading', 'juniper.lamps', 'clover.eyes'], g => g.flags.fading_known],
  [['clover.keel', 'juniper.strange', 'clover.mother'], g => g.flags.stick_held],
];
// what she says when there is no news goes by the state, so a further flower is another step here
const cloverIdle = f => f.stick_held ? ['clover.after', 'juniper.after', 'clover.world']
  : f.hushbell_found ? 'clover.sees' : ['clover.again', 'juniper.again', 'clover.hunted'];

export function makeClover(sprites) {
  // she keeps her place behind the counter, breathing, and turns to whoever is near (art/characters/clover.py)
  const clover = makeFollower(sprites.clover, { id: 'clover', name: 'Clover Dibble', ...CLOVER, use: { x: 5.2, y: 2.8 },
    mode: () => 'stay', footprint: [.7, .5], animate: true, shadow: false, habits: ['wipe'], every: 9, faces: BEHIND,
    onUse: room => {
      const f = room.game.flags;
      if (!f.clover_wants_hushbell) { f.clover_wants_hushbell = true; return f.hushbell_found ? room.speak('clover.sees') : room.speakAll('clover.wants', 'juniper.jar', 'clover.jar', 'juniper.seen', 'clover.hear', 'juniper.lovely', 'clover.honey'); }
      tell(room, 'clover', CLOVER_NEWS, cloverIdle(f));
    },
    // hand her the hushbell and they give the stick (it is only a stick, really)
    onItem: (room, h) => {
      if (h.type !== 'inventory' || h.id !== 'hushbell') return false;
      const f = room.game.flags, inv = room.game.mod.inventory;
      f.clover_wants_hushbell = true;
      inv.remove('hushbell');
      if (!f.stick_held) {
        f.stick_held = true; inv.add('stick');
        clover.play('give', sprites.cloverGive, { show: inv.gesture('stick').show, linger: .8 });     // they hold the stick out
      }
      room.speakAll(...['clover.thanks', 'juniper.thanks', 'clover.stick', 'juniper.stick', 'clover.take']);
      return true;
    } });
  return clover;
}

// ---- the Librarian, in the archive
export const LIBRARIAN = { x: 4.75, y: 4.35 };

const LIBRARIAN_NEWS = [
  [['librarian.hello', 'juniper.shelf', 'librarian.century', 'juniper.little', 'librarian.look']],
  [['juniper.lift', 'librarian.heavy'], g => g.flags.painting_seen && !g.flags.scrap_held],
  [['librarian.painting', 'juniper.picture', 'librarian.wall', 'juniper.crooked', 'librarian.always']],
  [['juniper.off', 'librarian.no', 'juniper.finger', 'librarian.rebuild'], g => g.flags.arch_known],
];
const librarianIdle = f => f.scrap_held && !f.scroll_found ? ['librarian.idle.scrap', 'juniper.careful'] : 'librarian.idle';

// Shown the scrap she names the mark, whichever way round (held out to her, or she is asked first).
function librarianMark(room) {
  room.game.flags.mark_known = true;
  room.speakAll(...['juniper.fell', 'librarian.mark', 'juniper.means', 'librarian.office']);
}

export function makeLibrarian(sprites) {
  // they stand beside the desk and turn to whoever is near (art/characters/librarian.py)
  return makeFollower(sprites.librarian, { id: 'librarian', name: 'Librarian', ...LIBRARIAN, use: { x: LIBRARIAN.x + 1.2, y: LIBRARIAN.y - .25 },
    mode: () => 'stay', footprint: [.6, .5], animate: true, shadow: false, habits: ['specs', 'finger'], every: 9, faces: BEHIND,
    onUse: room => {
      const f = room.game.flags;
      if (f.scrap_held && !f.mark_known) return librarianMark(room);
      tell(room, 'librarian', LIBRARIAN_NEWS, librarianIdle(f));
    },
    onItem: (room, h) => {
      if (h.type !== 'inventory' || h.id !== 'scrap') return false;
      librarianMark(room);
      return true;
    } });
}

// ---- Old Tobin on his stool in the Fountain Court, who watches the work and says what he thinks of it
export const TOBIN = { x: 7.6, y: 4.3 };

const TOBIN_NEWS = [
  [['juniper.tobin', 'tobin.hello']],
  [['juniper.towerpicture', 'tobin.tower', 'juniper.dislike', 'tobin.knees'], g => g.flags.painting_seen],
  [['tobin.owl', 'juniper.sorry', 'tobin.halfdone'], g => !g.flags.owl_done],
  [['juniper.tobinarch', 'tobin.arch', 'juniper.matter', 'tobin.lamp'], g => g.flags.arch_seen],
  [['tobin.done', 'juniper.like', 'tobin.right'], g => g.flags.owl_done],
];

export function makeTobin(sprites) {
  // he stays sitting, turned a little towards the fountain, and does not swing round (art/characters/tobin.py)
  return makeFollower(sprites.tobin, { id: 'tobin', name: 'Tobin', ...TOBIN, use: { x: TOBIN.x + 1.2, y: TOBIN.y }, dir: 1, turns: false,
    mode: () => 'stay', footprint: [.7, .6], animate: true, shadow: false, habits: ['rub', 'shade'], every: 9,
    onUse: room => tell(room, 'tobin', TOBIN_NEWS, ['tobin.idle', 'juniper.comeby', 'tobin.fast']) });
}

// ---- Cook Marigold, in the kitchen
export const COOK = { x: 5.9, y: 3.6 };

const COOK_NEWS = [
  [['cook.hello', 'juniper.apple', 'cook.apple']],
  [['juniper.cooklamps', 'cook.fading', 'juniper.willowtoo', 'cook.bowl'], g => g.flags.fading_known],
  [['cook.steps', 'juniper.whodid', 'cook.hands'], g => g.flags.fading_known && !g.flags.keel_met],      // points to the mason, and not to where he is
  [['juniper.metkeel', 'cook.keel', 'juniper.lonely', 'cook.another'], g => g.flags.keel_met],
];

// Once Juniper has stopped at the blanket (rooms/cavemouth.js), Cook gives her a loaf to take.
const BREAD = [3, 4, 5, 6].map(n => `caves.the-cave-rooms-approved-ou.00${n}`);
function askedForBread(room) {
  const f = room.game.flags, inv = room.game.mod.inventory;
  if (!f.loaf_wanted || f.cinder_met || f.tam_home || inv.has('loaf')) return false;
  inv.add('loaf');
  room.speakAll(...BREAD);
  return true;
}

export function makeCook(sprites) {
  // she keeps her place by the stove and turns to whoever is near (art/characters/cook.py)
  return makeFollower(sprites.marigold, { id: 'cook', name: 'Cook Marigold', ...COOK, use: { x: COOK.x + 1.2, y: COOK.y - .3 },
    mode: () => 'stay', footprint: [.7, .5], animate: true, shadow: false, habits: ['taste', 'wipe'], every: 9, faces: BEHIND,
    onUse: room => askedForBread(room) || tell(room, 'cook', COOK_NEWS, ['cook.idle', 'juniper.order', 'cook.today']) });
}

// ---- Barley Quince, keeper of the inn, behind his bar
export const BARLEY = { x: 3, y: 4.95 };

const BARLEY_NEWS = [
  [['barley.hello', 'juniper.upto', 'barley.face']],
  [['barley.clover', 'juniper.misses', 'barley.parsley'], g => !g.flags.stick_held],     // until she has her hushbell
  [['juniper.honey', 'barley.honey', 'juniper.cake', 'barley.eaten']],
  [['barley.keel', 'juniper.offered', 'barley.belly'], g => g.flags.keel_met && !g.flags.owl_done],
  [['barley.owl', 'juniper.blink', 'barley.porridge'], g => g.flags.owl_done],
];

export function makeBarley(sprites) {
  // he keeps his place behind the bar, mug in hand, and turns to whoever is near (art/characters/barley.py)
  return makeFollower(sprites.barley, { id: 'barley', name: 'Barley Quince', ...BARLEY, use: { x: BARLEY.x, y: 3.1 },
    mode: () => 'stay', footprint: [.7, .5], animate: true, shadow: false, habits: ['buff', 'laugh'], every: 9, faces: BEHIND,
    onUse: room => tell(room, 'barley', BARLEY_NEWS, ['barley.idle', 'juniper.minute', 'barley.supper']) });
}

// ---- Mr. Keel, the mason, at a table in the inn (a sea person)
export const KEEL = { x: 7.4, y: 4.2 };

// Asking him about the arch: after the owl he goes up to the tower with his tools, and the arch is open when she looks.
function keelOpensArch(room) {
  const f = room.game.flags;
  room.speakAll('juniper.remember', 'keel.arch.yes', r => { r.game.fade(1.2); f.arch_open = true; r.speak('keel.arch.opened'); });
}

export function makeKeel(sprites) {
  // he stands behind the table, breathing; now and then strokes his beard or sights a line (art/characters/keel.py)
  return makeFollower(sprites.keel, { id: 'keel', name: 'Mr. Keel', ...KEEL, use: { x: KEEL.x, y: 2.9 },
    mode: () => 'stay', footprint: [.6, .5], animate: true, shadow: false, habits: ['stroke', 'sight'], faces: BEHIND,
    onUse: room => {
      const f = room.game.flags;
      const first = !f.keel_met;
      const HELLO = ['keel.hello', 'juniper.supposed', 'keel.broken'];
      const ARCH = ['juniper.keelarch', 'keel.arch.first', 'juniper.couldyou', 'keel.wait'];
      f.keel_met = true;
      if (f.arch_open) return room.speakAll('keel.done', 'juniper.tired', 'keel.restful');
      if (f.owl_done) return f.arch_seen ? keelOpensArch(room) : room.speakAll('keel.thanks', 'juniper.blinking', 'keel.right');
      if (f.arch_seen) return room.speakAll(...(first ? HELLO : []), ...ARCH);   // willing, but the scaffold comes first
      room.speakAll(...(first ? HELLO : f.stick_held ? ['juniper.howowl', 'keel.scaffold.stick', 'juniper.anybody', 'keel.doors'] : ['keel.scaffold', 'juniper.hoped', 'keel.half']));
    } });
}
