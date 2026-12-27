// What stands over the scene in each moment of an answer: the signs and the
// numbers of everyone while the learner gives the order, the numbers alone
// while they drive, and the rule after a mistake.
import { learner, type Duty, type RightOfWay } from '@teoriproffs/simulator';

import type { Label } from './labels';
import type { StageProps } from './stage';

/** Which road user has what over it. `mistake` is the one that the order has, if any. */
export function labelsOver(
  { phase, order, words }: Pick<StageProps, 'phase' | 'order' | 'words'>,
  task: RightOfWay,
  mistake: Duty | undefined,
): Label[] {
  if (phase === 'mistake') {
    const waits = task.waiting.find(({ id }) => id === mistake?.who);
    const first = task.waiting.find(({ id }) => id === mistake?.to);
    if (mistake === undefined || waits === undefined || first === undefined) return [];
    // The signs say why only when they decide it.
    const decides = ['giveWay', 'stop', 'roundabout'].includes(mistake.by);
    const { from } = waits.user;
    const { x, y } = waits.way.at(waits.line);
    return [
      {
        of: first.id,
        look: 'say',
        sign: decides || mistake.by === 'walker' ? task.signFor(first.user) : undefined,
        text: first.id === learner ? words.you : words.first[mistake.by],
      },
      {
        of: [x, y],
        // The label lies outside the place, so that it covers nothing of what happens there.
        look: from === 'north' ? 'waitsBeyond' : 'waits',
        before: { east: 0.2, west: 0.8, north: 0.5, south: 0.5 }[from],
        sign: decides ? task.signFor(waits.user) : undefined,
        text: waits.id === learner ? words.youWait : words.waits,
      },
    ];
  }
  const drives = phase === 'drive';
  // Two that will almost meet drive without their numbers, which are wrong.
  if (drives && mistake !== undefined) return [];
  return task.waiting.map(({ id, user }): Label => {
    const place = order.indexOf(id);
    const number = place < 0 ? undefined : place + 1;
    // While they drive only the numbers go with them, because a sign belongs to the road.
    const sign = drives ? undefined : task.signFor(user);
    const text = id === learner ? words.you : undefined;
    if (sign !== undefined) return { of: id, look: 'plate', sign, number, text, tapped: true };
    if (number !== undefined) return { of: id, look: 'number', number, tapped: !drives };
    return { of: id, look: text === undefined ? 'free' : 'say', text, tapped: true };
  });
}
