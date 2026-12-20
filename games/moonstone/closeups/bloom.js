// Close-up: the jade sprite's lesson. The leaves round a shut flower sing a tune; sing it back by tapping them.
// Three rounds, each one leaf longer, and the flower opens a little after each. The puzzle is engine/puzzles/tune.js.
import { TuneScene } from '../../../engine/puzzles/tune.js';

export const TUNES = [[0, 2, 4], [1, 3, 0, 2], [4, 2, 0, 3, 1]];

export class BloomScene extends TuneScene {
  constructor({ leaf, buds }) {
    super({
      tunes: TUNES, leaf, buds,
      lines: { lesson: 'greenhouse.lesson', watch: 'ui.bloom.watch', turn: 'ui.bloom.turn', more: 'ui.bloom.more', wrong: 'ui.bloom.wrong', hint: 'ui.bloom.hint', done: 'ui.bloom.done' },
      sounds: { note: 'leaf-note' },
      onSolve: game => game.mod.powers.learn('bloom'),
      result: { bloom: true },
    });
  }
}
