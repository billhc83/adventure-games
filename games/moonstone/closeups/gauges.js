// Close-ups in the Boiler Room: the brass plate that says where the needles should stand, and the gauge board.
// Both are engine/puzzles/wheels.js.
import { WheelsScene, PlateScene as Plate, wheelSpots } from '../../../engine/puzzles/wheels.js';

export const MARKS = [2, 4, 4];
export const WHEELS = [[0, 1], [1, 2], [2, 0]];
export const WHEEL_AT = wheelSpots(WHEELS.length);

export class PlateScene extends Plate {
  constructor() { super({ marks: MARKS, title: 'ui.gauge.plate', voice: 'boiler.plate' }); }
}

export class GaugeScene extends WheelsScene {
  constructor(values) {                                 // kept by the room, so the needles stay where they were left
    super({ values, marks: MARKS, wheels: WHEELS, lines: { hint: 'ui.gauge.hint', done: 'ui.gauge.right' }, result: { gauges: true } });
  }
}
