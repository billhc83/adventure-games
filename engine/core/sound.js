// Sound effects and looping backgrounds, looked up by name. A game without a sound of that name is simply quiet.
// <folder>/manifest.json lists what there is (written by tools/sounds/make.mjs).
const FADE = 0.8, EASE = .06;                 // seconds: a loop's fade-out, and the time constant of a change of level

export class Sound {
  constructor() {
    this.base = ''; this.list = {};
    this.heard = new Set();                   // every name asked for, for the playthroughs
    this.buffers = new Map(); this.loops = {};
    this.ctx = null; this.out = null; this.muted = false;
    const wake = () => this.ctx?.resume();    // a browser holds sound back until a click or key
    for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake);   // a finger counts when it lifts
  }
  async load(folder) {
    if (!folder) return;
    const res = await fetch(folder + 'manifest.json');
    if (!res.ok) return;
    this.base = folder; this.list = await res.json();
    this.ctx = new AudioContext();
    this.out = this.ctx.createGain(); this.out.connect(this.ctx.destination);
    this.mute(this.muted);
    await Promise.all(Object.entries(this.list).map(async ([name, s]) => {
      const data = await (await fetch(`${folder}${name}.mp3?take=${s.take}`)).arrayBuffer();
      this.buffers.set(name, await this.ctx.decodeAudioData(data));
    }));
  }
  mute(on) { this.muted = on; if (this.out) this.out.gain.value = on ? 0 : 1; }
  _start(name, loop, volume, rate = 1) {
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    source.buffer = this.buffers.get(name); source.loop = loop; source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain).connect(this.out);
    source.start();
    return { source, gain };
  }
  // rate shifts the pitch: one recorded note can stand for a whole scale
  play(name, { rate = 1 } = {}) {
    this.heard.add(name);
    if (this.buffers.has(name) && this.ctx.state === 'running') this._start(name, false, this.list[name].volume, rate);
  }
  // One looping sound per channel. Asking for the one already playing leaves it be; null fades it out.
  // `level` (0-1) is the share of its listed volume a loop starts at; see `level()` below.
  loop(channel, name = null, { level = 1 } = {}) {
    if (name) this.heard.add(name);
    const now = this.loops[channel];
    if ((now?.name ?? null) === (name && this.buffers.has(name) ? name : null)) return;
    if (now) {
      const t = this.ctx.currentTime, g = now.gain.gain, fade = channel === 'ambient' ? FADE : .08;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
      now.source.stop(t + fade);
      delete this.loops[channel];
    }
    if (name && this.buffers.has(name)) this.loops[channel] = { name, volume: this.list[name].volume, ...this._start(name, true, this.list[name].volume * level) };
  }
  // Sets how loud the loop on a channel plays, 0-1 of its listed volume, eased so it never clicks. Nothing playing: nothing happens.
  // With `hold` (seconds) the loop falls quiet again unless the level is set again within that time, so a caller that
  // sets it every frame goes silent by itself when its frames stop (the room it is in is left or covered).
  level(channel, v, { hold = null } = {}) {
    const l = this.loops[channel];
    if (!l) return;
    const t = this.ctx.currentTime, g = l.gain.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(Math.max(0, Math.min(1, v)) * l.volume, t, EASE);
    if (hold != null) g.setTargetAtTime(0, t + hold, EASE);
  }
}
