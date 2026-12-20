// Close-up: the register of Keepers. Recall brings the ink back for a moment, a name at a time, and then it sinks.
// The book is engine/closeups/record.js.
import { RecordScene } from '../../../engine/closeups/record.js';

// name, what they are remembered for (docs/keepers.md)
export const KEEPERS = [
  ['Ottoline, the first', 'built the tower and the cradle'],
  ['Agnes Fell', 'sank the well'],
  ['Bram Hollis', 'laid the fire beneath'],
  ['Iris Penny', 'set the great clock'],
  ['Willow', ''],
];

// a disc with a second disc bitten out of it
function crescent(ctx, x, y) {
  const r = 52;
  ctx.save();
  ctx.beginPath(); ctx.rect(x - r * 2, y - r * 2, r * 4, r * 4); ctx.arc(x + r * .45, y - r * .25, r * .88, 0, 7); ctx.clip('evenodd');
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.restore();
}

export class RegisterScene extends RecordScene {
  constructor() {
    super({ entries: KEEPERS, title: ['The Keepers', 'of the Heartstone', 'one at a time'], emblem: crescent, voice: 'register.read' });
  }
  close() { this.game.voice.stop(); this.game.pop({}); }
}
