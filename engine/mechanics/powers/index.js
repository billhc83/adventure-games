// Learnable abilities (spells, gadgets, ...). The game supplies the list and the icon:
// list = { id: { name, ... } }, icon(ctx, entry, learned).
export default function powers({ list, icon }) {
  const ids = Object.keys(list);
  return {
    id: 'powers', version: 1, list,
    state: () => ({ learned: [] }),
    get learned() { return this.game.state.modules.powers.learned; },
    learn(id) { if (!this.has(id)) this.learned.push(id); },
    has(id) { return this.learned.includes(id); },
    icon: (ctx, id, learned) => icon(ctx, list[id], learned),
    drawHeld: (ctx, id) => icon(ctx, list[id], true),
    miss: (id, target) => ['power.miss', { name: list[id].name, target }],
    hud() {
      return { gap: 32, slots: ids.map(id => {
        const learned = this.has(id);
        return { filled: learned, name: list[id].name, hold: { type: 'powers', id }, icon: ctx => icon(ctx, list[id], learned) };
      }) };
    },
  };
}
