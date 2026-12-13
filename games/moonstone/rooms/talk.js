// People who remember things (docs/npcs.md). A click gives the oldest piece of news not yet heard among those the
// player has earned, and once there is none left, a short idle line. What has been heard is kept in the save, in
// flags.<who>Heard. news: [[line id, when(game)], ...] in the order the story reaches them.
export function tell(room, who, news, idle) {
  const heard = room.game.flags[`${who}Heard`] ||= [];
  const next = news.find(([line, when]) => !heard.includes(line) && (!when || when(room.game)));
  if (!next) return room.speak(idle);
  heard.push(next[0]);
  room.speak(next[0]);
}
