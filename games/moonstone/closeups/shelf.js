// Close-up: the sealed shelf. Six moon books; push them in the order of the moon's month, starting at the full moon.
// The order is only learned from the note and the three chart scraps about the library.
// The puzzle is engine/puzzles/shelf.js.
import { ShelfScene as Shelf } from '../../../engine/puzzles/shelf.js';
import { drawMoon } from './moons.js';

const BOOKS = [.125, .5, 0, .25, .875, .75];          // the moons on the books as they stand, left to right
export const ORDER = [.5, .75, .875, 0, .125, .25];   // the order they must be pushed

export class ShelfScene extends Shelf {
  constructor() {
    super({
      books: BOOKS, answer: ORDER,
      spine: (ctx, phase, { x, y, w, h }) => drawMoon(ctx, x + w / 2, y + h * .42, w * .32, phase),
      lines: { hint: 'ui.shelf.hint', wrong: 'ui.shelf.wrong', done: 'ui.shelf.right' },
      sounds: { push: 'book-push', solved: 'shelf-open' },
      onSolve: game => { game.flags.shelfOpen = true; },
      result: { shelf: true },
    });
  }
}
