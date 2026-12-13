// Carried items. `items` is { id: { name, icon(ctx), read? } }; icons draw centred on (0,0) inside a ~44px box.
// An item with read(game, from) is a paper: clicking it on the bar opens it, so it is never held.
export default function inventory({ items, slots = 6 }) {
  let newItem = null;                       // for the glow on a fresh pickup; not saved
  return {
    id: 'inventory', version: 1,
    state: () => ({ items: [] }),
    get items_() { return this.game.state.modules.inventory.items; },
    add(id) { if (!this.items_.includes(id)) this.items_.push(id); newItem = { id, t: this.game.time }; },
    remove(id) { const i = this.items_.indexOf(id); if (i >= 0) this.items_.splice(i, 1); },
    has(id) { return this.items_.includes(id); },
    drawHeld: (ctx, id) => items[id].icon(ctx),
    miss: id => ['item.miss', { name: items[id].name.toLowerCase() }],
    hud() {
      return { slots: Array.from({ length: slots }, (_, i) => {
        const id = this.items_[i];
        if (!id) return { filled: false };
        return {
          filled: true, name: items[id].name, lift: true, icon: items[id].icon,
          ...(items[id].read ? { open: from => items[id].read(this.game, from) } : { hold: { type: 'inventory', id } }),
          glow: () => newItem?.id === id ? Math.max(0, 1 - (this.game.time - newItem.t) / 1.6) * (.5 + .5 * Math.sin(this.game.time * 10)) : 0,
        };
      }) };
    },
  };
}
