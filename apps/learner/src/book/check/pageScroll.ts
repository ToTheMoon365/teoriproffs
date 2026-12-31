import { useEffect, useRef, useState, type RefObject } from 'react';
import { Animated } from 'react-native';

/** How far up a page is, which its picture and the strip under the bar follow without a drawing of the page. */
export interface PageScroll {
  readonly at: Animated.Value;
  readonly follows: ReturnType<typeof Animated.event>;
  /** The same as a number, for what the page does at a tap. */
  readonly up: RefObject<number>;
}

export function usePageScroll(): PageScroll {
  const [{ at, follows }] = useState(() => {
    const value = new Animated.Value(0);
    const event = Animated.event([{ nativeEvent: { contentOffset: { y: value } } }], {
      useNativeDriver: true,
    });
    return { at: value, follows: event };
  });
  const up = useRef(0);
  useEffect(() => {
    const listener = at.addListener(({ value }) => {
      up.current = value;
    });
    return () => {
      at.removeListener(listener);
    };
  }, [at]);
  return { at, follows, up };
}
