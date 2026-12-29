// How a row or a card answers a finger (C49, D-242): it sinks a little under it and
// comes softly back, and nothing is drawn behind its words. The phone's own drawing
// moves it, so that it answers at once however much the page has to do.
import { useState } from 'react';
import { Animated } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

/** Its size under the finger, and how much of it shows there for those who want less motion. */
const under = { size: 0.96, shows: 0.55 } as const;

/** Down at once, and back with a touch of life. */
const down = { speed: 60, bounciness: 0 } as const;
const back = { speed: 18, bounciness: 7 } as const;

/** The look of what sinks, for an `Animated.View` of React Native, and what the control under the finger tells. */
export function useSink() {
  const still = useReducedMotion();
  /** 0 at rest and 1 under the finger. */
  const [held] = useState(() => new Animated.Value(0));
  const between = (rest: number, pressed: number) =>
    held.interpolate({ inputRange: [0, 1], outputRange: [rest, pressed] });
  const go = (toValue: number, spring: typeof down | typeof back) => {
    Animated.spring(held, { toValue, ...spring, useNativeDriver: true }).start();
  };
  return {
    style: {
      transform: [{ scale: between(1, still ? 1 : under.size) }],
      opacity: between(1, still ? under.shows : 1),
    },
    onPressIn: () => {
      go(1, down);
    },
    onPressOut: () => {
      go(0, still ? down : back);
    },
  };
}
