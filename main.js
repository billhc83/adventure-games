// Pick a game with ?game=<folder under games/> and start it.
import { boot } from './engine/core/boot.js';

const id = new URLSearchParams(location.search).get('game') || 'moonstone';
const { default: manifest } = await import(`./games/${id}/game.js`);
// what a phone uses when the game is added to its home screen
for (const [rel, file] of manifest.installable ? [['manifest', 'app.webmanifest'], ['apple-touch-icon', 'assets/icon.png']] : []) {
  document.head.append(Object.assign(document.createElement('link'), { rel, href: `./games/${id}/${file}` }));
}
await boot(manifest, document.getElementById('game'));
