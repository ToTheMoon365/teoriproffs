// A view that comes up over the page of the road signs and goes again (S18,
// WP-258): the kinds of signs, and all signs of one kind. It is put up first
// and moves then, so that nothing halts on its way.
import { useEffect, useRef, useState } from 'react';
import type { Animated } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { eased } from './standing';
import { afterDrawing, move, native } from './useStage';

/** In ms: how long it takes to come up, row by row, and to go. */
const time = { up: 540, away: 170 } as const;
const even = (share: number) => share;

/**
 * What shows, or what still goes away when that is nothing, and how far it has
 * come up.
 *
 * @param long How long it takes to come up, in ms.
 */
export function useRising<What>(what: What | undefined, long: number = time.up) {
  const still = useReducedMotion();
  const open = what !== undefined;
  const [shown] = useState(() => native(open ? 1 : 0));
  const [there, setThere] = useState(what);
  if (open && what !== there) setThere(what);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current === open) return undefined;
    wasOpen.current = open;
    if (open) {
      return afterDrawing(() => {
        move(shown, 1, still ? 0 : long, even).start();
      });
    }
    move(shown, 0, still ? 0 : time.away).start(({ finished }) => {
      if (finished && !wasOpen.current) setThere(undefined);
    });
    return undefined;
  }, [open, still, shown, long]);
  return { shown, there };
}

/** How far one of several has come up, softly and one after another, as a number that goes from `first` to `last`. */
const parts = 12;
function oneAfterAnother(place: number, places: number) {
  const wait = places > 1 ? (0.42 * place) / (places - 1) : 0;
  const at = Array.from({ length: parts + 1 }, (_, part) => wait + (0.58 * part) / parts);
  const range = { inputRange: at, extrapolate: 'clamp' } as const;
  const from = (first: number, last: number) =>
    at.map((_, part) => first + (last - first) * eased(0, 1, part / parts));
  return { range, from };
}

/** How a sign comes up out of the ground on its post, round its foot. */
export function growsUp(shown: Animated.Value, place: number, places: number) {
  const { range, from } = oneAfterAnother(place, places);
  return {
    opacity: shown.interpolate({ ...range, outputRange: from(0, 1) }),
    transform: [{ scale: shown.interpolate({ ...range, outputRange: from(0.55, 1) }) }],
  };
}

/** How the rows of a page come up. */
export function comesUp(shown: Animated.Value, row: number, rows: number) {
  const { range, from } = oneAfterAnother(row, rows);
  return {
    opacity: shown.interpolate({ ...range, outputRange: from(0, 1) }),
    transform: [{ translateY: shown.interpolate({ ...range, outputRange: from(18, 0) }) }],
  };
}
