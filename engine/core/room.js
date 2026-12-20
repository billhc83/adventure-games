// A walkable room: Diablo-style click-to-move, walk-up-then-interact.
// An area bigger than the screen sets `scroll: true` in its definition: the camera then follows the player and stops at
// the edges, so nothing past the ground is seen: close them off with scenery (`headroom` lets it look that far above the
// far edge, at the `backdrop`). Nobody can walk into the front strip of the ground (where the item bar would lie):
// put nothing there either. A game with `barStrip: true` gives the bar a black strip of its own and frames the
// world above it; otherwise the ground runs on under the bar. It is open ground, with no walls. Props, effects and toScreen() work in the area's own screen
// coordinates; the camera only shifts and scales what is drawn and where clicks land.
// `zoom` is how far the camera stands back while travelling (.7 shows more). `near: [{ x, y, r, zoom? }]` marks the
// places to do things in, where it comes in (to `zoom` 1, or more to come right in). Walking speeds up by as much as the
// camera stands back, so the pace on screen stays the same; coming in closer than 1 never slows it.
// A near place with `w` and `d` instead of `r` is a still view, a rectangle of ground centred on x, y: walking into it
// fades to a fixed camera that frames it, like a room, and walking out fades back. `zoom` overrides the fitted one.
// An exit given as a rectangle (`{ x, y, w, d, to }`, centred like a still view) is a strip along an edge. With `keep: 'x'` or
// `'y'` the player arrives at the same place along the edge, and `shift: { x, y }` (screen pixels) says how far the next area
// lies from this one, so the camera carries on from where it was. `open: { west, east, north, south }` marks the sides of an
// area that carry on into another (see engine/rooms/worldgrid.js): the camera may look past them, over copies of the floor.
// `floorLook.shared` bakes the floor once for every area that uses that same look. `floorLook.noShade` leaves out the far-edge
// shading. `onKey(room, key)` (true if it took the key) and `overlay(ctx, room)` are hooks for a game's debug readouts.
// `exits: [{ x, y, r, to }]` are patches of ground that lead to room `to` as soon as the player walks into one, with no
// click. That room's `entries` must put the player outside the patch that leads back; `{ x, y, to: { x, y } }` there
// has them carry on walking in.
// `actions: { name: sheet }` are one-off animations (a sheet with a clip of the same name), played by act(name, at): a
// held thing whose module answers action(id) with that name is used by clicking anywhere, from where the player stands.
// The prop clicked on, if it has onStruck(room, name), is told when the swing lands (the clip's `hit` frame). A prop
// with `stays` is never walked to: clicking it does at once what walking up to it would have. A held thing whose module
// answers gesture(id) with { name, color?, show? } is walked up to its target as usual, and takes effect as that action
// lands. `show(ctx)` draws the thing in the hand, if the clip says where the hand is, until it is no longer owned.
// act(name, at, target, { hold: true }) plays the clip once and then stays on its last frame (breathing, as idle does)
// until release(); any click that is not taken by a prop's grab(room, x, y), or a bar click, releases it first. A prop
// with grab(room, x, y) (a click in screen coordinates) is asked first about every click on the room, and a true answer
// ends it there. tipPoint() is the screen spot of the clip's `tip` (else `hand`, else above the head) now.
import { makeSky } from './sky.js';
import { W, H, PPU, SIN, COS, ORIGIN, toScreen, toGround, frameRoom } from './proj.js';
import { Grid } from './path.js';
import { makeCanvas, roundRect, wrapText, rng, inBox, clamp } from './util.js';
import { drawWallDecor } from './walldecor.js';
import { drawHud, hudAction, hudPick } from './hud.js';
import { bakeFloor, bakeBackWall, bakeFlaredBackWall, bakeSideWalls, meetCorners } from './textures.js';

const PLAYER_R = 0.25;
export const SPEED = 3.2;                  // the player's walking pace, in ground units a second (a follower walks a share of it)
export const HELD = .7;                    // how big a thing in the hand is, against its picture on the bar
const FOLLOW = 4.5, ZOOMING = 2.3, MARGIN = 1;          // how briskly the camera catches up and zooms; how far past a near place's edge before it pulls back
const STILL_MARGIN = .4, HEADS = 130, BAR = H - ORIGIN.y;  // the same for a still view; room over it for tall things; the item bar
// One step of a critically damped spring: it gets under way gently and settles without overshooting.
const spring = (at, speed, want, rate, dt) => { speed += (rate * rate * (want - at) - 2 * rate * speed) * dt; return [at + speed * dt, speed]; };
const MENU = { x: W - 130, y: 20, w: 108, h: 42 };

// Which of the 8 rendered directions (0 = facing the camera, then counter-clockwise on the floor) matches a heading.
const dirOf = (vx, vy) => (((Math.round((Math.atan2(vy, vx) * 180 / Math.PI + 90) / 45)) % 8) + 8) % 8;

// Build a room from its size and a function that places its props.
const FLOORS = new WeakMap();       // a shared look -> its baked floor
export function floorFor(d) {
  const look = d.floorLook;
  if (!look?.shared) return bakeFloor(d.w, d.d, look);
  if (!FLOORS.has(look)) FLOORS.set(look, bakeFloor(d.w, d.d, look));
  return FLOORS.get(look);
}

export function makeRoom(def, build) {
  frameRoom(def.w);                                  // before any prop works out its screen position
  return new RoomScene(def, build(def));
}

export class RoomScene {
  constructor(def, props) {
    this.def = def; this.props = props;
    this.t = 0;
    this.player = { x: def.spawn.x, y: def.spawn.y, path: [], pending: null, face: 1, walk: 0, dir: 0 };
    this.say = null; this.ripple = null; this.fx = [];
    this.resetCamera();
    const motes = def.scroll ? Math.round(26 * Math.max(1, def.w * def.d / 70)) : 26;
    this.motes = Array.from({ length: motes }, (_, i) => { const r = rng(i + 1); return { x: r() * def.w, y: r() * def.d, z: .3 + r() * 1.8, s: .2 + r() * .4, p: r() * 7 }; });
  }

  onEnter() {
    const d = this.def;
    this.backdrop = makeCanvas(W, H);                   // sky and whatever is far off, for a room without a full back wall
    d.backdrop?.(this.backdrop.getContext('2d'));
    this.resetCamera();
    this.floor = floorFor(d);
    this.wall = d.scroll ? null : bakeFlaredBackWall(bakeBackWall(d.w, d.wallH, d.wallLook), d.w, d.d, d.wallH);
    this.sides = d.scroll ? null : bakeSideWalls(d.w, d.d, d.wallH, d.wallLook);
    this.decor = makeCanvas(W, H);                      // door, window and other things hung on the back wall
    for (const w of d.decor || []) drawWallDecor(this.decor.getContext('2d'), w, d.w, d.d, d.wallH);
    if (d.wallLook?.corners && this.sides) meetCorners(this.decor, this.sides, d.w, d.d, d.wallH);
    this.regrid();
    this.light = makeCanvas(W, H);
    this.sky = d.sky && makeSky(d);                     // outdoors: lit by the sky, not by pools
  }

  // Work out again what can be walked on, from every prop's `solid` and `blocks`. A prop that changes what blocks the
  // ground while the room stands (a crate moved out of a gap, rubble cleared) sets itself and calls this; whoever is
  // following the player asks the grid again every half second, so they find the new way by themselves.
  regrid() {
    const d = this.def;
    this.grid = new Grid(d.w, d.d, 0.2);
    this.grid.blockOutside(0.3);
    if (d.scroll) this.grid.blockRect(0, 0, d.w, (H - ORIGIN.y) / (Math.min(1, d.zoom || 1) * PPU * SIN));    // behind the bar, at its deepest
    for (const p of this.props) if (p.solid) this.grid.blockRect(p.x - p.w / 2 - PLAYER_R, p.y - p.d / 2 - PLAYER_R, p.x + p.w / 2 + PLAYER_R, p.y + p.d / 2 + PLAYER_R);
    for (const p of this.props) if (p.blocks) this.grid.blockWhere((x, y) => p.blocks(x, y, PLAYER_R));    // water and the like
  }

  // Coming through a door: stand where `def.entries` says for that room, and bring any pet along.
  // `keep` ({ x? or y?, cam?, z?, shift? }, from an exit with `keep`) keeps the place along the edge and carries the camera over.
  enterFrom(from, keep) {
    let { to, ride, ...at } = this.def.entries?.[from] ?? {};
    for (const k of ['x', 'y']) if (keep?.[k] != null) { at[k] = keep[k]; if (to) to = { ...to, [k]: keep[k] }; }
    Object.assign(this.player, { z: 0, fade: null, scale: null, ride: null }, at);
    if (ride) this.ride(ride);
    this.resetCamera();
    if (keep?.cam && this.def.scroll) {                 // the same view, carried over, so that it is the player that moves and the ground does not
      this.z = keep.z; this.zv = 0;
      this.cam = { x: keep.cam.x + keep.shift.x, y: keep.cam.y + keep.shift.y, vx: keep.cam.vx, vy: keep.cam.vy };
    }
    for (const p of this.props) p.follow?.(this);
    if (to) this.walkTo(to.x, to.y, null);
  }
  // How fast the ground here can be walked, as a share of the usual: a prop with `pace(x, y)` slows it (steps, say).
  going({ x, y }) { return this.props.reduce((k, p) => k * (p.pace?.(x, y) ?? 1), 1); }
  exitAt({ x, y }) { return this.def.exits?.find(e => (!e.when || e.when(this)) && (e.w ? Math.abs(x - e.x) <= e.w / 2 && Math.abs(y - e.y) <= e.d / 2 : Math.hypot(x - e.x, y - e.y) <= e.r)); }
  leave(e) {
    const pl = this.player, keep = e.keep && { [e.keep]: pl[e.keep] };
    if (keep && e.shift && this.cam) Object.assign(keep, { cam: { ...this.cam }, z: this.zoom, shift: e.shift });
    this.game.travel(e.to, keep);
  }

  // Go up or down a flight of stairs, a ladder or a slope: through points { x, y, z, fade? } in turn, at walking pace, with
  // z the height off the floor. `fade: 'out'` on a point has them melt into the doorway they are walking to, 'in' out of
  // one. `scale` on a point is the size they have by then (1 = as usual), eased from the last one: a doorway drawn small
  // up a long stair needs them smaller to fit it. Nothing can be clicked meanwhile; `done(room)` runs at the last point.
  ride(pts, done) {
    const pl = this.player;
    pl.path = []; pl.pending = null;
    pl.ride = { pts: pts.map(p => ({ ...p })), done };
    if (pts[0]?.fade === 'in') pl.fade = 0;
  }

  // ---- camera
  // How much of the foot of the screen is the item bar's own black strip, when the game asks for one (`barStrip`).
  // An indoor room's floor already stops above the bar.
  get strip() { return this.def.scroll && this.game?.barStrip ? BAR : 0; }
  // Both are set on first use, once the player stands where they should.
  resetCamera() { this.cam = this.z = this.spot = null; this.zv = 0; }
  get zoom() { return this.def.scroll ? this.z ??= this.zoomTarget() : 1; }
  // The zoom wanted where the player stands: a near place holds on a little past its edge, so the view doesn't pump.
  zoomTarget() {
    const d = this.def, pl = this.player;
    const inside = (n, grow = 0) => n.w ? Math.abs(pl.x - n.x) <= n.w / 2 + grow && Math.abs(pl.y - n.y) <= n.d / 2 + grow
      : Math.hypot(pl.x - n.x, pl.y - n.y) <= n.r + grow;
    if (!this.spot || !inside(this.spot, this.spot.w ? STILL_MARGIN : MARGIN)) this.spot = d.near?.find(n => inside(n)) ?? null;
    const n = this.spot;
    if (!n) return d.zoom || 1;
    return n.zoom || (n.w ? Math.min(W / ((n.w + 1) * PPU), (H - BAR) / (n.d * PPU * SIN + HEADS)) : 1);
  }
  // How much of the area a scrolling camera may show at zoom z.
  bounds(z) {
    const d = this.def, o = d.open || {}, vw = W / z, vh = (H - this.strip) / z;      // a side that carries on lets the camera look half a screen past it
    return { vw, vh, left: ORIGIN.x - (o.west ? vw / 2 : 0), right: ORIGIN.x + d.w * PPU + (o.east ? vw / 2 : 0),
      top: toScreen(0, d.d).y - (o.north ? vh * .55 : d.headroom || 0), bottom: ORIGIN.y + (o.south ? vh * .45 : 0) };
  }
  // Where the camera would look: at the player, or as near as the edges allow, so it slows into an edge and out of it.
  aim() {
    const b = this.bounds(this.zoom), p = toScreen(this.player.x, this.player.y);
    const within = (v, lo, hi) => hi > lo ? clamp(v, lo, hi) : (lo + hi) / 2;
    return { x: within(p.x, b.left + b.vw / 2, b.right - b.vw / 2), y: within(p.y, b.top + b.vh * .55, b.bottom - b.vh * .45) };
  }
  // The top left of the screen: what the camera looks at kept in view, and the area's edges kept at the screen's.
  view() {
    if (!this.def.scroll) return { x: 0, y: 0, z: 1 };
    const z = this.zoom, p = this.cam ||= { ...this.aim(), vx: 0, vy: 0 };
    const { vw, vh, left, right, top, bottom } = this.bounds(z), whole = v => Math.round(v * z) / z;   // to a screen pixel
    const n = this.spot, at = n?.w ? this.framing(n, z) : { x: p.x - vw / 2, y: p.y - vh * .55 };
    return {
      x: whole(right - left <= vw ? (left + right - vw) / 2 : clamp(at.x, left, right - vw)),
      y: whole(bottom - top <= vh ? bottom - vh : clamp(at.y, top, bottom - vh)),
      z,
    };
  }
  // The top left of a still view: its rectangle in the middle of what the item bar leaves showing.
  framing(n, z) {
    const far = toScreen(n.x, n.y + n.d / 2), near = toScreen(n.x, n.y - n.d / 2);
    return { x: far.x - W / z / 2, y: (far.y - HEADS + near.y) / 2 - (H - BAR) / z / 2 };
  }
  toArea(x, y) { const v = this.view(); return { x: x / v.z + v.x, y: y / v.z + v.y }; }      // screen -> area
  toView(p) { const v = this.view(); return { x: (p.x - v.x) * v.z, y: (p.y - v.y) * v.z }; }  // area -> screen

  onResume(result) { this.pendingResult = result; this.resumed = true; }

  inMenuButton(x, y) { return !!this.openMenu && inBox(MENU, x, y, this.game.slop); }

  speak(id, vars) { this.next = []; this.say = { text: this.game.line(id, vars), who: this.speakerOf(id), shown: 0 }; this.game.voice.play(id); }
  // The name over the box: only for a line in one voice whose speaker the game has named (`speakers` in its manifest).
  speakerOf(id) {
    const parts = this.game.lines[id];
    return Array.isArray(parts) && parts.every(([who]) => who === parts[0][0]) ? this.game.speakers?.[parts[0][0]] : undefined;
  }
  speakAll(id, ...rest) { this.speak(id); this.next = rest; }      // one line after another, a click between each; a function may end the list

  // ---- input
  pick(x, y) {                                    // x, y on the screen
    const a = this.toArea(x, y), hits = this.props.filter(p => p.interactive && p.hit(a.x, a.y));
    hits.sort((a, b) => a.sortY - b.sortY);       // nearest to the camera wins
    return hits[0] || null;
  }
  onPointerMove(x, y) { this.mx = x; this.my = y; }      // only the held thing follows the pointer
  // Take up a thing from the bar, or from something opened off it: with another already in hand the two may merge.
  take(next) {
    const h = this.game.held, same = h && next && h.type === next.type && h.id === next.id;
    let made = null;                                            // holding one thing and clicking another may merge them
    if (h && next && !same) for (const m of Object.values(this.game.mod)) if ((made = m.join?.(h, next))) break;
    if (made?.apply) return this.transform(made);
    this.game.held = made ? { type: made.type, id: made.id } : next && !same ? next : null;     // click again to put it away
    if (this.game.held) this.game.sound.play('select');
    if (made?.line) this.speak(made.line);
  }
  onPointerDown(x, y) {
    if (this.inMenuButton(x, y)) return this.openMenu({ x: MENU.x + MENU.w / 2, y: MENU.y + MENU.h / 2 });
    if (this.say) {
      if (this.say.shown < this.say.text.length) this.say.shown = this.say.text.length;
      else { this.say = null; this.game.voice.stop(); if (typeof this.next[0] === 'function') this.next.shift()(this); else if (this.next.length) this.speakAll(...this.next); }
      return;
    }
    if (this.def.onClick?.(this, x, y)) return;                   // a hook for a room's own screen furniture (a map)
    const holding = this.player.act?.hold;
    if ((this.player.act && !holding) || this.player.ride) return;
    const action = hudAction(this.game, x, y);
    if (action) { action.run(); this.game.held = null; this.game.sound.play('select'); return; }
    const slot = hudPick(this.game, x, y);                        // undefined = not on the bar
    if (slot === undefined && this.strip && y >= H - this.strip) return;     // on the strip between slots: not the ground
    if (slot !== undefined) {
      if (holding) this.release();
      // (what opens is told what was in hand, so that a thing taken from inside it can still be merged with that)
      if (slot?.open) { const h = this.game.held; this.game.held = null; slot.open(slot.center, h); return; }
      return this.take(slot?.hold);
    }
    if (this.props.some(q => q.grab?.(this, x, y))) return;
    if (holding) this.release();
    const p = this.pick(x, y), h = this.game.held, act = h && this.game.mod[h.type].action?.(h.id);
    if (this.def.actions?.[act]) {                                // used from here, toward what was clicked
      this.game.held = null;
      const a = this.toArea(x, y);
      return this.act(act, p ? { x: p.x, y: p.y ?? this.def.d } : toGround(a.x, a.y), p);
    }
    if (p?.stays) { Object.assign(this.player, { path: [], pending: p }); return this.arrive(); }
    if (p) { this.walkTo(p.use.x, p.use.y, p); return; }
    const at = this.toArea(x, y), g = toGround(at.x, at.y);
    if (g.x < 0 || g.x > this.def.w || g.y < 0 || g.y > this.def.d) return;
    this.walkTo(g.x, g.y, null);
    this.ripple = { x: g.x, y: g.y, t: 0 };
  }
  onRightClick() { this.game.held = null; }
  onKey(k) {                                  // Escape puts a held thing away, or else opens the menu
    if (this.def.onKey?.(this, k)) return;
    if (k !== 'Escape') return;
    if (this.game.held) this.game.held = null; else this.openMenu?.();
  }
  // Whether the pictures for an action are in (art.js unpacks them only when wanted).
  ready(name) { const sheet = this.def.actions?.[name]; return !sheet || !this.game.art || this.game.art.need(sheet); }
  // Unpack the motion of whatever is in hand, ahead of its use.
  readyHeld() {
    const h = this.game.held, m = h && this.game.art && this.game.mod[h.type];
    if (m) this.ready(m.action?.(h.id) || m.gesture?.(h.id)?.name);
  }
  // Stop, face `at` (a floor point) and play an action once. Nothing else can be done until it ends.
  act(name, at, target, { hold = false } = {}) {
    const pl = this.player;
    pl.path = []; pl.pending = null;
    pl.dir = dirOf(at.x - pl.x, at.y - pl.y); pl.face = Math.sign(at.x - pl.x) || pl.face;
    pl.act = { name, t: 0, target, hold };
  }
  // Ends a held action (see act).
  release() { if (this.player.act?.hold) this.player.act = null; }
  // Where the held thing's tip is on screen, in area coordinates: the action's `tip` for this direction and frame, else its `hand`,
  // else a point above the head. `held` is the clip's frame count at most: a held pose stays on its last.
  tipPoint() {
    const pl = this.player, s = toScreen(pl.x, pl.y, pl.z ?? 0), above = { x: s.x + pl.face * 14, y: s.y - 96 };
    const sh = pl.act && this.def.actions?.[pl.act.name];
    if (!sh) return above;
    const m = sh.meta, c = m.clips[pl.act.name], k = PPU / m.ppu, f = Math.min(c.frames - 1, Math.floor(pl.act.t * c.fps));
    const at = c.tip?.[pl.dir]?.[f] ?? c.hand?.[pl.dir]?.[f];
    return at ? { x: s.x - m.anchorX * k + at[0] * k, y: s.y - m.anchorY * k + at[1] * k } : above;
  }
  // Something carried is changed where the player stands (a spell cast on a made thing): they turn to the front and play
  // its motion, and the change comes as it lands. `made.apply()` makes it and returns what speak() should say, if anything.
  transform(made) {
    const land = () => {
      const said = made.apply();
      this.game.held = { type: made.type, id: made.id };
      this.game.sound.play('select');
      const p = toScreen(this.player.x, this.player.y, 1);
      if (made.motion?.color) this.burst(p.x, p.y, 24, made.motion.color);
      if (said) this.speak(...said);
    };
    this.game.held = null;
    if (!this.def.actions?.[made.motion?.name]) return land();
    this.act(made.motion.name, { x: this.player.x, y: this.player.y - 1 });
    this.player.act.land = land;
  }
  walkTo(x, y, target) {
    const pl = this.player;
    pl.pending = target;
    pl.path = this.grid.findPath(pl, { x, y });
    if (!pl.path.length && target) this.arrive();
  }

  arrive() {
    const pl = this.player, p = pl.pending;
    pl.pending = null;
    if (!p) return;
    pl.face = Math.sign(p.x - pl.x) || pl.face;
    pl.dir = dirOf(p.x - pl.x, (p.y ?? this.def.d) - pl.y);   // wall spots have no y: face the back wall
    const h = this.game.held;
    if (h) {
      this.game.held = null;
      const g = this.game.mod[h.type].gesture?.(h.id);
      if (!this.def.actions?.[g?.name]) return this.apply(h, p);
      const show = g.show && { draw: g.show, has: () => this.game.mod[h.type].has(h.id) };
      pl.act = { name: g.name, t: 0, show, land: () => {      // already faced; the thing happens as the action lands
        if (g.color && p.center) this.burst(p.center.x, p.center.y, 24, g.color);
        this.apply(h, p);
      } };
      return;
    }
    p.onUse?.(this, p);
  }
  // Use a held thing on a prop, or say that it does nothing.
  apply(h, p) {
    const done = p.onItem?.(this, h, p);
    if (!done) { this.game.sound.play(`${h.type}-miss`); this.speak(...this.game.mod[h.type].miss(h.id, p.name.toLowerCase())); }
  }

  update(dt) {
    this.t += dt;
    if (this.resumed) { this.resumed = false; this.def.onResume?.(this, this.pendingResult); }
    const pl = this.player;
    pl.moving = false;
    this.readyHeld();
    if (pl.act && this.ready(pl.act.name)) {                      // until its pictures are in, the action has not begun
      const c = this.def.actions[pl.act.name].meta.clips[pl.act.name];
      pl.act.t += dt;
      const { target, land } = pl.act;
      if ((target || land) && pl.act.t >= (c.hit ?? c.frames * .6) / c.fps) {
        pl.act.target = pl.act.land = null;
        target?.onStruck?.(this, pl.act.name);
        land?.();
        if (this.game.top !== this) pl.act = null;        // it opened something or led away: do not finish on return
      }
      if (pl.act && pl.act.t >= c.frames / c.fps) { if (pl.act.hold) pl.act.t = c.frames / c.fps; else pl.act = null; }
    }
    if (!this.say && pl.ride) {
      const r = pl.ride, n = r.pts[0], dx = n.x - pl.x, dy = n.y - pl.y, dz = (n.z ?? 0) - (pl.z ?? 0), dist = Math.hypot(dx, dy, dz), step = SPEED * dt;
      if (r.len == null) { r.len = dist; r.from = pl.scale ?? 1; }
      if (n.scale != null) pl.scale = r.from + (n.scale - r.from) * (r.len ? (r.len - dist) / r.len : 1);
      if (n.fade) { const t = r.len ? (r.len - dist) / r.len : 1; pl.fade = Math.max(0, Math.min(1, n.fade === 'out' ? 1 - t : t)); }
      if (dist <= step) {
        Object.assign(pl, { x: n.x, y: n.y, z: n.z ?? 0 }); r.pts.shift(); r.len = null;
        if (!r.pts.length) { pl.ride = null; if (n.fade !== 'out') { pl.fade = null; pl.scale = null; } r.done?.(this); }
      } else { pl.x += dx / dist * step; pl.y += dy / dist * step; pl.z = (pl.z ?? 0) + dz / dist * step; if (Math.abs(dx) > .01) { pl.face = Math.sign(dx); pl.dir = dirOf(dx, 0); } }
      pl.moving = true; pl.walk += dt * 9;
    } else if (!this.say && pl.path.length) {
      const n = pl.path[0], dx = n.x - pl.x, dy = n.y - pl.y, dist = Math.hypot(dx, dy), pace = this.going(pl) / Math.min(1, this.zoom), step = SPEED * pace * dt, was = this.exitAt(pl);
      if (dist <= step) { pl.x = n.x; pl.y = n.y; pl.path.shift(); if (!pl.path.length) this.arrive(); }
      else { pl.x += dx / dist * step; pl.y += dy / dist * step; if (Math.abs(dx) > .01) pl.face = Math.sign(dx); pl.dir = dirOf(dx, dy); }
      pl.moving = true; pl.walk += dt * 9 * pace;    // the steps keep up with the ground covered
      const out = this.exitAt(pl);                   // only on the way in, never for standing there
      if (out && out !== was) return this.leave(out);
    }
    if (this.def.scroll && this.cam) {                   // ease toward the player, and toward the zoom for where they are
      const c = this.cam, was = this.spot, target = this.zoomTarget();
      if (this.spot !== was && (was?.w || this.spot?.w)) {      // into or out of a still view: a fade, not a move
        if (this.game.top === this) this.game.fade();
        this.z = target; this.zv = 0;
        this.cam = { ...this.aim(), vx: 0, vy: 0 };
      } else {
        const want = Math.log(target);
        let at;                                          // zoom is eased by ratio, so in and out feel alike
        [at, this.zv] = spring(Math.log(this.zoom), this.zv, want, ZOOMING, dt);
        if (Math.abs(want - at) < .002 && Math.abs(this.zv) < .01) { at = want; this.zv = 0; }
        this.z = Math.exp(at);
        const to = this.aim();
        [c.x, c.vx] = spring(c.x, c.vx, to.x, FOLLOW, dt);
        [c.y, c.vy] = spring(c.y, c.vy, to.y, FOLLOW, dt);
      }
    }
    this.game.sound.loop('steps', pl.moving && pl.path.length ? 'step' : null);
    this.game.sound.loop('ambient', this.def.ambient ?? null);
    if (this.say && this.say.shown < this.say.text.length) this.say.shown = Math.min(this.say.text.length, this.say.shown + dt * 55);
    if (this.ripple) { this.ripple.t += dt; if (this.ripple.t > .6) this.ripple = null; }
    for (const f of this.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 60 * dt; }
    this.fx = this.fx.filter(f => f.t < f.life);
    for (const p of this.props) p.update?.(dt, this);
  }

  burst(x, y, n = 36, col = '255,225,120') {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 160; this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, t: 0, life: .8 + Math.random() * .8, col }); }
  }

  // ---- drawing
  draw(ctx) {
    const d = this.def;
    ctx.fillStyle = '#0b0914'; ctx.fillRect(0, 0, W, H);
    const wallTop = toScreen(0, d.d, d.wallH), flrTop = toScreen(0, d.d, 0), flrBot = toScreen(0, 0, 0);
    ctx.drawImage(this.backdrop, 0, 0);                  // the sky stays put while the area scrolls under it
    const v = this.view();
    ctx.save(); ctx.scale(v.z, v.z); ctx.translate(-v.x, -v.y);
    if (this.wall) { ctx.drawImage(this.wall, 0, 0); ctx.drawImage(this.sides, 0, 0); }
    ctx.drawImage(this.floor, flrTop.x, flrTop.y);
    if (d.open) this.drawBeyond(ctx, flrTop);
    ctx.drawImage(this.decor, 0, 0);
    for (const g of d.glows || []) {                    // warm halo around flames (sconces, candles)
      const a = toScreen(g.x, g.y, g.z), r = g.r * (1 + Math.sin(this.t * 9 + g.x) * .04 + Math.sin(this.t * 23 + g.x) * .03);
      const gr = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, r);
      gr.addColorStop(0, 'rgba(255,190,90,.55)'); gr.addColorStop(.35, 'rgba(255,150,60,.18)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(a.x - r, a.y - r, r * 2, r * 2); ctx.restore();
    }
    if (!d.scroll) {
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(flrTop.x, flrBot.y, d.w * PPU, 6);      // front edge of the floor slab
      ctx.fillStyle = '#1a1020'; ctx.fillRect(flrTop.x, flrBot.y + 6, d.w * PPU, 8);
    }

    // rug and other flat things first, then everything standing up, far to near
    for (const p of this.props) if (p.flat) p.draw(ctx, this);
    const stand = this.props.filter(p => !p.flat).map(p => ({ y: p.sortY, draw: () => p.draw(ctx, this) }));
    stand.push({ y: this.player.ride ? -1 : this.player.y - 0.05, draw: () => this.drawPlayer(ctx) });
    stand.sort((a, b) => b.y - a.y).forEach(s => s.draw());

    if (this.ripple) {
      const r = this.ripple, a = toScreen(r.x, r.y), k = r.t / .6;
      ctx.strokeStyle = `rgba(255,230,150,${1 - k})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(a.x, a.y, 8 + k * 22, (8 + k * 22) * SIN, 0, 0, 7); ctx.stroke();
    }
    for (const f of this.fx) { ctx.fillStyle = `rgba(${f.col},${1 - f.t / f.life})`; ctx.fillRect(f.x, f.y, 3, 3); }

    ctx.restore();

    if (this.sky) this.sky(ctx, v, this.t, this.player); else this.drawLighting(ctx);
    if (this.strip) {                                   // the bar's strip, over whatever the world drew there
      ctx.fillStyle = '#07050f'; ctx.fillRect(0, H - this.strip, W, this.strip);
      ctx.fillStyle = '#2a2038'; ctx.fillRect(0, H - this.strip, W, 2);
    }
    this.drawUI(ctx);
  }

  // The floor again past each side that carries on, so the ground is not cut off at a seam.
  drawBeyond(ctx, at) {
    const o = this.def.open, fw = this.floor.width, fh = this.floor.height;
    for (const sx of [-1, 0, 1]) for (const sy of [-1, 0, 1]) {
      if ((!sx && !sy) || (sx < 0 && !o.west) || (sx > 0 && !o.east) || (sy > 0 && !o.north) || (sy < 0 && !o.south)) continue;
      ctx.drawImage(this.floor, Math.round(at.x + sx * fw), Math.round(at.y - sy * fh));
    }
  }

  drawPlayer(ctx) {
    const pl = this.player, s = toScreen(pl.x, pl.y, pl.z ?? 0), act = pl.act && this.ready(pl.act.name) ? pl.act : null;
    const sh = act ? this.def.actions[act.name] : this.def.player;
    ctx.save();
    if (pl.fade != null) ctx.globalAlpha = pl.fade;
    if (pl.scale != null) { ctx.translate(s.x, s.y); ctx.scale(pl.scale, pl.scale); ctx.translate(-s.x, -s.y); }    // about her feet
    try { this.paintPlayer(ctx, act ? pl : { ...pl, act: null }, s, sh); } finally { ctx.restore(); }
  }

  paintPlayer(ctx, pl, s, sh) {
    if (sh) {                                   // animated Blender render: row = direction, column = frame
      const m = sh.meta, k = PPU / m.ppu, dx = s.x - m.anchorX * k, dy = s.y - m.anchorY * k, row = pl.dir * m.size;
      const cell = (clip, f) => ctx.drawImage(sh.imgs[clip], f * m.size, row, m.size, m.size, dx, dy, m.size * k, m.size * k);
      if (pl.act) {
        const c = m.clips[pl.act.name];
        const f = Math.min(c.frames - 1, Math.floor(pl.act.t * c.fps));
        const hand = pl.act.show?.has() && f > 1 && f < c.frames - 1 && c.hand?.[pl.dir][f];    // [x, y, behind her]
        const holding = () => {
          ctx.save();
          ctx.translate(dx + hand[0] * k, dy + hand[1] * k); ctx.scale(HELD, HELD);
          ctx.shadowColor = 'rgba(255,240,200,.9)'; ctx.shadowBlur = 8;
          pl.act.show.draw(ctx);
          ctx.restore();
        };
        if (hand && hand[2]) holding();
        const rest = pl.act.hold && f >= c.frames - 1;
        if (rest) { ctx.save(); ctx.translate(s.x, s.y); ctx.scale(1, 1 + .008 * Math.sin(this.t * 2)); ctx.translate(-s.x, -s.y); }
        cell(pl.act.name, f);
        if (rest) ctx.restore();
        if (hand && !hand[2]) holding();
      } else if (pl.moving) {
        const c = m.clips.walk;
        cell('walk', Math.floor(pl.walk / 9 * c.fps) % c.frames);
      } else {                                  // idle: one crisp frame, with a faint breath applied in code
        ctx.save();
        ctx.translate(s.x, s.y); ctx.scale(1, 1 + 0.008 * Math.sin(this.t * 2)); ctx.translate(-s.x, -s.y);
        cell('idle', 0);
        ctx.restore();
      }
      return;
    }
    ctx.fillStyle = '#8a8f9c';                  // placeholder figure for a game without a character sheet yet
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 30, 14, 30, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x, s.y - 70, 12, 0, 7); ctx.fill();
  }

  drawLighting(ctx) {
    const d = this.def, L = this.light.getContext('2d'), v = this.view(), z = v.z;
    L.globalCompositeOperation = 'source-over';
    L.clearRect(0, 0, W, H);
    L.fillStyle = 'rgba(8,6,28,.4)'; L.fillRect(0, 0, W, H);
    L.globalCompositeOperation = 'destination-out';
    const pool = (x, y, rx, ry, a) => {                 // x, y, rx, ry in the area
      const at = this.toView({ x, y }); rx *= z; ry *= z;
      L.save(); L.translate(at.x, at.y); L.scale(1, ry / rx);
      const g = L.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      L.fillStyle = g; L.beginPath(); L.arc(0, 0, rx, 0, 7); L.fill(); L.restore();
    };
    if (d.window) { const a = toScreen(d.window.x, d.d - 1.2, 0); pool(a.x, a.y, 330, 190, .5); }         // moonlight on the floor
    const flick = 1 + Math.sin(this.t * 9) * .03 + Math.sin(this.t * 23) * .02;
    for (const l of d.lights || []) { const a = toScreen(l.x, l.y, l.z || 0); pool(a.x, a.y, l.r * flick, l.r * flick * .8, .75); }
    const pp = toScreen(this.player.x, this.player.y, 0.8);
    pool(pp.x, pp.y, 150, 130, .35);
    ctx.drawImage(this.light, 0, 0);
    // moonlight tint + warm lamp tint
    ctx.globalCompositeOperation = 'lighter';
    ctx.save(); ctx.scale(z, z); ctx.translate(-v.x, -v.y);
    for (const l of d.lights || []) { const a = toScreen(l.x, l.y, l.z || 0), g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, l.r * flick); g.addColorStop(0, 'rgba(255,170,70,.16)'); g.addColorStop(1, 'rgba(255,170,70,0)'); ctx.fillStyle = g; ctx.fillRect(a.x - l.r, a.y - l.r, l.r * 2, l.r * 2); }
    ctx.fillStyle = 'rgba(190,210,255,.9)';
    for (const m of this.motes) {           // drifting dust in the moonlight
      const x = (m.x + Math.sin(this.t * m.s + m.p) * .3), y = m.y, a = toScreen(x, y, m.z + Math.sin(this.t * m.s * 2 + m.p) * .1);
      ctx.globalAlpha = .12 + .1 * Math.sin(this.t + m.p); ctx.fillRect(a.x, a.y, 2, 2);
    }
    ctx.restore();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const edge = ctx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * .95);
    edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(0,0,10,.55)'); ctx.fillStyle = edge; ctx.fillRect(0, 0, W, H);
  }

  drawUI(ctx) {
    this.def.overlay?.(ctx, this);
    drawHud(ctx, this.game, this.t, this.mx ?? -1, this.my ?? -1);
    if (this.openMenu) {
      ctx.fillStyle = 'rgba(20,12,36,.85)'; roundRect(ctx, MENU.x, MENU.y, MENU.w, MENU.h, 10); ctx.fill();
      ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.font = '20px Georgia, serif'; ctx.fillStyle = '#f3e3b0'; ctx.fillText('Menu', MENU.x + 30, MENU.y + 28);
    }
    if (this.say) {
      const bx = 140, bw = W - 280;
      ctx.font = '26px Georgia, serif';
      // wrap the whole line, not just what has been typed, so the box keeps one size and no word jumps down
      const lines = wrapText(ctx, this.say.text, bw - 80);
      const head = this.say.who ? 28 : 0, bh = Math.max(100, 32 + lines.length * 34) + head, by = 696 - bh;   // the foot stays put; a long line grows upward
      ctx.fillStyle = 'rgba(14,9,28,.94)'; roundRect(ctx, bx, by, bw, bh, 14); ctx.fill();
      ctx.strokeStyle = '#b79a4a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = '26px Georgia, serif'; ctx.fillStyle = '#f6ead0';
      let left = Math.floor(this.say.shown);
      if (head) { ctx.save(); ctx.font = 'italic 20px Georgia, serif'; ctx.fillStyle = '#d8b45a'; ctx.fillText(this.say.who, bx + 30, by + 30); ctx.restore(); }
      lines.forEach((l, i) => { if (left > 0) ctx.fillText(l.slice(0, left), bx + 30, by + head + 42 + i * 34); left -= l.length + 1; });
      if (this.say.shown >= this.say.text.length && Math.sin(this.t * 6) > 0) { ctx.fillStyle = '#b79a4a'; ctx.fillText('▾', bx + bw - 36, by + bh - 18); }
    }
  }
}
