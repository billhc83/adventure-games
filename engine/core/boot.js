// Start a game from its manifest (games/<id>/game.js).
import { Game } from './game.js';
import { loadImg, loadSprite, loadSheet, loadPuppet } from './assets.js';
import { Cutscene } from './cutscene.js';
import { Menu } from './menu.js';
import { loadingScreen } from './loading.js';
import { touch, canFill, filled, fill, unfill } from './screen.js';
import { storage, capture, restore, SLOTS, slotKey } from './saves.js';

const SAVE_EVERY = 0.5;                       // seconds

export async function boot(manifest, canvas) {
  const game = new Game(canvas);
  window.game = game;                       // handy for poking at state from the console
  document.title = manifest.title;
  game.lines = manifest.lines;
  for (const m of manifest.modules) game.use(m);

  const track = await loadingScreen(game.ctx, { title: manifest.title, image: manifest.loading });
  const sprites = {};
  const art = (list, load) => Object.entries(list || {}).map(([k, n]) => track(k, load(n, manifest.art).then(s => { sprites[k] = s; })));
  const [introImage] = await Promise.all([
    manifest.intro ? track('intro picture', loadImg(manifest.intro.image)) : null,
    track('voices', game.voice.load(manifest.voice)),
    track('sounds', game.sound.load(manifest.sounds)),
    ...art(manifest.sprites, loadSprite),
    ...art(manifest.sheets, loadSheet),
    ...art(manifest.puppets, loadPuppet),
  ]);
  // A shot may have a picture of its own; one that has not been drawn yet leaves the shot on the main picture.
  const shots = await Promise.all((manifest.intro?.shots || []).map(async s => ({ ...s, image: s.image ? await loadImg(s.image).catch(() => null) : null })));
  const intro = manifest.intro && { ...manifest.intro, image: introImage, shots };

  // Cutscenes played during the game, by name. As in the opening, a shot without its picture stays on the main one.
  game.cutscenes = {};
  await Promise.all(Object.entries(manifest.cutscenes || {}).map(async ([id, c]) => {
    game.cutscenes[id] = {
      ...c, image: await loadImg(c.image),
      shots: await Promise.all(c.shots.map(async s => ({ ...s, image: s.image ? await loadImg(s.image).catch(() => null) : null }))),
    };
  }));

  const settingsKey = `${manifest.id}:settings`;
  const settings = { muted: false, ...storage.read(settingsKey) };
  game.mute(settings.muted);
  // A phone goes full screen at the first tap, unless the player has left it from a menu.
  // Browsers differ over which part of a tap may ask for it (Firefox is pickier than Chrome), so each one asks.
  if (touch && canFill) for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, () => { if (settings.full !== false) fill(); });
  let room = null, saveKey = null, written = null, since = 0;   // saveKey: the slot being played

  // Rooms are built again on every visit: anything that must last is in game.state.
  function buildRoom(id) {
    const r = manifest.rooms[id](sprites);
    r.id = id;
    r.game = game;
    r.onEnter();
    r.openMenu = from => { save(); game.push(pauseMenu(), from); };
    return r;
  }
  function freshRoom(id = manifest.start) { // a new game underneath whatever is shown next
    game.reset();
    room = buildRoom(id);
    written = null;
  }
  game.travel = id => {                     // through a door, from the room the player is in
    const from = room.id;
    room = buildRoom(id);
    room.enterFrom(from);
    game.show([room]);
    room.def.onArrive?.(room);
  };
  const soundButton = () => ({
    id: 'sound', label: `Sound: ${settings.muted ? 'off' : 'on'}`,
    run() { settings.muted = !settings.muted; game.mute(settings.muted); storage.write(settingsKey, settings); },
  });
  const screenButtons = () => !(touch && canFill) ? [] : [{   // going back to full screen is done by the tap itself, above
    id: 'full', label: filled() ? 'Leave full screen' : 'Full screen',
    run() { settings.full = !filled(); if (!settings.full) unfill(); storage.write(settingsKey, settings); },
  }];
  function newGame(slot) {
    saveKey = slotKey(manifest.id, slot);
    storage.remove(saveKey);
    freshRoom();
    const scenes = [room];
    if (intro) scenes.push(new Cutscene(intro));
    game.show(scenes);
  }
  function continueGame(slot, save) {
    saveKey = slotKey(manifest.id, slot);
    freshRoom(manifest.rooms[save.room] ? save.room : manifest.start);
    restore(game, save, room);
    game.show([room]);
  }
  function toTitle() {                      // a new room underneath, so nothing is left of the slot just played
    saveKey = null;
    freshRoom();
    game.show([room, titleMenu()]);
  }
  // One button for each slot: it carries on a saved game or starts one in an empty slot.
  function slotButton(slot) {
    const save = storage.read(slotKey(manifest.id, slot));
    if (!save) return { id: `slot${slot}`, label: `${slot}.  New game`, run: () => newGame(slot) };
    const when = save.saved && new Date(save.saved).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    return {
      id: `slot${slot}`, label: `${slot}.  ${manifest.lines[`ui.place.${save.room}`] || 'Continue'}`, note: when,
      run: () => continueGame(slot, save),
      aside: { id: `erase${slot}`, label: 'Erase', confirm: 'Sure?', run: () => storage.remove(slotKey(manifest.id, slot)) },
    };
  }
  function titleMenu() {
    return new Menu({ title: manifest.title, image: intro?.image, items: () => [...SLOTS.map(slotButton), soundButton(), ...screenButtons()] });
  }
  function pauseMenu() {
    const resume = () => game.pop({}, { fade: true });
    return new Menu({ title: manifest.title, image: null, onClose: resume, items: () => [
      { id: 'resume', label: 'Back to the game', run: resume },
      { id: 'title', label: 'Save and quit', run: toTitle },
      soundButton(),
      ...screenButtons(),
    ] });
  }

  // Saved while the player is in the room, never halfway through a close-up.
  function save() {
    if (!saveKey || game.stack.length !== 1 || game.top !== room || room.resumed) return;
    const data = capture(game, manifest, room), text = JSON.stringify(data);
    if (text !== written) { storage.write(saveKey, { ...data, saved: Date.now() }); written = text; }
  }
  game.afterUpdate = dt => { since += dt; if (since >= SAVE_EVERY) { since = 0; save(); } };
  addEventListener('pagehide', save);

  freshRoom();
  game.show([room, titleMenu()]);             // fades in over the loading screen
  game.start();
  return game;
}
