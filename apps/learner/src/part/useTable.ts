import { useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { afterDrawing, move, native } from './motion';
import { useRising } from './rising';

/** In ms: what stands on the page goes out as the cards are dealt, and comes in again. */
const time = { away: 170, back: 260 } as const;

/**
 * The table of a page behind a sign on Home (WP-258), on which everything that
 * it holds lies as cards, in the place of the one thing that it shows.
 *
 * @param deals How long the dealing takes, in ms.
 */
export function useTable(deals: number) {
  const still = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [front] = useState(() => native(1));
  const { there, shown } = useRising(open ? true : undefined, deals);
  return {
    open,
    /** Whether the cards are there, also while they still go away. */
    there: there !== undefined,
    /** How far they have been dealt, from 0 to 1. */
    shown,
    /** How much shows of what the page has in their place. */
    front,
    deal: () => {
      setOpen(true);
      afterDrawing(() => {
        move(front, 0, still ? 0 : time.away).start();
      });
    },
    close: () => {
      setOpen(false);
      move(front, 1, still ? 0 : time.back).start();
    },
  };
}
