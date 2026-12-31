// How the stopwatch of Prov comes and goes (S33, WP-258): it flies from its sign
// on Home with its hand, which gives way to what the dial says once it has
// landed. On the way back it gets its hand again first. The phone does all the
// moving by itself.
import { useEffect, useState } from 'react';

import type { Arrival } from '../../part/arrival';
import { move, native, soft, unseen } from '../../part/motion';

/** In ms: the hand goes and the dial says what it has to say, then the words come; and the way back. */
const time = { hand: 260, says: 340, wait: 110, words: 300, leave: 150, handBack: 200 } as const;

export function useWatch(arrival: Arrival | undefined) {
  const comes = arrival !== undefined;
  const [values] = useState(() => ({
    /** How much shows of its hand, of what its dial says, and of the words under it. */
    hand: native(comes ? 1 : 0),
    says: native(comes ? unseen : 1),
    words: native(comes ? 0 : 1),
  }));
  const { hand, says, words } = values;
  useEffect(
    () =>
      arrival?.onRest(() => {
        move(hand, 0, time.hand, soft).start();
        move(says, 1, time.says, soft).start();
        setTimeout(() => {
          move(words, 1, time.words, soft).start();
        }, time.wait);
      }),
    [arrival, hand, says, words],
  );
  useEffect(
    () =>
      arrival?.onLeave((done) => {
        move(words, 0, time.leave).start();
        move(says, unseen, time.leave).start();
        move(hand, 1, time.handBack).start(done);
      }),
    [arrival, hand, says, words],
  );
  return values;
}
