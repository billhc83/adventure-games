// Merging two things on the bar into one, and splitting them again. Hold a thing and click another: any two merge.
// A pair with a recipe becomes that thing; any other pair becomes a dud that works on nothing until split.
// recipes = [{ of: ['inventory:stick', 'powers:spark'], makes: 'torch', name: 'Torch', icon?(ctx), line? }]
// A recipe with `gesture: name` plays that action from the room's `actions` when the thing is used on something: she
// walks up first, and it takes effect as the action lands.
// `line` is said on merging; `dud` is the line id said when a pair has no recipe.
// upgrades = [{ of: 'scrubber', with: 'powers:ember', makes: 'torch', name, icon?, line?, gesture? }]
// Using a power (or any other part named in an upgrade) on a made thing changes it into another. The power is not taken
// and stays usable, the player's own action for it is played first (the powers module's `cast`), and a thing made this
// way can have upgrades of its own. Splitting returns the parts and drops the upgrades.
// A recipe or upgrade with `show: true` draws its icon in her hand during its gesture (for `give`).
// A room reacts in onItem(room, held) to held.type 'combine' and held.id `makes`, and calls spend(id) to use it up.
// With `parts: ['inventory:stick', ...]`, only those can be joined to each other; clicking anything else just takes it up.
// The parts are never taken away: has() on their own module stays true, and they are only dimmed on the bar.
const key = part => `${part.type}:${part.id}`;

export default function combine({ recipes = [], upgrades = [], dud, parts } = {}) {
  const joinable = parts && new Set(parts);
  const table = new Map(recipes.map(r => [[...r.of].sort().join('+'), r]));
  const better = new Map(upgrades.map(u => [`${u.of}+${u.with}`, u]));
  const casters = new Set(upgrades.map(u => u.with.split(':')[0]));      // modules whose things can upgrade
  return {
    id: 'combine', version: 1,
    state: () => ({ made: [] }),          // [[part, part]], a part being { type: module id, id }

    // Every merged thing whose parts are both still owned: { id, name, parts, recipe, pair }.
    get things() {
      return this.game.state.modules.combine.made
        .filter(parts => parts.every(p => this.game.mod[p.type]?.has(p.id)))
        .map(parts => {
          const pair = parts.map(key).sort().join('+'), recipe = table.get(pair);
          let thing = { id: recipe?.makes ?? pair, name: recipe?.name ?? parts.map(p => this.nameOf(p)).join(' + '), recipe };
          for (const part of this.upgraded[pair] || []) {
            const up = better.get(`${thing.id}+${part}`);
            if (up) thing = { id: up.makes, name: up.name, recipe: up };
          }
          return { ...thing, parts, pair };
        });
    },
    get upgraded() { return this.game.state.modules.combine.upgraded ??= {}; },     // absent in older saves
    thing(id) { return this.things.find(t => t.id === id); },
    has(id) { return !!this.thing(id); },
    nameOf({ type, id }) {
      const m = this.game.mod[type];
      return m.label?.(id) ?? (m.hud().slots.find(s => s.hold?.id === id)?.name) ?? id;
    },
    claims(part) { return this.things.some(t => t.parts.some(p => key(p) === key(part))); },

    // Two held things become one: returns what is now held, or null if these two cannot merge.
    join(a, b) {
      const gadget = [a, b].find(p => p.type === 'combine'), part = gadget === a ? b : a;
      if (gadget && casters.has(part.type)) return this.upgrade(gadget.id, part);
      const can = p => p.type !== 'combine' && (!joinable || joinable.has(key(p))) && this.game.mod[p.type]?.has?.(p.id) && !this.claims(p);
      if (key(a) === key(b) || !can(a) || !can(b)) return null;
      const made = this.game.state.modules.combine.made;
      made.push([{ type: a.type, id: a.id }, { type: b.type, id: b.id }]);
      const thing = this.things.at(-1);
      return { type: 'combine', id: thing.id, line: thing.recipe ? thing.recipe.line : dud };
    },
    // Returns what join does, plus `motion` and `apply`: the change is made by apply(), as the motion lands.
    upgrade(id, part) {
      const thing = this.thing(id), m = this.game.mod[part.type];
      if (!thing || !m.has?.(part.id)) return null;
      const up = better.get(`${id}+${key(part)}`), motion = m.gesture?.(part.id);
      if (!up) return { type: 'combine', id, motion, apply: () => m.miss(part.id, thing.name.toLowerCase()) };
      return { type: 'combine', id: up.makes, motion, apply: () => {
        (this.upgraded[thing.pair] ??= []).push(key(part));
        return up.line && [up.line];
      } };
    },
    split(id) {
      const thing = this.thing(id);
      if (!thing) return;
      const made = this.game.state.modules.combine.made;
      made.splice(made.indexOf(thing.parts), 1);
      delete this.upgraded[thing.pair];
      if (this.game.held?.type === 'combine' && this.game.held.id === id) this.game.held = null;
    },
    // Use a merged thing up: carried items are gone for good, anything learned (a power) is kept.
    spend(id) {
      const thing = this.thing(id);
      if (!thing) return;
      this.split(id);
      for (const p of thing.parts) this.game.mod[p.type].remove?.(p.id);
    },

    draw(ctx, thing) {
      if (thing.recipe?.icon) return thing.recipe.icon(ctx);
      thing.parts.forEach((p, i) => {
        ctx.save(); ctx.translate(i ? 8 : -8, i ? 6 : -6); ctx.scale(.7, .7); this.game.mod[p.type].drawHeld(ctx, p.id); ctx.restore();
      });
    },
    drawHeld(ctx, id) { const t = this.thing(id); if (t) this.draw(ctx, t); },
    gesture(id) {
      const r = this.thing(id)?.recipe;
      return r?.gesture && { name: r.gesture, show: r.show ? r.icon : undefined };
    },
    miss(id, target) { return ['combine.miss', { name: this.thing(id)?.name, target }]; },
    hud() {
      const things = this.things;
      return { gap: things.length ? 24 : 0, slots: things.map(t => ({
        filled: true, name: t.name, lift: true, icon: ctx => this.draw(ctx, t),
        hold: { type: 'combine', id: t.id },
        action: { label: 'Split', run: () => this.split(t.id) },        // shown above the slot while it is held
      })) };
    },
  };
}
