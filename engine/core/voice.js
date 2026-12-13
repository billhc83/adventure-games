// Plays the recording of a spoken line. A recording is named after its line id; a line with none is just text.
// <folder>/manifest.json lists what has been recorded (written by tools/voices/record.mjs).
export class Voice {
  constructor() {
    this.base = ''; this.takes = {};
    this.current = null;                      // id of the line being said, recorded or not
    this.audio = null;
    this.muted = false;
  }
  async load(folder) {
    if (!folder) return;
    const res = await fetch(folder + 'manifest.json');
    if (!res.ok) return;
    this.base = folder; this.takes = await res.json();
  }
  // Length of a recording in seconds, or null if there is none.
  seconds(id) { return this.takes[id]?.seconds ?? null; }
  play(id) {
    this.stop();
    this.current = id;
    const t = this.takes[id];
    if (!t) return;
    this.audio = new Audio(`${this.base}${id}.mp3?take=${t.take}`);
    this.audio.muted = this.muted;
    this.audio.play().catch(() => {});        // a browser holds sound back until the first click
  }
  // Seconds into the recording being heard, or null when nothing is sounding.
  time() { const a = this.audio; return a && !a.paused && !a.ended ? a.currentTime : null; }
  stop() { this.audio?.pause(); this.audio = null; this.current = null; }
}
