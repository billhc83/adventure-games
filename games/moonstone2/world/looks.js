// The ground of each region type (docs/build/region-looks.md): a `tiledGround` for a cell, or for the sampler room (rooms/looks.js).
// Every tile is the same turf pattern in other colours, so two types meeting fade by colour. A type with no look of its own
// stands on the plains ground; sand and shore (`sand`, `beac`) have no tile in the world yet, and lake and sea water is `makePond`.
import { tiledGround } from '../../../engine/rooms/openground.js';

export const LOOKS = {
  plai: sprites => tiledGround(sprites.turf, [], { wrap: true }),
  tree: sprites => tiledGround(sprites.turf, [], { wrap: true, seed: 33, mottle: .26, tint: '2,26,18,.6' }),      // light forest: turf, darker and leafier
  moss: sprites => tiledGround(sprites.moss, [], { wrap: true, seed: 41 }),                                       // heavy forest, deep wood
  stony: sprites => tiledGround(sprites.stony, [], { wrap: true, seed: 47 }),                                     // mountain slope
  bare: sprites => tiledGround(sprites.bare, [], { wrap: true, seed: 53 }),                                       // high mountain
};

// which look a region type stands on
export const LOOK_OF = { tree: 'tree', heav: 'moss', HEAV: 'moss', deep: 'moss',     // the layout writes heavy forest as HEAV, the landmarks as heav
   mnt: 'stony', MNT: 'bare' };
export const lookOf = type => LOOK_OF[type] || 'plai';
