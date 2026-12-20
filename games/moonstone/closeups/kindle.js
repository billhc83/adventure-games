// Close-up: Cook Marigold's lesson. A ring of candles that Juniper breathes on: the engine's lights puzzle, with
// two rings, the second with two more candles.
import { LightsScene, lightSpot } from '../../../engine/puzzles/lights.js';

// The candles to touch, on each ring, to have them all alight.
export const SOLUTIONS = [[0, 2], [0, 1, 4]];
export const SIZES = [5, 7];
export const candle = lightSpot;

export class KindleScene extends LightsScene {
  constructor(cook) {
    super({
      rings: SOLUTIONS.map((touch, i) => ({ count: SIZES[i], touch })),
      lines: { lesson: 'kitchen.lesson', hint: 'ui.kindle.hint', more: 'ui.kindle.more', done: 'ui.kindle.done' },
      centre: cook,
      sounds: { touch: 'candle' },
      onSolve: game => game.mod.powers.learn('kindle'),
      result: { kindle: true },
    });
  }
}
