// Learnable abilities (spells, gadgets, ...). The game supplies the list and the icon:
// list = { id: { name, ... } }, icon(ctx, entry, learned).
// `start` names the ones known from the beginning. With `cast: name`, using one on something plays that action from the
// room's `actions` first: she walks up as before, and it takes effect as the action lands, with sparks in the entry's
// `color` (#rrggbb) if it has one.
export default function powers({ list, icon, start = [], cast }) {
  const ids = Object.keys(list);
  const rgb = hex => hex && [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join();
  return {
    id: 'powers', version: 1, list,
    state: () => ({ learned: [...start] }),
    get learned() { return this.game.state.modules.powers.learned; },
    learn(id) { if (!this.has(id)) this.learned.push(id); },
    has(id) { return this.learned.includes(id); },
    icon: (ctx, id, learned) => icon(ctx, list[id], learned),
    drawHeld: (ctx, id) => icon(ctx, list[id], true),
    gesture: id => cast && { name: cast, color: rgb(list[id].color) },
    miss: (id, target) => ['power.miss', { name: list[id].name, target }],
    hud() {
      return { gap: 32, slots: ids.map(id => {
        const learned = this.has(id);
        return { filled: learned, name: list[id].name, hold: { type: 'powers', id }, icon: ctx => icon(ctx, list[id], learned) };
      }) };
    },
  };
}
