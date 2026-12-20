// Who sounds like what in Moonstone 2. The people from the first story keep their voices (copied from games/moonstone/text/cast.js,
// not imported: games never import each other; the Qwen3-TTS voices are asked for again from their description, with no sample kept yet).
// Every voice marked "placeholder" is a stand-in until it is chosen on the audition page (README: "Choosing voices"). After a change, record again.
export default {
  narrator: { voice: 'af_bella', speed: 0.9 },
  button: { sound: 'a single deep bullfrog croak, close up, clean recording, no background', seed: 2 },       // the frog: a bullfrog croak
  willow: { voice: 'bf_isabella', speed: 0.85 },
  cook: { voice: 'bf_emma:0.6+af_heart:0.4', speed: 0.9 },                                                   // Cook Marigold
  librarian: { voice: 'af_nova', speed: 0.95 },                                                              // clipped, exact
  tobin: { design: 'A very old British stonemason: deep, gravelly, rough voice, slow and grumpy, proud of his work, with warmth underneath.', seed: 2 },
  // new in this game
  clover: { voice: 'af_sarah', speed: 0.95 },        // placeholder: voice to come. Clover Dibble: homely, a little fussy
  barley: { voice: 'bm_fable', speed: 0.9 },           // placeholder: voice to come. Barley Quince, a man: knows everyone's business
  keel: { voice: 'bm_george', speed: 0.85 },          // placeholder: voice to come. Mr. Keel: a quiet sea mason
  // --- wired from the docs, 2026-12-18. Every voice below is a Kokoro PLACEHOLDER until the Qwen3-TTS voices are designed (docs/build/voices.md). ---
  juniper: { voice: 'bf_lily', speed: 1 },                      // the player: a young, bright, earnest British girl
  vesper: { voice: 'bf_alice', speed: 0.9 },                    // very old, warm, chatty
  whelk: { voice: 'bf_alice:0.6+bf_emma:0.4', speed: 0.8 },     // slow, dry, old
  capstan: { voice: 'bm_lewis', speed: 0.95 },                  // jolly, forgetful
  jory: { voice: 'bf_lily:0.5+af_nicole:0.5', speed: 1.05 },    // brisk boatwright, a woman
  dulcie: { voice: 'af_nicole', speed: 1.05 },                  // quick, warm, always cooking
  ned: { voice: 'bm_daniel', speed: 0.85 },                     // dry and tired rope-maker
  marta: { voice: 'af_jessica', speed: 1.05 },                  // sawyer: loud
  tuck: { voice: 'am_liam', speed: 1 },                         // lanky apprentice
  ambrose: { voice: 'bm_lewis:0.5+bm_fable:0.5', speed: 0.9 },  // old, lazy, cheerful carpenter
  maud: { voice: 'bf_emma', speed: 1 },                         // floury baker, "my love"
  posy: { voice: 'af_sky', speed: 1.05 },                       // bright market seller
  boy: { voice: 'am_puck', speed: 1.1 },                        // a small serious child
  child: { voice: 'af_sky', speed: 1.15 },
  littlegirl: { voice: 'af_sky', speed: 1.15 },
  tam: { voice: 'am_puck', speed: 1.15 },                       // squeaky boy
  cinder: { voice: 'bf_alice:0.5+bf_emma:0.5', speed: 0.8 },    // Mother Cinder: dry, "child"
  shale: { voice: 'bm_lewis', speed: 0.8 },                     // rambles
  mica: { voice: 'af_nicole', speed: 0.9 },
  nib: { voice: 'am_puck', speed: 1.1 },
  pennycress: { voice: 'am_onyx', speed: 0.8 },                 // short, flat
  hesta: { voice: 'af_jessica', speed: 1.1 },                   // hysterical, high energy
  bryony: { voice: 'am_fenrir', speed: 0.85 },                  // gruff beekeeper, a man
  pinkta: { voice: 'af_kore', speed: 1 },                       // Popoko: short, odd, doubled words
  bikbu: { voice: 'bm_george:0.5+am_onyx:0.5', speed: 0.75 },   // Popoko elder
  limbot: { voice: 'bm_daniel', speed: 0.7 },                   // the oldest
  glim: { voice: 'bm_lewis', speed: 0.8 },                      // kind, tired
  parrot: { voice: 'af_sky', speed: 1.2 },                      // Second Thoughts (a bird that speaks)
  brindle: { voice: 'bf_emma', speed: 1 },                      // quarry foreman
  rudd: { voice: 'am_liam', speed: 0.95 }, pike: { voice: 'am_michael', speed: 0.95 }, wedge: { voice: 'bm_daniel', speed: 1 },
  wren: { voice: 'bf_alice', speed: 1 }, bram: { voice: 'bm_daniel', speed: 0.95 },
  corvin: { voice: 'bm_lewis', speed: 0.9 },
  pane: { voice: 'bm_fable', speed: 0.9 },                      // glassmaker, fussy and gentle
  dunstan: { voice: 'bm_george', speed: 0.85 },                 // the miller
  garth: { voice: 'am_michael', speed: 0.85 },                  // the farmer
  fenn: { voice: 'am_puck', speed: 1 },                         // gate apprentice
  ilse: { voice: 'bf_isabella', speed: 0.95 },                  // dry and exact reader
  marl: { voice: 'bm_george', speed: 0.85 },                    // ropewalk master
  tilda: { voice: 'af_sky', speed: 1.2 },                       // kite child
  odo: { voice: 'am_michael', speed: 0.9 },                     // rope-car keeper
  hollis: { voice: 'bm_daniel', speed: 0.85 },                  // warden
  dace: { voice: 'bm_lewis', speed: 0.95 },
  umber: { voice: 'am_echo', speed: 0.95 },                     // the artist (his real voice is another session's)
  teal: { voice: 'bf_alice', speed: 0.8 },                      // Grannie Teal
  tree: { voice: 'bm_george', speed: 0.7 },                     // the inner tree
  mender: { voice: 'bf_emma', speed: 0.95 }, host: { voice: 'bm_fable', speed: 0.9 },
  townsman: { voice: 'bm_daniel', speed: 1 }, townswoman: { voice: 'bf_emma', speed: 1 }, townsfolk: { voice: 'af_nicole', speed: 1 },
  door: { voice: 'bm_george', speed: 0.75 },     // placeholder: voice to come. The Root Hall's speaking doors: slow and strange
};
