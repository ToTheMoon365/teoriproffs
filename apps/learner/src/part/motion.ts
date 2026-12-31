// How things move on the pages behind the signs of Home (WP-258): with React
// Native's own Animated and its native driver, so that the phone draws every
// step by itself and JavaScript only says when.
import { Animated, Easing } from 'react-native';

/** From rest and back to rest, and never quick between them. */
export const calm = Easing.bezier(0.38, 0, 0.18, 1);
/** Comes at once and lands softly. */
export const soft = Easing.bezier(0.22, 0.8, 0.24, 1);
/** At one speed: what is soft at its ends by itself. */
export const even = (share: number): number => share;

/** How much shows of a thing: a value that the phone moves, or what follows one. */
export type Shown =
  Animated.Value | Animated.AnimatedInterpolation<number> | Animated.AnimatedMultiplication;

/** So little shows of a thing that nobody sees it, but the phone has drawn it before it comes. */
export const unseen = 0.004;

export const native = (value: number) => new Animated.Value(value, { useNativeDriver: true });

export const move = (
  value: Animated.Value,
  toValue: number,
  duration: number,
  easing: (share: number) => number = calm,
) => Animated.timing(value, { toValue, duration, easing, useNativeDriver: true });

/** Calls `then` once what has been put up is on the screen: Android puts it up after one frame and draws it in the next. */
export function afterDrawing(then: () => void): () => void {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(then);
  });
  return () => {
    cancelAnimationFrame(frame);
  };
}
