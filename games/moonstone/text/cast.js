// Who sounds like what (Kokoro voices, the same choices as The Missing Moonstone). After a change, record again.
export default {
  narrator: { voice: 'af_bella', speed: 0.9 },
  button: { voice: 'bm_fable', speed: 0.95, pitch: 0.84 },      // deep and froggy
  ottoline: { voice: 'bf_alice', speed: 0.85 },                 // Lady Ottoline, the portrait in the hallway
  sprite: { voice: 'bf_lily', speed: 0.95, pitch: 1.2 },        // the jade sprite: small and light
  wellsprite: { voice: 'af_sky', speed: 1, pitch: 1.12 },        // the well sprite, down in the cellar
  cook: { voice: 'bf_emma', speed: 0.9 },                      // Cook Marigold, not heard yet
  ember: { voice: 'am_puck', speed: 0.95, pitch: 1.3 },        // the stove spirit, small and crackly, not heard yet
  owl: { voice: 'bm_lewis', speed: 0.85, pitch: 0.92 },        // Pennywhistle, deep, not heard yet
  tobin: { voice: 'bm_george', speed: 0.85, pitch: 0.9 },      // the mason's statue: slow, gruff
  librarian: { voice: 'bm_daniel', speed: 0.95 },             // keeper of the school's papers: clipped, exact
  willow: { voice: 'bf_isabella', speed: 0.85 },                // not heard yet
};

// How to spell words the voice model gets wrong. Only the recorder sees these; the screen shows the line as written.
export const SAY = { Larkhollow: 'Lark hollow' };
