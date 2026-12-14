// Who sounds like what, chosen on the audition page: Kokoro voices, and for some a Qwen3-TTS voice or a sound
// (tools/voices/record.mjs says which is which). After a change, record again.
export default {
  narrator: { voice: 'af_bella', speed: 0.9 },
  button: { sound: 'a single deep bullfrog croak, close up, clean recording, no background', seed: 2, ref: 'button-3f62b7038254.mp3' },   // the frog: a bullfrog croak
  ottoline: { voice: 'bf_alice', speed: 0.85 },                 // Lady Ottoline, the portrait in the hallway
  sprite: { voice: 'bf_lily', speed: 0.95, pitch: 1.2 },        // the jade sprite: small and light
  wellsprite: { voice: 'af_kore', speed: 1, pitch: 1.12 },        // the well sprite, down in the cellar
  cook: { voice: 'bf_emma:0.6+af_heart:0.4', speed: 0.9 },                      // Cook Marigold
  ember: { voice: 'am_puck', speed: 0.95, pitch: 1.3 },        // the stove spirit, small and crackly
  owl: { design: 'An older man with a soft, hooting, mellow baritone, British accent, gentle and a little absent-minded, very pleased with himself.',
    seed: 1, ref: 'owl-0f34821b0913.mp3',
    says: 'Someone sat up with me once, you know, before I had any feathers. A small someone, with a little white nest. I thought it was my turn.' },   // Pennywhistle
  tobin: { design: 'A very old British stonemason: deep, gravelly, rough voice, slow and grumpy, proud of his work, with warmth underneath.',
    seed: 2, ref: 'tobin-b3437803fd92.mp3',
    says: 'Ottoline asked for an owl on an egg. To remind whoever came after. I did the feathers myself.' },   // the mason's statue: slow, gruff
  librarian: { voice: 'af_nova', speed: 0.95 },             // keeper of the school's papers: clipped, exact
  willow: { voice: 'bf_isabella', speed: 0.85 },
};

// How to spell words the voice model gets wrong. Only the recorder sees these; the screen shows the line as written.
export const SAY = { Larkhollow: 'Lark hollow', 'nobody lives': 'nobody livs' };
