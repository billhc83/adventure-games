// Every sound this game makes of its own, as a request to the sound model. Run `node tools/sounds/make.mjs moonstone2` after a change.
// Listen on tools/sounds/samples/moonstone2/index.html and set PICKS for any sound where the first take is not the one wanted.
const loop = (prompt, volume, seconds = 24) => ({ prompt, seconds, loop: true, volume });

export default {
  // The hushbell, found by ear: kept quiet by itself, since how near she is sets how loud it plays (docs/build/near-sound.md).
  'hushbell': loop('a few tiny soft glass bell chimes, very quiet and delicate, with long irregular gaps of silence between them, faint magical shimmer, no melody, no voices, no music', .6, 12),
  // A fish bites: the float pulled under. Not made yet (run make.mjs); until it is, the bite is quiet.
  'bite': { prompt: 'a small wet plop of a float pulled under water, soft, one short sound, no voices, no music', seconds: 1.5, volume: .6 },
};

export const PICKS = {};
