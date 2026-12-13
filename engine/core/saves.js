// Automatic saves and settings, kept as plain JSON. Everything goes through `storage`, so a file or a server
// can replace the browser's localStorage. One key per game and slot; every game has the same three slots.
export const SLOTS = [1, 2, 3];
export const slotKey = (gameId, slot) => `${gameId}:slot${slot}`;

export const storage = {
  read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* full or blocked: play goes on */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* nothing to remove */ } },
};

export function capture(game, manifest, room) {
  const { x, y, dir, face } = room.player;
  const modules = {};
  for (const [id, data] of Object.entries(game.state.modules)) modules[id] = { version: game.mod[id].version, data };
  return { version: manifest.version, room: room.id, player: { x, y, dir, face }, flags: game.state.flags, modules };
}

// Lays a save over a new game. A module whose saved shape has changed can give upgrade(data, fromVersion).
export function restore(game, save, room) {
  Object.assign(game.state.flags, save.flags);
  for (const [id, saved] of Object.entries(save.modules || {})) {
    const m = game.mod[id];
    if (!m || !game.state.modules[id]) continue;
    const data = saved.version !== m.version && m.upgrade ? m.upgrade(saved.data, saved.version) : saved.data;
    Object.assign(game.state.modules[id], data);
  }
  Object.assign(room.player, save.player);
}
