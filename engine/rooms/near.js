// Something found by nearness alone: a sound that swells as the player comes close, and a faint shimmer that does the same,
// so it can be found by ear, by eye, or both. There is no direction, only how near. See docs/toolbox.md.
import { toScreen } from '../core/proj.js';

const HOLD = .25;                // seconds the sound stays up without a frame to renew it: a room left or covered goes quiet

// `x, y` where it is (z lifts the shimmer), `range` how far away it is first noticed, in the room's units.
// `sound` is the loop to play, on its own `channel`. `shimmer(ctx, sx, sy, level)` is the game's drawing, at the screen
// spot of `x, y, z`; the engine draws nothing itself. Both follow the same level: ((1 - distance / range) from 0 to 1) squared.
// `gone(flags)`, if given, ends it as soon as it is true, so a thing already taken stays quiet when the room is built again.
// `source.level` is that level now, and `source.off()` ends both for good (when the thing is taken).
export function makeNearSource({ id = 'near', x, y, z = 0, range, sound = null, channel = 'near', shimmer = null, gone = null }) {
  const p = {
    id, x, y, w: 0, d: 0, solid: false, interactive: false, flat: false, sortY: y + .5, level: 0, on: true,
    off() { p.on = false; p.level = 0; p.game?.sound.loop(channel, null); },
    update(dt, room) {
      p.game = room.game;
      if (p.on && gone?.(room.game.flags)) p.off();
      if (!p.on) return;
      const near = Math.max(0, Math.min(1, 1 - Math.hypot(room.player.x - x, room.player.y - y) / range));
      p.level = near * near;
      if (!sound) return;
      if (p.level > 0) { room.game.sound.loop(channel, sound, { level: 0 }); room.game.sound.level(channel, p.level, { hold: HOLD }); }
      else room.game.sound.loop(channel, null);
    },
    draw(ctx) {
      if (!p.on || p.level <= 0 || !shimmer) return;
      const a = toScreen(x, y, z);
      shimmer(ctx, a.x, a.y, p.level);
    },
  };
  return p;
}
