// Finding the way through a game's rooms, for a companion that leads the player on. See docs/toolbox.md.
// exits: every way out of every room, { room: { roomItLeadsTo: id of the prop to walk to } }.

// The next room on the shortest way from `here` to any of `targets`, or null if `here` is one of them.
export function nextRoom(exits, here, targets) {
  if (!targets.length || targets.includes(here)) return null;
  const queue = Object.keys(exits[here]).map(room => [room, room]), seen = new Set([here]);
  for (const [room, first] of queue) {
    if (targets.includes(room)) return first;
    if (seen.has(room)) continue;
    seen.add(room);
    queue.push(...Object.keys(exits[room]).map(next => [next, first]));
  }
  return null;
}

// For a companion in room `here`: where to lead the player if the next thing to do is somewhere else.
// goals(game) lists the rooms where the story can be moved along right now; line is what is said on the way.
export const leadFrom = ({ exits, goals, line }, here) => (room) => {
  const next = nextRoom(exits, here, goals(room.game));
  if (!next) return null;
  const { use } = room.props.find(p => p.id === exits[here][next]);
  const aside = use.x > room.def.w / 2 ? -.9 : .9;        // beside the door, not on top of it
  return { x: use.x + aside, y: use.y, line };
};
