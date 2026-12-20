// Close-up: the great clock from behind. It only goes when the hands show the minute the Heartstone left its
// cradle: twenty past two. The puzzle is engine/puzzles/dials.js.
import { DialsScene, drawDial, HOUR_KNOB, MINUTE_KNOB, LEVER } from '../../../engine/puzzles/dials.js';

export { drawDial, HOUR_KNOB, MINUTE_KNOB, LEVER };
export const RIGHT = { hour: 2, minute: 4 };            // the numbers the short and long hands point to

export class ClockScene extends DialsScene {
  constructor() {
    super({
      right: RIGHT,
      lines: { lesson: 'tower.clock.lesson', hint: 'ui.clock.hint', wrong: 'ui.clock.wrong', done: 'ui.clock.right', hour: 'ui.clock.hour', minute: 'ui.clock.minute', lever: 'ui.clock.lever' },
      result: { clock: true },
    });
  }
}
