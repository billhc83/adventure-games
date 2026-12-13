// Which room needs the player next, and the way there. Button gives their own room's hint while the next thing to do
// is where they are; otherwise they hop to the door that leads toward it.
import { PLACES, taken } from './pieces.js';
import { LININGS } from './pickup.js';

// Every way out of every room: the room it leads to, and the prop to walk to.
export const EXITS = {
  bedroom: { hallway: 'door' },
  hallway: { bedroom: 'bedroom-door', library: 'tower-door', courtyard: 'courtyard-door' },
  library: { hallway: 'hall-door', towerstairs: 'stairs' },
  courtyard: { hallway: 'hall-step', kitchen: 'kitchen-door', study: 'potion-door', garden: 'gate', archive: 'music-door' },
  garden: { courtyard: 'gate-step', greenhouse: 'greenhouse', well: 'well' },
  greenhouse: { garden: 'glass-door' },
  well: { garden: 'rope' },
  kitchen: { courtyard: 'court-door', boiler: 'hatch' },
  boiler: { kitchen: 'stairs' },
  archive: { courtyard: 'court-door' },
  study: { courtyard: 'court-door' },
  towerstairs: { library: 'library-door', clockroom: 'stair' },
  clockroom: { towerstairs: 'stair-down', rafters: 'lift' },
  rafters: { clockroom: 'lift-down' },
};

const LINING_ROOM = { straw: 'garden', wool: 'garden', moss: 'greenhouse', feather: 'rafters' };

// The rooms where the story can be moved along right now. More than one when the order is free.
export function goals(game) {
  const f = game.flags, knows = id => game.mod.powers.has(id), has = id => game.mod.inventory.has(id);
  if (f.ended) return [];
  if (!f.doorFree) return ['bedroom'];
  if (!f.courtyardOpen) return [has('gardenKey') ? 'hallway' : 'library'];
  if (!knows('bloom')) return [f.canTaken || f.watered ? 'greenhouse' : 'garden'];
  if (!knows('flow')) return [!f.wellKeyTaken ? 'courtyard' : !f.wellRope ? 'garden' : 'well'];
  if (!knows('kindle')) {
    if (!f.coldWater) return [f.bucketTaken ? 'courtyard' : 'garden'];
    if (!f.kitchenOpen) return ['courtyard'];
    return [f.stoveSage || has('sage') ? 'kitchen' : 'greenhouse'];
  }
  if (!knows('mend')) {
    const open = [];                                      // the boiler and the Archive can be done in either order
    if (!f.studyKeyTaken) open.push('boiler');
    if (!knows('recall')) open.push(!f.archiveOpen ? 'courtyard' : f.slipperTaken ? 'archive' : 'well');
    if (open.length) return open;
    if (!f.studyOpen) return ['courtyard'];
    const missing = PLACES.filter(place => !taken(f, place));
    return f.journalRead && f.replaySeen && missing.length ? missing : ['study'];
  }
  if (!f.stairMended) return ['library'];
  if (!f.stairGrown) return ['towerstairs'];
  if (!f.gearsThawed || !f.liftDrained || !f.clockSet) return ['clockroom'];
  if (!f.nestFound || !f.owlMet) return ['rafters'];
  if (f.stoneHeld) return ['clockroom'];
  if (!f.nestBuilt && !f.pebbleDown) {
    if (!f.birdAsked) return ['courtyard'];
    const missing = LININGS.filter(which => !f[`got-${which}`]);
    return missing.length ? missing.map(which => LINING_ROOM[which]) : ['courtyard'];
  }
  return ['rafters'];
}

// The next room on the shortest way from `here` to any of `targets`, or null if `here` is one of them.
export function nextRoom(here, targets) {
  if (!targets.length || targets.includes(here)) return null;
  const queue = Object.keys(EXITS[here]).map(room => [room, room]), seen = new Set([here]);
  for (const [room, first] of queue) {
    if (targets.includes(room)) return first;
    if (seen.has(room)) continue;
    seen.add(room);
    queue.push(...Object.keys(EXITS[room]).map(next => [next, first]));
  }
  return null;
}

// For a companion: where to lead the player from room `here`, if the next thing to do is somewhere else.
export const leadFrom = here => (room) => {
  const next = nextRoom(here, goals(room.game));
  if (!next) return null;
  const { use } = room.props.find(p => p.id === EXITS[here][next]);
  const aside = use.x > room.def.w / 2 ? -.9 : .9;        // beside the door, not on top of it
  return { x: use.x + aside, y: use.y, line: 'frog.follow' };
};
