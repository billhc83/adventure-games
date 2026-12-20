// What the Larkhollow trail says about itself, worked out from the flags alone (nothing here is saved): Button's one nudge
// (The journal is written with Willow: rooms/folk.js.)
// for each step (docs/larkhollow-cards.md has the flags; docs/build/larkhollow-trail.md the build).

// Button's nudge for the step the player is on. A look or a hop toward something, never the answer.
export const nudgeOf = f =>
  !f.fading_known ? 'frog.n.fading'
  : !f.clover_wants_hushbell ? 'frog.n.shop'
  : !f.hushbell_found ? 'frog.n.plains'
  : !f.stick_held ? 'frog.n.clover'
  : !f.scrap_held ? 'frog.n.archive'
  : !f.mark_known ? 'frog.n.mark'
  : !f.spell_known ? 'frog.n.willow'
  : !f.seeking ? 'frog.n.cast'
  : !f.arch_seen ? 'frog.n.glow'
  : !f.keel_met ? 'frog.n.mason'
  : !f.owl_done ? 'frog.n.scaffold'
  : !f.arch_open ? 'frog.n.keel'
  : !f.scroll_found ? 'frog.n.scroll'
  : 'frog.n.done';
