// The second Moonstone story, just begun: for now the way into the town and one room of it.
// See ../moonstone for the first.
import inventory from '../../engine/mechanics/inventory/index.js';
import combine from '../../engine/mechanics/combine/index.js';
import powers from '../../engine/mechanics/powers/index.js';
import follower from '../../engine/mechanics/follower/index.js';
import journal from '../../engine/mechanics/journal/index.js';
import companion from '../../engine/mechanics/companion/index.js';
import seeker, { scrapSeek, seekPage } from './seek.js';
import lines from './text/lines.js';
import { buildCourt } from './rooms/court.js';
import { buildHallway } from './rooms/hallway.js';
import { buildBedroom } from './rooms/bedroom.js';
import { buildKitchen } from './rooms/kitchen.js';
import { buildBoiler } from './rooms/boiler.js';
import { buildArchive } from './rooms/archive.js';
import { buildStudy } from './rooms/study.js';
import { buildGarden } from './rooms/garden.js';
import { buildGreenhouse } from './rooms/greenhouse.js';
import { buildWell } from './rooms/well.js';
import { buildTowerStairs } from './rooms/towerstairs.js';
import { caveRooms } from './rooms/caves.js';
import { buildClockRoom } from './rooms/clockroom.js';
import { buildRafters } from './rooms/rafters.js';
import { buildLibrary } from './rooms/library.js';
import { buildApproach } from './rooms/approach.js';
import { buildShop } from './rooms/shop.js';
import { buildSquare } from './rooms/square.js';
import { buildInn } from './rooms/inn.js';
import { buildGemGate, buildGemWheel, buildGemStudy } from './rooms/gemhall.js';
import { buildBloomHall, BLOOM_ITEMS, BLOOM_POWERS } from './rooms/bloomhall.js';
import { waterRooms, waterItems, waterPowers, waterUpgrades } from './rooms/waterhall.js';
import { buildRootGate, buildRootOne, buildRootTwo, buildRootWall, buildRootChamber, ROOT_ITEMS, ROOT_POWERS } from './rooms/roothall.js';
import lock from '../../engine/mechanics/lock/index.js';
import { PaperScene } from '../../engine/closeups/paper.js';
import { drawScroll } from './scroll.js';
import { buildWorld } from './world/world.js';

// the outdoor models, the ground tiles and the crooked tree from the end of the first story
const MODELS = ['towerstair', 'oak', 'pine', 'birch', 'bush', 'berrybush', 'flowerbush', 'hedge', 'fence', 'gate', 'boulder', 'rocks', 'flatstone',
  'longgrass', 'seedgrass', 'fern', 'stump', 'log', 'mushrooms', 'hedgeend', 'fencepost', 'turf', 'earth', 'gemtree', 'lilypad', 'waterlily', 'cattail', 'cliff', 'cliffb', 'cliffend', 'steps', 'wall', 'wallb', 'wallend', 'wallbroken', 'cobble', 'sand', 'moss', 'stony', 'bare',
  'cavefloor', 'cavewall5', 'cavewall6', 'cavewall7', 'cavewall9', 'cavewall10', 'cavewall14', 'sootwall', 'sootwall_clean', 'sootwall_end',
  'blanketdoor', 'blanketdoor_open', 'blanketdoor_b', 'splitrock', 'crags', 'crags_b', 'chimney_a', 'chimney_c', 'cavestair', 'cavelamp', 'fireplace', 'fireplace_laid',
  'cavetable', 'smalltable', 'cavebench', 'cavestool', 'chair_tam', 'chair_shale', 'chair_guest', 'chair_left', 'chair_right', 'tablebowl', 'tablebowl_scraped', 'loaf',
  'cavechest', 'cavechest_open', 'cavedish', 'cavedish_new', 'caveseat', 'cookpot_on', 'cookpot_down', 'flintsteel', 'drippot', 'rockbed', 'rockbed_rumpled', 'patchblanket',
  'treasureledge', 'chalkstub', 'pebbleline', 'stoneshelf', 'shawlpeg', 'mushroomstrings', 'kneeboot', 'findheap', 'findlitter', 'bunks', 'bunks_snorer',
  'flintbox', 'flintbox_new', 'jarshelf', 'rootstrings',
  'townwall', 'gatearch', 'lamppost', 'signpost',
  'cottage', 'shop', 'inn', 'rooftop', 'rooftopred', 'housewest', 'houseeast', 'tower', 'academy'];

// the flower shop's counter and what lies on it (art/shop/)
const SHOP = ['shop-counter', 'bell-jar', 'order-book', 'honey-pot'];

// Moonstone's own things, borrowed to furnish the town
const BORROWED = { well: 'well', bench: 'stone-bench', hallStep: 'hall-step', rug: 'fantasy-floor-rug-v2', workTable: 'work-table',
  shelves: 'cellar-shelves', spiceShelf: 'spice-shelf', sacks: 'barrels-and-sacks', herbs: 'hanging-herbs', window: 'window', sconce: 'sconce',
  // the school, furnished as in the first story
  doorJuniper: 'door-juniper', doorTower: 'door-tower', doorCourt: 'door-court', banner: 'wall-banner', pictures: 'wall-pictures', portrait: 'portrait-ottoline',
  gemLamp: 'gem-lamp', sideTable: 'side-table', armour: 'suit-of-armour', plant: 'potted-plant', sealedShelf: 'sealed-shelf', libraryShelf: 'library-bookshelf',
  globe: 'globe', readingDesk: 'reading-desk', readingChair: 'reading-chair', ladder: 'rolling-ladder', stairDoor: 'stair-door', doorKitchen: 'door-kitchen',
  doorStudy: 'door-study', doorArchive: 'door-archive', gardenGate: 'garden-gate', fountain: 'fountain', birdBath: 'bird-bath',
  // the rest of the school and its grounds
  doorInside: 'door-inside', gateStep: 'gate-step', vineRope: 'vine-rope', boilerStairs: 'boiler-stairs', pantryHatch: 'pantry-hatch', greenhouse: 'greenhouse',
  liftDry: 'lift-dry',
  // Button, and the owl up on the tower
  bed: 'elegant-fantasy-bed', bedsideTable: 'fantasy-bedside-table', bookshelf: 'fantasy-bookshelf-v2', desk: 'fantasy-desk', chest: 'castle-chest',
  studyBed: 'study-bed', studyDesk: 'study-desk', studyWardrobe: 'study-wardrobe', journalStand: 'journal-stand',
  stove: 'stove', potRack: 'pot-rack', recordStacks: 'record-stacks', candleStand: 'candle-stand',
  frog: 'storybook-tree-frog', owl: 'owl' };

// plain icon for the bar
// the scrap of the old scroll, and the Seek spell that makes it glow (art to come)
const scrap = c => { c.fillStyle = '#e6d6a8'; c.beginPath(); c.moveTo(-14, -10); c.lineTo(6, -14); c.lineTo(14, -2); c.lineTo(8, 4); c.lineTo(14, 12); c.lineTo(-10, 14); c.closePath(); c.fill();
  c.strokeStyle = '#9a8350'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.arc(-1, 0, 5, 0.6, 5.7); c.stroke(); };
// the satchel: a leather bag with its flap buckled over
const satchelIcon = c => { c.lineCap = 'round'; c.strokeStyle = '#6a4222'; c.lineWidth = 3; c.beginPath(); c.moveTo(-13, -6); c.quadraticCurveTo(0, -24, 13, -6); c.stroke();
  c.fillStyle = '#9a6433'; c.beginPath(); c.roundRect(-18, -7, 36, 24, 5); c.fill(); c.fillStyle = '#b87c44'; c.beginPath(); c.roundRect(-18, -8, 36, 13, [5, 5, 10, 10]); c.fill();
  c.fillStyle = '#e3bd63'; c.fillRect(-3, 2, 6, 7); };
// the hushbell, a pale little flower bell
const hushbell = c => { c.strokeStyle = '#4f7a46'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(3, 4, 0, -4); c.stroke();
  c.fillStyle = '#d8e6f4'; c.beginPath(); c.moveTo(-10, -2); c.quadraticCurveTo(0, -22, 10, -2); c.closePath(); c.fill(); c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(0, -1, 3, 0, 7); c.fill(); };
// fishing: the stick and string make the pole, and the hook (a carried item that sets `has_hook`) lets it catch; the fish are plain placeholders until the lake town
const stick = c => { c.strokeStyle = '#b5793f'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, 14); c.lineTo(14, -14); c.stroke(); };
const string = c => { c.strokeStyle = '#d8d4c4'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, 12); c.bezierCurveTo(-4, -16, 6, 16, 14, -12); c.stroke(); };
const hook = c => { c.strokeStyle = '#b9c0cc'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, -14); c.lineTo(4, 5); c.arc(-2, 5, 6, 0, Math.PI); c.stroke(); };
const fish = (body, belly) => c => { c.fillStyle = body; c.beginPath(); c.ellipse(-2, 0, 14, 7, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(10, 0); c.lineTo(18, -7); c.lineTo(18, 7); c.fill();
  c.fillStyle = belly; c.beginPath(); c.ellipse(-3, 3, 11, 3, 0, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(-10, -2, 1.6, 0, 7); c.fill(); };
const rod = c => { stick(c); c.strokeStyle = '#d8d4c4'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(14, -14); c.quadraticCurveTo(18, 0, 12, 12); c.stroke(); c.fillStyle = '#d63a30'; c.beginPath(); c.arc(12, 13, 3, 0, 7); c.fill(); };
// the book on the bar: Willow gives it at the start; its left page holds what was written down with Willow, its right the Seek lesson (art to come)
const book = c => { c.fillStyle = '#5a1f2a'; c.fillRect(-15, -17, 30, 34); c.strokeStyle = '#c9a24a'; c.lineWidth = 2; c.strokeRect(-15, -17, 30, 34);
  c.fillStyle = '#e8d9b0'; c.fillRect(-12, -14, 4, 28); c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(4, 6, 4, 0, 7); c.fill(); };
// the scroll from behind the arch: a paper, opened from the bar (art to come)
const scrollIcon = c => { c.fillStyle = '#e6d6a8'; c.fillRect(-15, -10, 30, 20); c.strokeStyle = '#9a8350'; c.lineWidth = 2; c.strokeRect(-15, -10, 30, 20);
  c.fillStyle = '#c9b27a'; c.beginPath(); c.ellipse(-15, 0, 4, 10, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(15, 0, 4, 10, 0, 0, 7); c.fill(); };
// the sail (a cloth to wipe with; stick + sail make the scrubber, docs/items-spells.md) and the Gem Hall's leaf (art to come)
const sail = c => { c.fillStyle = '#d8d0c0'; c.beginPath(); c.moveTo(-14, 13); c.lineTo(-14, -13); c.lineTo(14, 9); c.closePath(); c.fill(); c.strokeStyle = '#8a8270'; c.lineWidth = 2; c.stroke(); };
const scrubber = c => { stick(c); c.fillStyle = '#d8d0c0'; c.beginPath(); c.ellipse(9, -9, 11, 8, -.8, 0, 7); c.fill(); c.strokeStyle = '#8a8270'; c.lineWidth = 2; c.beginPath(); c.moveTo(1, -6); c.lineTo(8, 1); c.stroke(); };
const leafIcon = c => { c.fillStyle = '#e8a04a'; c.beginPath(); c.ellipse(0, 0, 16, 8, -.7, 0, 7); c.fill(); c.strokeStyle = '#7a3a22'; c.lineWidth = 2; c.beginPath(); c.moveTo(-11, 11); c.lineTo(11, -11); c.stroke(); };
const seekIcon = (c, e, learned) => { c.fillStyle = learned ? (e.fill || '#ffffff') : 'rgba(255,255,255,.1)'; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); };

// Cook's loaf, in its cloth, to take to the caves
const loafIcon = c => { c.fillStyle = '#d9cfb4'; c.beginPath(); c.moveTo(-18, 6); c.lineTo(-12, -2); c.lineTo(14, -1); c.lineTo(18, 9); c.lineTo(8, 14); c.lineTo(-13, 13); c.closePath(); c.fill();
  c.fillStyle = '#b9702c'; c.beginPath(); c.ellipse(0, 0, 14, 10, 0, 0, 7); c.fill(); c.fillStyle = '#d0883a'; c.beginPath(); c.ellipse(-1, -3, 11, 6, 0, 0, 7); c.fill();
  c.strokeStyle = '#f0cd8c'; c.lineWidth = 2.5; c.lineCap = 'round'; for (const x of [-6, 0, 6]) { c.beginPath(); c.moveTo(x - 2, -6); c.lineTo(x + 2, 1); c.stroke(); } };

const seek = seeker();

export default {
  id: 'moonstone2',
  onDemand: true,
  speakers: { juniper: 'Juniper', willow: 'Willow', clover: 'Clover', keel: 'Mr. Keel', cook: 'Cook Marigold', barley: 'Barley', librarian: 'Librarian', tobin: 'Tobin',
    cinder: 'Mother Cinder', tam: 'Tam', shale: 'Shale', mica: 'Mica', nib: 'Nib', flick: 'Flick', limbot: 'Limbot' },
  barStrip: true,                                   // open areas keep the item bar on a black strip below the world
  keep: ['turf', 'moss', 'stony', 'bare'],          // ground tiles: a neighbour's floor is baked as soon as it is seen
  title: 'Moonstone 2',
  version: 1,
  art: ['games/moonstone2/assets/', 'games/moonstone/assets/'],    // a sequel: what it has not made, it borrows
  // `swing` is the net's motion, a stand-in for swinging a stick (placeholder: art to come); `give` is borrowed from the first story
  sheets: { juniper: 'juniper', clover: 'clover', marigold: 'marigold', barley: 'barley', cloverGive: 'clover-give', willow: 'willow', willowOffer: 'willow-offer', keel: 'keel', tobin: 'tobin', librarian: 'librarian', cast: 'juniper-wand', give: 'juniper-give', swing: 'juniper-net', fishcast: 'juniper-fishcast', fishreel: 'juniper-fishreel',
    // the cave people (rooms/caves.js)
    cinderSit: 'mother-cinder-sit', tam: 'tam', shale: 'shale', shaleSit: 'shale-sit', mica: 'mica', mica1: 'mica1', nib: 'nib', nib1: 'nib1', flick: 'flick', tuck: 'tuck', limbot: 'limbot' },
  sprites: { ...Object.fromEntries([...MODELS, ...SHOP].map(m => [m, m])), towerPainting: 'tower-painting', towerstairFilled: 'towerstair-filled', towerstairOpen: 'towerstair-open', towerScroll: 'tower-scroll', ...BORROWED },
  sounds: 'games/moonstone2/assets/sfx/',
  lines,
  modules: [
    inventory({ items: { scrap: { name: 'Scrap of scroll', icon: scrap, seek: scrapSeek, gesture: 'give' }, hushbell: { name: 'Hushbell', icon: hushbell, gesture: 'give' },
      stick: { name: 'Stick', icon: stick, gesture: 'swing' }, scroll: { name: 'Scroll', icon: scrollIcon, read: (game, from) => game.push(new PaperScene({ line: 'scroll.page', picture: drawScroll, torn: true }), from) }, string: { name: 'String', icon: string }, hook: { name: 'Hook', icon: hook },
      sprat: { name: 'Sprat', icon: fish('#aab6c4', '#e6ecf2') }, mullet: { name: 'Mullet', icon: fish('#8a9aa0', '#d8d4c0') }, gurnard: { name: 'Gurnard', icon: fish('#c8604a', '#f0c8b0') },
      loaf: { name: 'Loaf', icon: loafIcon, gesture: 'give' },
      ...BLOOM_ITEMS,
      sail: { name: 'Sail', icon: sail }, leaf_gem: { name: 'Gem leaf', icon: leafIcon },
      ...waterItems, ...ROOT_ITEMS },
      // the bar is for what she works with; what she gathers goes in the satchel (docs/items-spells.md)
      bar: ['stick', 'sail', 'mirror', 'string', 'pole_net'],
      satchel: { name: 'Satchel', icon: satchelIcon, rest: 'Odds and ends', sections: [
        { title: 'Flowers and seeds', items: ['hushbell', ...Object.keys(BLOOM_ITEMS).filter(id => id !== 'pole_net' && id !== 'leaf_bloom')] },
        { title: 'Catches', items: ['sprat', 'mullet', 'gurnard'] },
        { title: 'Keepers\' things', items: ['leaf_gem', 'leaf_root', 'leaf_water', 'leaf_bloom', 'keeper_wheel', 'sea_gem', 'sack_earth'] },
        { title: 'Papers', items: ['scrap', 'scroll'] },
      ] } }),
    powers({ list: { seek: { name: 'Seek', color: '#ffffff' }, ...BLOOM_POWERS, ...waterPowers, ...ROOT_POWERS }, icon: (c, e, learned) => (e.icon || seekIcon)(c, e, learned), cast: 'cast' }),
    seek,
    journal({ name: 'Book', title: 'The Book', icon: book, pages: [seekPage(() => seek.game, lines)], entries: [['seek', 'Find what is lost']], aim: g => g.flags.scroll_written ? 'journal.scroll' : null, aimTitle: '' }),
    companion(),
    combine({ dud: 'combine.dud', parts: ['inventory:stick', 'inventory:sail', 'inventory:mirror', 'inventory:string'], recipes: [
      { of: ['inventory:stick', 'inventory:string'], makes: 'pole', name: 'Fishing pole', line: 'combine.pole', icon: rod },
      // the scrubber wipes (the Glass Gate); its upgrade with Ebb, the drying tool, waits for the lake (the gate's side door already takes `drying`)
      { of: ['inventory:stick', 'inventory:sail'], makes: 'scrubber', name: 'Scrubber', line: 'combine.scrubber', gesture: 'swing', icon: scrubber },
    ], upgrades: waterUpgrades }),
    follower(),
    lock(),
  ],
  start: 'bedroom',
  movedRooms: { grounds: 'w_1_4' },        // a save made in a room that has gone starts at the other's middle
  rooms: { ...buildWorld(), approach: buildApproach, square: buildSquare, shop: buildShop, inn: buildInn, court: buildCourt, hallway: buildHallway, library: buildLibrary, bedroom: buildBedroom, kitchen: buildKitchen, boiler: buildBoiler,
    archive: buildArchive, study: buildStudy, garden: buildGarden, greenhouse: buildGreenhouse, well: buildWell, towerstairs: buildTowerStairs, clockroom: buildClockRoom, rafters: buildRafters,
    gemgate: buildGemGate, gemwheel: buildGemWheel, gemstudy: buildGemStudy, ...waterRooms, ...caveRooms,
    rootgate: buildRootGate, rootone: buildRootOne, roottwo: buildRootTwo, rootwall: buildRootWall, rootchamber: buildRootChamber,
    bloomhall: buildBloomHall },
};
