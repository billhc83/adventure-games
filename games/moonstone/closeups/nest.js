// Close-up: building the little bird's nest. Lay the four soft things in, bottom first. The bird tries it: if
// it is wrong it says how it feels, and the things come out again. The puzzle is engine/puzzles/stack.js.
import { StackScene } from '../../../engine/puzzles/stack.js';
import { LININGS } from '../rooms/pickup.js';

const ART = { straw: 'strawBundle', moss: 'mossTuft', wool: 'woolTuft', feather: 'owlFeather' };
const SPOT = { wool: { x: 220, y: 230 }, straw: { x: 1060, y: 230 }, feather: { x: 220, y: 470 }, moss: { x: 1060, y: 470 } };
const COLOUR = { straw: '#c89a3c', moss: '#4f9a3e', wool: '#e8e0d4', feather: '#9a6a3c' };
export const liningPoint = which => ({ ...SPOT[which] });

export class NestScene extends StackScene {
  constructor(sprites) {
    super({
      items: LININGS.map(id => ({ id, color: COLOUR[id], spot: SPOT[id], sprite: sprites[ART[id]], scale: id === 'straw' ? 3 : 3.4, label: `ui.nest.${id}` })),
      answer: LININGS, tester: sprites.littleBird,
      lines: { lesson: 'court.nest.lesson', title: 'ui.nest.title', hint: 'ui.nest.hint', done: 'court.nest.right', wrong: top => `court.nest.${top}` },
      sounds: { lay: 'rustle', judge: 'chirp' },
      result: { nest: true },
    });
  }
}
