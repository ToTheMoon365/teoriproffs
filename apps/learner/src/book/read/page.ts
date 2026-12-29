// What everything on a page of the book knows (D-242): how far one has scrolled, and
// where each thing stands on the page. So a lamp lights up, and the pen strokes under a
// sentence, as one comes to it, and the phone's own drawing does it.
import { createContext, use, useEffect, useRef, useState } from 'react';
import type { Animated, LayoutChangeEvent } from 'react-native';

/** Where things stand, in dp, each from the top of what holds it. `a.b` stands in `a`. */
export type Places = Readonly<Record<string, number>>;

interface Page {
  readonly scroll: Animated.Value;
  /** The height of the page on the phone. */
  readonly window: number;
  /** Where on the phone one reads under the picture, as a share of its height. */
  readonly line: number;
  readonly places: Places;
  readonly put: (id: string) => (event: LayoutChangeEvent) => void;
  /** Whether the learner has asked for less motion. */
  readonly still: boolean;
}

export const PageContext = createContext<Page | undefined>(undefined);

export function usePage(): Page {
  const page = use(PageContext);
  if (page === undefined) throw new Error('Only a page of the book has a scroll and places.');
  return page;
}

/** Where everything stands, which the page learns as the phone lays it out: all at once, and not one by one. */
export function usePlaces(): Pick<Page, 'places' | 'put'> {
  const [places, setPlaces] = useState<Places>({});
  const found = useRef<Record<string, number>>({});
  const frame = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    },
    [],
  );
  const put: Page['put'] = (id) => (event) => {
    const { y, width } = event.nativeEvent.layout;
    // Under another page nothing has a size, and everything keeps the place that it had.
    if (width === 0) return;
    found.current[id] = y;
    frame.current ??= requestAnimationFrame(() => {
      frame.current = undefined;
      const now = { ...found.current };
      setPlaces((before) =>
        Object.keys(now).every((each) => before[each] === now[each]) ? before : now,
      );
    });
  };
  return { places, put };
}

/** How far down the page something stands, once it and everything that holds it have a place. */
export function placeOf(places: Places, id: string): number | undefined {
  const parts = id.split('.');
  let sum = 0;
  for (let i = 1; i <= parts.length; i += 1) {
    const place = places[parts.slice(0, i).join('.')];
    if (place === undefined) return undefined;
    sum += place;
  }
  return sum;
}

/**
 * From 0 to 1 as something comes up the phone, between two shares of its height. With less
 * motion it is there all the time.
 */
export function useArrival(id: string, begins = 0.88, ends = 0.68) {
  const { scroll, window, places, still } = usePage();
  const place = placeOf(places, id);
  if (still) return 1;
  if (place === undefined) return 0;
  return scroll.interpolate({
    inputRange: [place - begins * window, place - ends * window],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
}
