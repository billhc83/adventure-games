// People who remember things. A click gives the oldest piece of news not yet heard among those the player has
// earned, and once there is none left, a short idle line. What has been heard is kept in the save, in
// flags.<who>Heard. `idle` or a news line may be a list of ids, a short exchange. news: [[line id, when(game)], ...] in the order the story reaches them.
export function tell(room, who, news, idle) {
  const heard = room.game.flags[`${who}Heard`] ||= [];
  const first = line => [].concat(line)[0];        // a piece of news may be a short exchange: heard by its first id
  const next = news.find(([line, when]) => !heard.includes(first(line)) && (!when || when(room.game)));
  if (!next) return Array.isArray(idle) ? room.speakAll(...idle) : room.speak(idle);
  heard.push(first(next[0]));
  room.speakAll(...[].concat(next[0]));
}
