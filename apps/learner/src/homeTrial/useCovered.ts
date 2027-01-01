import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

/** How long after Home has given way the page that opens surely covers it, in ms. */
const coveredAfter = 800;

/**
 * Puts Home back as it rests once a page covers it, so that the learner comes
 * back to a Home that stands still, also with the swipe of an iPhone, which
 * shows it on the way. `rest` runs when the page has come in, or as soon as
 * Home is in view again.
 */
export function useCovered(rest: () => void): void {
  const latest = useRef(rest);
  useEffect(() => {
    latest.current = rest;
  });
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);
  useFocusEffect(
    useCallback(() => {
      if (waiting.current !== undefined) {
        clearTimeout(waiting.current);
        waiting.current = undefined;
        latest.current();
      }
      return () => {
        waiting.current = setTimeout(() => {
          waiting.current = undefined;
          latest.current();
        }, coveredAfter);
      };
    }, []),
  );
}
