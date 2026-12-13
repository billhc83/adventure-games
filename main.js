// Pick a game with ?game=<folder under games/> and start it.
import { boot } from './engine/core/boot.js';

const id = new URLSearchParams(location.search).get('game') || 'moonstone';
const { default: manifest } = await import(`./games/${id}/game.js`);
await boot(manifest, document.getElementById('game'));
