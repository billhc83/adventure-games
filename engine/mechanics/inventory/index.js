import { SatchelScene } from '../../closeups/satchel.js';
// Carried items. `items` is { id: { name, icon(ctx), read? } }; icons draw centred on (0,0) inside a ~44px box.
// An item with read(game, from) is a paper: clicking it on the bar opens it, so it is never held.
// An item with `action: name` is used from where the player stands: holding it, a click in a room whose `actions` has that
// name turns them that way and plays the animation, with no walking.
// With `gesture: name`, using an item on something plays that room action first, after walking up, with the item drawn in
// the hand (an item's own `gesture` overrides it).
// An item with `seek: game => 0|1|2|3` glows white on the bar for as long as the level is above 0, brighter, faster and (at 3)
// sparkling as it rises. The level is read every frame and never saved; the game decides what it means.
//
// With `bar: [ids]` (and `satchel`), only those items go on the bar, each in its own fixed place; everything else is
// kept in a satchel: one more slot, which opens a tray with no limit on how much it holds.
// satchel = { name, icon(ctx), empty?, rest?, sections: [{ title, items: [ids] }] }; `rest` titles what no section names.
// A satchel item is still shown on the bar while it is held, or while its `seek` level is above 0.
export default function inventory({ items, slots = 6, start = [], gesture, bar, satchel }) {
  let newItem = null;                       // for the glow on a fresh pickup; not saved
  return {
    id: 'inventory', version: 1,
    state: () => ({ items: [...start] }),
    get items_() { return this.game.state.modules.inventory.items; },
    add(id) { if (!this.items_.includes(id)) this.items_.push(id); newItem = { id, t: this.game.time }; },
    remove(id) { const i = this.items_.indexOf(id); if (i >= 0) this.items_.splice(i, 1); },
    has(id) { return !!items[id] && this.items_.includes(id); },     // an earlier save may hold one since dropped
    action: id => items[id].action,
    drawHeld: (ctx, id) => items[id].icon(ctx),
    gesture: id => { const name = items[id].gesture ?? gesture; return name && { name, show: items[id].icon }; },
    miss: id => ['item.miss', { name: items[id].name.toLowerCase() }],
    label: id => items[id]?.name,
    // how fresh a pickup is: 1 as it is taken, 0 a moment later
    fresh(id) { return newItem?.id === id ? Math.max(0, 1 - (this.game.time - newItem.t) / 1.6) : 0; },
    slot_(id) {
      return {
        filled: true, name: items[id].name, lift: true, icon: items[id].icon,
        ...(items[id].read ? { open: from => items[id].read(this.game, from) } : { hold: { type: 'inventory', id } }),
        ...(items[id].seek && { seek: () => items[id].seek(this.game) | 0 }),
        glow: () => this.fresh(id) * (.5 + .5 * Math.sin(this.game.time * 10)),
      };
    },
    // What the satchel holds, as [{ title, ids }], leaving out empty sections.
    stored() {
      const kept = this.items_.filter(id => items[id] && !bar.includes(id)), named = new Set(satchel.sections.flatMap(s => s.items));
      return [...satchel.sections.map(s => ({ title: s.title, ids: s.items.filter(id => kept.includes(id)) })),
        { title: satchel.rest, ids: kept.filter(id => !named.has(id)) }].filter(s => s.ids.length);
    },
    hud() {
      if (!bar) return { slots: Array.from({ length: slots }, (_, i) => (this.items_[i] ? this.slot_(this.items_[i]) : { filled: false })) };
      const held = this.game.held, kept = this.stored().flatMap(s => s.ids);
      const out = kept.filter(id => (held?.type === 'inventory' && held.id === id) || (items[id].seek && (items[id].seek(this.game) | 0) > 0));
      const fresh = kept.find(id => this.fresh(id) > 0);
      return { slots: [
        ...bar.map(id => (this.has(id) ? this.slot_(id) : { filled: false })),
        {
          filled: true, name: satchel.name, open: (from, carried) => this.game.push(new SatchelScene({ inventory: this, items, carried, ...satchel }), from),
          icon: ctx => {
            satchel.icon(ctx);
            const f = fresh ? this.fresh(fresh) : 0;          // a new thing drops into it
            if (f > 0) { ctx.save(); ctx.translate(0, -58 * f); ctx.globalAlpha = Math.min(1, f * 2.5); ctx.scale(.5 + f * .4, .5 + f * .4); items[fresh].icon(ctx); ctx.restore(); }
          },
          glow: () => (fresh ? this.fresh(fresh) * (.5 + .5 * Math.sin(this.game.time * 10)) : 0),
        },
        ...out.map(id => this.slot_(id)),
      ] };
    },
  };
}
