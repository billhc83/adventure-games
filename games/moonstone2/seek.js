// The seeking spell on the scrap of the old scroll (docs/build/seek-glow.md). Casting Seek on the scrap sets the flag
// `seeking`; the scrap then glows on the bar by the room she stands in, until `scroll_found`.
// The levels are set by hand along the one route to the tower stair: 1 close, 2 nearer, 3 in the room with the arch.
import { tracePuzzle } from '../../engine/mechanics/trace/index.js';

export const SEEK_LEVELS = { court: 1, hallway: 1, library: 2, towerstairs: 3 };

export const scrapSeek = game => game.flags.seeking && !game.flags.scroll_found ? SEEK_LEVELS[game.stack[0].id] ?? 0 : 0;

// Joins the Seek power and the scrap when one is held and the other clicked: a cast, then the scrap starts to glow.
export default function seeker() {
  return {
    id: 'seeker', version: 1,
    state: () => ({}),
    hud: () => ({ slots: [] }),
    join(a, b) {
      const cast = [a, b].find(p => p.type === 'powers' && p.id === 'seek'), scrap = [a, b].find(p => p.type === 'inventory' && p.id === 'scrap');
      if (!cast || !scrap || !this.game.mod.powers.has('seek')) return null;
      return { type: 'inventory', id: 'scrap', motion: { name: 'cast', color: '#ffffff' }, apply: () => { this.game.flags.seeking = true; } };
    },
  };
}

// The Seek lesson, a page in the book (Willow teaches it: docs/larkhollow-cards.md, card 5). The player joins the dots of
// the Keepers' crescent, the mark on the scrap, drawn faintly behind them. Until Willow has begun the lesson the page is blank.
// `game()` gives the running game, so that solving it can set `spell_known`.
const MOON = [[930, 287], [752, 335], [752, 465], [930, 513], [820, 464], [801, 400], [820, 336]];       // the outer tips and bend, then the inner edge
const MOON_EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]];

export function seekPage(game, lines) {
  const puzzle = tracePuzzle({
    nodes: MOON, target: MOON_EDGES,
    clear: { x: 825, y: 606, w: 120, h: 34 }, noteAt: [865, 582], hint: lines['ui.trace.hint'], wrong: lines['ui.trace.wrong'],
  });
  const draw = puzzle.draw, up = puzzle.pointerUp;
  puzzle.draw = (ctx, mx, my) => {
    ctx.save(); ctx.strokeStyle = 'rgba(120,90,50,.28)'; ctx.lineWidth = 3; ctx.setLineDash([3, 9]); ctx.lineCap = 'round';
    ctx.beginPath(); MOON.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.stroke(); ctx.restore();
    draw.call(puzzle, ctx, mx, my);
  };
  puzzle.pointerUp = (x, y) => { const solved = up.call(puzzle, x, y); if (solved) game().flags.spell_known = true; return solved; };
  return {
    power: 'seek', title: 'The Finding',
    verse: lines['seek.verse'].split('\n'), say: 'seek.verse',
    puzzle,
    after: lines['seek.after'].split('\n'), sayAfter: 'seek.after', footer: lines['ui.page.footer'],
    ready: g => !!g.flags.willow_lesson, waiting: ['ui.book.waiting.1', 'ui.book.waiting.2', 'ui.book.waiting.3'],   // Willow begins it
  };
}
