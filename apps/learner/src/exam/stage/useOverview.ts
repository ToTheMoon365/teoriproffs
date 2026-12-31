import { startTransition, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { afterDrawing, move, native, soft, unseen } from '../../part/motion';

/** In ms: a question goes out as the answer sheet comes up in its place, and comes in again. */
const time = { away: 170, back: 260, up: 420 } as const;
/** In ms: the one that does not show is made ready once the learner has looked for a moment. */
const readyAfter = 1600;

/**
 * How the answer sheet of an exam comes up in the place of a question and goes
 * again, during the exam (S13) and in its review (S15). The one that does not
 * show is made out of sight, so that it comes at once.
 *
 * @param open Whether the sheet shows, and not a question.
 */
export function useOverview(open: boolean) {
  const still = useReducedMotion();
  const [first] = useState(open);
  const [values] = useState(() => {
    const comes = native(0);
    const goes = (from: number, to: number) =>
      comes.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
    return {
      /** How much shows of the question. */
      front: native(open ? unseen : 1),
      comes,
      /** How the sheet comes up. */
      up: {
        opacity: comes.interpolate({
          inputRange: [0, 0.4],
          outputRange: [0, 1],
          extrapolate: 'clamp',
        }),
        transform: [{ translateY: goes(26, 0) }, { scale: goes(0.97, 1) }],
      },
    };
  });
  const { front, comes } = values;
  /** Whether the one with which the page did not open has been made. */
  const [other, setOther] = useState(false);
  if (open !== first && !other) setOther(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      startTransition(() => {
        setOther(true);
      });
    }, readyAfter);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  const was = useRef(false);
  useEffect(() => {
    if (was.current === open) return undefined;
    was.current = open;
    return afterDrawing(() => {
      move(front, open ? unseen : 1, still ? 0 : open ? time.away : time.back).start();
      move(comes, open ? 1 : 0, still ? 0 : open ? time.up : time.away, soft).start();
    });
  }, [open, still, front, comes]);
  return {
    front,
    up: values.up,
    /** Whether the sheet and the question are there. */
    sheet: first || other,
    question: !first || other,
  };
}
