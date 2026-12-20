// Close-up: the broken nest, seen from above on the desk. Whole again, the Headmistress's page can be read, and it
// teaches Mend. The puzzle is engine/puzzles/fit.js; here are the four pieces and what is painted on them.
import { FitScene, brokenRing, drawRing } from '../../../engine/puzzles/fit.js';
import { taken } from '../rooms/pieces.js';

const leaf = c => { c.beginPath(); c.ellipse(-5, -3, 13, 7, .7, 0, 7); c.ellipse(9, 6, 11, 6, -.6, 0, 7); c.fill(); };
const drop = c => { c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(13, 8, 0, 11); c.quadraticCurveTo(-13, 8, 0, -16); c.fill(); };
const flame = c => { c.beginPath(); c.moveTo(1, -17); c.quadraticCurveTo(17, 4, 0, 13); c.quadraticCurveTo(-15, 6, -5, -5); c.quadraticCurveTo(0, 0, 1, -17); c.fill(); };
const spark = c => { for (let a = 0; a < 4; a++) { const s = a % 2 ? 9 : 15; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a * Math.PI / 2) * s, Math.sin(a * Math.PI / 2) * s); c.stroke(); } };

const NEST = brokenRing({
  edges: [-90, 10, 80, 190, 270],
  pieces: [
    { id: 'greenhouse', color: '#3fbf7f', motif: leaf, loose: { x: 1070, y: 250, turn: 2.4 } },
    { id: 'well', color: '#3f7fd6', motif: drop, loose: { x: 210, y: 500, turn: -1.9 } },
    { id: 'kitchen', color: '#e0405a', motif: flame, loose: { x: 230, y: 250, turn: 1.3 } },
    { id: 'archive', color: '#a566e0', motif: spark, loose: { x: 1060, y: 520, turn: -2.8 } },
  ],
});
export const gapPoint = NEST.gapPoint, loosePoint = NEST.loosePoint;

// The nest as it stands, also drawn, small, on the desk in the room.
export const drawNest = (c, flags) => drawRing(c, NEST, id => flags[`fitted-${id}`]);

export class MendScene extends FitScene {
  constructor() {
    super({
      ring: NEST, have: taken,
      lines: { lesson: 'study.mend.lesson', title: 'ui.mend.title', hint: 'ui.mend.hint', wrong: 'ui.mend.wrong', none: 'ui.mend.none', done: 'ui.mend.done' },
      sounds: { wrong: 'powers-miss', fit: 'shard', solved: 'mend' },
      onSolve: game => { game.mod.powers.learn('mend'); game.mod.inventory.remove('porcelain'); },
      result: { mend: true },
    });
  }
}
