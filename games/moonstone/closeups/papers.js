// Close-ups of the loose papers in the library: the librarian's note, scraps of a torn moon chart, the recipe card.
import { PaperScene as Paper } from '../../../engine/closeups/paper.js';
import { drawMoon } from './moons.js';

// A piece of the chart: moons in turn, with arrows between them.
const chart = moons => ctx => moons.forEach((phase, i) => {
  const x = 160 + i * 220;
  drawMoon(ctx, x, 210, 66, phase, { lit: '#fff6d0', dark: '#4a3320', rim: '#4a3320' });
  if (i) { ctx.font = '48px Georgia, serif'; ctx.fillStyle = '#4a3320'; ctx.fillText('→', x - 110, 226); }
});

export class PaperScene extends Paper {
  // line is read aloud and written on the paper; with `moons` the chart is drawn and the line sits under it.
  constructor({ line, moons = null }) { super({ line, picture: moons && chart(moons), torn: !!moons }); }
}
