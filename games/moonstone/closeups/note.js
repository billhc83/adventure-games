// Close-up: a note, read aloud. The one on the desk names what to count; the one in the kitchen was written asleep.
import { NoteScene as Note } from '../../../engine/closeups/note.js';

export class NoteScene extends Note {
  constructor(line = 'note.riddle') { super(line); }
}
