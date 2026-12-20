// Moonstone: what this game is made of. Only the modules listed here are loaded.
import inventory from '../../engine/mechanics/inventory/index.js';
import powers from '../../engine/mechanics/powers/index.js';
import journal from '../../engine/mechanics/journal/index.js';
import trace, { tracePuzzle } from '../../engine/mechanics/trace/index.js';
import lock from '../../engine/mechanics/lock/index.js';
import companion from '../../engine/mechanics/companion/index.js';
import map from './map.js';
import { ITEMS } from './items.js';
import { SPELLS, drawSpellIcon, drawBookIcon } from './spells.js';
import { STARS, EDGES } from './constellation.js';
import lines from './text/lines.js';
import { buildBedroom } from './rooms/bedroom.js';
import { buildHallway } from './rooms/hallway.js';
import { buildLibrary } from './rooms/library.js';
import { buildCourtyard } from './rooms/courtyard.js';
import { buildGarden } from './rooms/garden.js';
import { buildGreenhouse } from './rooms/greenhouse.js';
import { buildCellar } from './rooms/cellar.js';
import { buildKitchen } from './rooms/kitchen.js';
import { buildBoiler } from './rooms/boiler.js';
import { buildArchive } from './rooms/archive.js';
import { buildStudy } from './rooms/study.js';
import { buildTowerStairs } from './rooms/towerstairs.js';
import { buildClockRoom } from './rooms/clockroom.js';
import { buildRafters } from './rooms/rafters.js';

// Page one of the spellbook: the painting's stars at the same relative positions, with no lines between them.
const pageOne = {
  power: 'loosen', title: 'Page One',
  verse: lines['page1.verse'].split('\n'), say: 'page1.verse',
  puzzle: tracePuzzle({
    nodes: STARS.map(([u, v]) => [735 + u * 300, 330 + v * 230]), target: EDGES,
    clear: { x: 825, y: 606, w: 120, h: 34 }, noteAt: [865, 582],
    hint: lines['ui.trace.hint'], wrong: lines['ui.trace.wrong'],
  }),
  after: lines['page1.after'].split('\n'), sayAfter: 'page1.after', footer: lines['ui.page.footer'],
};

export default {
  installable: true,                          // has app.webmanifest and assets/icon.png
  id: 'moonstone',
  title: 'Larkhollow: The Sleepy Heartstone',
  version: 1,
  art: ['games/moonstone/assets/'],        // searched in order; a sequel adds its series folder after its own
  lines,
  // loading: 'games/moonstone/assets/loading/loading.jpg',   // turn on once the picture exists; until then, a plain screen
  voice: 'games/moonstone/assets/voice/',
  sounds: 'games/moonstone/assets/sfx/',
  intro: {
    image: 'games/moonstone/assets/cutscene/empty-cradle.jpg',
    ambient: 'amb-town',
    shots: [
      // How it all began, each over its own picture (docs/cutscene-prompts.md). Until one is drawn, the town is shown.
      ...[
        { from: [.72, .5, 1.4], to: [.28, .6, 1.4] },     // across from the sapphire pond to the soup
        { from: [.4, .5, 1.05], to: [.53, .53, 1.35] },    // in on Ottoline and the stone
        { from: [.36, .5, 1.25], to: [.6, .46, 1.35] },    // from the valley up the hill with her
        { from: [.64, .4, 1.75], to: [.5, .5, 1] },       // back from the cradle to the whole valley
        { to: [.42, .72, 1.5] },                          // same picture: down to the school
      ].map((cam, i) => ({ line: `intro.origin.${i + 1}`, image: `games/moonstone/assets/cutscene/origin-${Math.min(i + 1, 4)}.jpg`, ...cam })),
      { line: 'intro.1', to: [.5, .5, 1.12] },          // the whole town
      { line: 'intro.2', to: [.22, .66, 1.8] },         // the gems on the roofs and the blue tree
      { line: 'intro.3', to: [.62, .36, 2.2] },         // the empty cradle
      { line: 'intro.4', to: [.5, .5, 1] },
    ],
  },
  cutscenes: {
    // Over the pictures of docs/ending-prompts.md. A shot marked `when` is only shown if that was earned.
    ending: (() => {
      const pic = name => `games/moonstone/assets/cutscene/end-${name}.jpg`;
      const shot = (line, name, from, to, more) => ({ line: `end.${line}`, image: pic(name), from, to, ...more });
      return {
        image: pic('01-gems-melt'), sound: 'ending',
        shots: [
          shot('gems', '01-gems-melt', [.63, .42, 1.9], [.5, .5, 1]),                 // the stone, out to the town
          shot('willow', '02-willow-wakes', [.4, .3, 1.5], [.4, .45, 1.2]),           // nightcap, down to her face
          shot('nest', '03-nest-mended', [.5, .5, 1], [.46, .6, 1.18]),              // the nest
          shot('willow.nest', '03-nest-mended', null, [.34, .42, 1.4]),               // up to Willow
          shot('willow.owl', '04-willow-and-owl', [.7, .55, 1.5], [.5, .5, 1.1]),     // owl, across to Willow
          shot('frog', '05-button', [.5, .5, 1], [.3, .55, 1.25]),
          shot('fireflies', '06-fireflies', [.4, .65, 1.3], [.58, .4, 1.15], { when: 'fireflies' }),
          shot('downstairs', '10-ottoline', [.45, .4, 1.25], [.46, .39, 1.35]),   // Ottoline and her story, framed above the feet
          shot('last', '07-bedtime-at-dawn', [.28, .35, 1.6], [.55, .55, 1.05]),      // window to bed
          shot('glow.1', '08-across-the-valley', [.22, .45, 1.8], [.22, .42, 1.95]),  // the tower
          shot('glow.2', '08-across-the-valley', null, [.86, .45, 2]),                // across to the far hill
          shot('glow.3', '09-second-glow', [.32, .65, 1.5], [.5, .5, 1]),   // the roots, back to the whole hill
        ],
      };
    })(),
  },
  modules: [
    inventory({ items: ITEMS, gesture: 'give' }),                 // a thing used is held out first
    powers({ list: SPELLS, icon: drawSpellIcon, cast: 'cast' }),     // a spell is waved and pointed
    journal({
      name: 'Spellbook', title: 'The Spells', icon: drawBookIcon, pages: [pageOne],
      entries: [['loosen', 'A gentle unsticking'], ['bloom', 'Coax things to grow'], ['flow', 'Water, wherever it hides'], ['kindle', 'A small, obedient fire'], ['recall', 'What a place remembers'], ['mend', 'Make broken things whole']],
    }),
    map(),
    trace(),
    lock(),
    companion(),
  ],
  sprites: {
    chest: 'castle-chest', bed: 'elegant-fantasy-bed', table: 'fantasy-bedside-table', bookshelf: 'fantasy-bookshelf-v2',
    rug: 'fantasy-floor-rug-v2', desk: 'fantasy-desk', doorInside: 'door-inside', doorCrystal: 'door_crystal', painting: 'painting',
    window: 'window', sconce: 'sconce', candle: 'table-candle', frog: 'storybook-tree-frog', frogSapphire: 'storybook-tree-frog-v2',
    doorJuniper: 'door-juniper', doorTower: 'door-tower', doorCourt: 'door-court', banner: 'wall-banner', pictures: 'wall-pictures', portrait: 'portrait-ottoline', gemLamp: 'gem-lamp', sideTable: 'side-table',
    armour: 'suit-of-armour', plant: 'potted-plant',
    sealedShelf: 'sealed-shelf', libraryShelf: 'library-bookshelf', globe: 'globe', readingDesk: 'reading-desk', readingChair: 'reading-chair', ladder: 'rolling-ladder', stairDoor: 'stair-door',
    stairRubble: 'stair-rubble', star: 'wall-star', flame: 'sconce-flame', deskNote: 'desk-note', noteDesk: 'note-desk', noteChair: 'note-chair', noteLadder: 'note-ladder', noteShelf: 'note-shelf',
    moss: 'shelf-moss', drawer: 'shelf-drawer',
    doorKitchen: 'door-kitchen', doorStudy: 'door-study', doorArchive: 'door-archive', gardenGate: 'garden-gate',
    fountain: 'fountain', stoneBench: 'stone-bench', gemStatue: 'gem-statue', tobin: 'tobin', tobinTended: 'tobin-tended', keeperOttoline: 'keeper-ottoline', keeperAgnes: 'keeper-agnes', keepersBook: 'keepers-book', librarian: 'librarian', librarianFreed: 'librarian-freed', librarianAsleep: 'librarian-asleep', keepersRegister: 'keepers-register', hallStep: 'hall-step',
    gateStep: 'gate-step', pottingShed: 'potting-shed', trellis: 'trellis', trellisVines: 'trellis-vines', bucket: 'bucket', wateringCan: 'watering-can',
    washingLine: 'washing-line', roseArch: 'rose-arch', roseBud: 'rose-bud', roseBloom: 'rose-bloom', well: 'well', wellVines: 'well-vines',
    gardenTree: 'garden-tree', greenhouse: 'greenhouse', seedBeds: 'seed-beds',
    planterDry: 'planter-dry', planterWet: 'planter-wet', rainButt: 'rain-butt', jadeSprite: 'jade-sprite', jadeSpriteAsleep: 'jade-sprite-asleep',
    pottingBench: 'potting-bench', giantFern: 'giant-fern', jadeShrub: 'jade-shrub', hangingBasket: 'hanging-basket', lessonLeaf: 'lesson-leaf',
    wellOpen: 'well-open', wellRope: 'well-rope', wellSprite: 'well-sprite', wellSpriteDry: 'well-sprite-dry', slipper: 'slipper',
    vineRope: 'vine-rope', frozenFirefly: 'frozen-firefly', barrels: 'barrels', cellarShelves: 'cellar-shelves',
    stove: 'stove', stoveLit: 'stove-lit', cook: 'cook', workTable: 'work-table', potRack: 'pot-rack', hangingHerbs: 'hanging-herbs',
    spiceShelf: 'spice-shelf', barrelsAndSacks: 'barrels-and-sacks', stoolNote: 'stool-note', pantryHatch: 'pantry-hatch',
    boiler: 'boiler', boilerLit: 'boiler-lit', pipesAndValve: 'pipes-and-valve', gaugePanel: 'gauge-panel', boilerStairs: 'boiler-stairs', keeperBram: 'keeper-bram',
    sealedCabinet: 'sealed-cabinet', cabinetOpen: 'cabinet-open', recallPedestal: 'recall-pedestal', recallPedestalLit: 'recall-pedestal-lit', dustShelf: 'dust-shelf',
    spectacles: 'spectacles', cinnamonJar: 'cinnamon-jar', recordStacks: 'record-stacks', candleStand: 'candle-stand',
    studyBed: 'study-bed', studyDesk: 'study-desk', studyWardrobe: 'study-wardrobe', journalStand: 'journal-stand', willow: 'willow', porcelainShard: 'porcelain-shard',
    towerStair: 'tower-stair', towerStairGrown: 'tower-stair-grown', gears: 'gears', liftFlooded: 'lift-flooded', liftDry: 'lift-dry', gemClock: 'gem-clock',
    stoneCradle: 'stone-cradle', heartstone: 'heartstone', owl: 'owl', owlNest: 'owl-nest', rafterPost: 'rafter-post', owlFeather: 'owl-feather',
    littleBird: 'little-bird', birdBath: 'bird-bath', oldNest: 'old-nest', newNest: 'new-nest', mossTuft: 'moss-tuft', woolTuft: 'wool-tuft', strawBundle: 'straw-bundle', sleepingWillow: 'sleeping-willow', moonPebble: 'moon-pebble',
    lessonBud0: 'lesson-bud0', lessonBud1: 'lesson-bud1', lessonBud2: 'lesson-bud2', lessonBud3: 'lesson-bud3',
  },
  sheets: { juniper: 'juniper', cast: 'juniper-wand', give: 'juniper-give' },
  puppets: { ottoline: 'ottoline' },
  start: 'bedroom',
  rooms: { bedroom: buildBedroom, hallway: buildHallway, library: buildLibrary, courtyard: buildCourtyard, garden: buildGarden, greenhouse: buildGreenhouse, well: buildCellar, kitchen: buildKitchen, boiler: buildBoiler, archive: buildArchive, study: buildStudy, towerstairs: buildTowerStairs, clockroom: buildClockRoom, rafters: buildRafters },
};
