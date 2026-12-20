// Close-up: the well sprite's lesson. Turn the channel stones until the water runs from the spring to the dry
// basin. Two floors, the second wider. The puzzle is engine/puzzles/channels.js.
import { ChannelScene as Channels, channelFloor, turned } from '../../../engine/puzzles/channels.js';

export { turned };
export const FLOORS = [
  channelFloor(0, 2, ['ws ne es ws', 'ne we wn ns', 'ew ns es ne']),
  channelFloor(2, 0, ['es ws es ew we', 'ns ns en sw ns', 'wn ne we wn es']),
];

export class ChannelScene extends Channels {
  constructor(sprite) {
    super({
      floors: FLOORS, keeper: sprite,
      lines: { lesson: 'well.lesson', hint: 'ui.flow.hint', more: 'ui.flow.more', done: 'ui.flow.done' },
      onSolve: game => game.mod.powers.learn('flow'),
      result: { flow: true },
    });
  }
}
