// The clock of a take (EP-024). The phone's own drawing moves it, one picture at a
// time, so that nothing in the page can make the cars wait. A spring or a curve
// would step 60 times a second on Android, so the clock is a throw that nothing
// slows down: it steps with every picture of the phone.
import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { stepAt, type Film } from './film';

/** So little does the throw slow down in a millisecond. A take loses less than one of them. */
const evenly = 1 - 1e-9;

export interface Take {
  /** The moment of the take, in milliseconds. */
  readonly clock: Animated.Value;
  /** The step that it shows. */
  readonly now: number;
  /** Whether the learner lets it play. */
  readonly plays: boolean;
  readonly toggle: () => void;
  /** Goes on from another moment. */
  readonly goTo: (moment: number) => void;
  /** Shows a moment while a finger holds the take there, and lets it go. */
  readonly hold: (moment: number) => void;
  readonly free: () => void;
}

export function useTake(
  { time, starts }: Pick<Film, 'time' | 'starts'>,
  /** Whether one sees it now. */
  isSeen: boolean,
): Take {
  const calm = useReducedMotion();
  const [clock] = useState(() => new Animated.Value(0));
  const [now, setNow] = useState(0);
  const [wants, setWants] = useState(!calm);
  const [held, setHeld] = useState(false);
  /** One more each time that it has to begin from another moment. */
  const [begins, setBegins] = useState(0);
  /** Where the take stands, and since when it goes on from there, or nothing while it rests. */
  const at = useRef(0);
  const since = useRef<number>(undefined);
  const runs = wants && isSeen && !held;

  useEffect(() => {
    if (!runs) return undefined;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const from = (moment: number) => {
      at.current = moment;
      since.current = Date.now();
      setNow(stepAt(starts, moment));
      clock.setValue(moment);
      Animated.decay(clock, {
        velocity: 1,
        deceleration: evenly,
        useNativeDriver: true,
        isInteraction: false,
      }).start();
      timers = [
        ...starts.flatMap((start, step) =>
          start > moment ? [setTimeout(setNow, start - moment, step)] : [],
        ),
        setTimeout(from, time - moment, 0),
      ];
    };
    from(at.current >= time ? 0 : at.current);
    return () => {
      timers.forEach(clearTimeout);
      clock.stopAnimation();
      if (since.current === undefined) return;
      at.current = Math.min(at.current + Date.now() - since.current, time);
      since.current = undefined;
    };
  }, [runs, begins, clock, starts, time]);

  const shows = (moment: number) => {
    since.current = undefined;
    at.current = Math.min(Math.max(moment, 0), time);
    clock.setValue(at.current);
    setNow(stepAt(starts, at.current));
  };
  return {
    clock,
    now,
    plays: wants,
    toggle: () => {
      setWants(!wants);
    },
    goTo: (moment) => {
      shows(moment);
      setWants(!calm);
      setBegins((count) => count + 1);
    },
    hold: (moment) => {
      setHeld(true);
      shows(moment);
    },
    free: () => {
      setHeld(false);
    },
  };
}
