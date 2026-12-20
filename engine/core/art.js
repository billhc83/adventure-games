// Pictures on demand, for a manifest with `onDemand: true`. Downloading and unpacking are separate: every compressed file is
// fetched quietly in the background and kept, but only the pictures of the room the player is in, and of the rooms next to
// it, are unpacked. A room's needs are found by building it once on a stand-in that writes down every picture asked for,
// so rooms keep no lists. A picture first asked for later (in a draw or a click) is unpacked then, a moment late: name
// those in the room's `art: [...]`, and see `late` for any that were missed.
// The sheets of a room's `actions` are not part of its needs: each is unpacked when the thing that plays it is taken up
// (see need()), and the player waits a moment if it is not there yet.
import { ORIGIN } from './proj.js';
import { makeCanvas } from './util.js';

const AT_ONCE = 4;                            // downloads running in the background

export class Art {
  constructor(assets, keep = []) {
    this.assets = assets;                     // name -> what describe() in assets.js gives: meta and blank pictures
    this.keep = keep;                         // never released (ground tiles, say)
    this.blobs = new Map(); this.work = new Map(); this.open = new Set(); this.needs = new Map();
    this.wanted = new Set();                  // what the latest trim() left unpacked or unpacking
    this.late = new Set();                    // names asked for before they were unpacked
    this.actions = new Set();                 // names that are some room's action sheets: left until needed
    this.held = null;                         // the action sheet asked for last, not released while moving about
    this.names = new Map(Object.entries(assets).flatMap(([n, a]) => [[a, n], [a.blank, n]]));
    this.seen = null;                         // while finding a room's needs: the names it asks for
    this.sprites = new Proxy(assets, { get: (all, name) => {
      if (name in all && !this.open.has(name) && !this.actions.has(name)) { this.late.add(name); this.want(name); }
      return all[name];
    } });
    this.standIn = new Proxy(assets, { get: (all, name) => { if (name in all) this.seen?.add(name); return all[name]?.blank; } });
    // A split sheet (a file per direction): row(clip, d) gives that picture, or null and unpacks it. Asked while a room is
    // being looked at, it is one of the room's needs, so the way someone first faces is there when the room opens.
    for (const asset of Object.values(assets)) {
      if (!asset.parts) continue;
      Object.assign(assets, asset.parts);
      const key = (clip, d) => `${asset.name}:${clip}:${d}`;
      asset.row = (clip, d) => { const k = key(clip, d); if (this.open.has(k)) return assets[k].img; this.want(k); return null; };
      asset.blank.row = (clip, d) => { this.seen?.add(key(clip, d)); return null; };
    }
  }

  // The pictures room `id` uses, and the rooms next to it. Building a room moves the screen origin, so that is put back.
  look(id, factory) {
    let found = this.needs.get(id);
    if (found) return found;
    const origin = { ...ORIGIN };
    this.seen = new Set();
    try {
      const def = factory(this.standIn).def;
      for (const n of def.art || []) this.seen.add(n);
      for (const sheet of Object.values(def.actions || {})) {
        const n = this.names.get(sheet);
        if (n && sheet !== def.player) { this.actions.add(n); this.seen.delete(n); }
      }
      const next = [...(def.exits || []).map(e => e.to), ...Object.keys(def.entries || {})];
      this.needs.set(id, found = { names: [...this.seen], next: [...new Set(next)].filter(n => n !== id) });
    } finally { this.seen = null; Object.assign(ORIGIN, origin); }
    return found;
  }

  _download(url) {
    let b = this.blobs.get(url);
    if (!b) {
      b = fetch(url).then(r => { if (!r.ok) throw new Error('failed to load ' + url); return r.blob(); });
      b.catch(() => this.blobs.delete(url));   // try again next time
      this.blobs.set(url, b);
    }
    return b;
  }

  // Fetch every picture file in the background, without unpacking any.
  async fetchAll() {
    const urls = Object.values(this.assets).flatMap(a => a.files.map(f => f.url));
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      while (urls.length) await this._download(urls.shift()).catch(() => {});
    }));
  }

  want(name) {
    let w = this.work.get(name);
    if (w) return w;
    const asset = this.assets[name];
    w = Promise.all(asset.files.map(async f => {
      const src = URL.createObjectURL(await this._download(f.url)), img = new Image();
      try { img.src = src; await img.decode(); } finally { URL.revokeObjectURL(src); }
      return [f, img];
    })).then(done => {
      if (this.work.get(name) !== w) return;  // released while it was unpacking
      for (const [f, img] of done) f.put(img);
      this.open.add(name);
    });
    w.catch(err => { this.work.delete(name); console.error(err); });
    this.work.set(name, w);
    return w;
  }

  // null when everything named is unpacked already, so the caller can carry straight on; otherwise a promise.
  ready(names) {
    const missing = names.filter(n => !this.open.has(n));
    return missing.length ? Promise.all(missing.map(n => this.want(n))) : null;
  }

  // An action sheet is about to be played: true once it is unpacked, and asked for if it is not.
  need(sheet) {
    const name = this.names.get(sheet);
    if (!name) return true;
    this.held = name;
    if (this.open.has(name)) return true;
    this.want(name);
    return false;
  }

  // Resolves when nothing is left unpacking: the tests' clock runs faster than pictures can be unpacked.
  settle() { return Promise.allSettled([...this.work.values()]).then(() => {}); }

  // Release every picture not named (or kept).
  trim(names) {
    this.wanted = new Set([...names, ...this.keep, ...(this.held ? [this.held] : [])]);
    for (const name of [...this.work.keys()]) {
      if (this.wanted.has(name)) continue;
      for (const f of this.assets[name].files) f.drop();
      this.work.delete(name); this.open.delete(name);
    }
  }
}

export const blankPicture = () => makeCanvas(1, 1);
