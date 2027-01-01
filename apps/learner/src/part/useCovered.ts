import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { pageStaysUnder } from '../home/homeFrame';

/**
 * A page that opens another one over itself, which lets it through as it fades
 * in (`transparentModal`). Android draws the page below as long as the other
 * one is there. So it goes out of sight once it is covered, and the phone has
 * only the other one to draw. An iPhone does not draw it, and shows it again
 * under the finger that swipes back.
 *
 * @param after How long it takes the other page to cover this one, in ms.
 */
export function useCovered(after: number) {
  const focused = useIsFocused();
  const [opened, setOpened] = useState(false);
  const [covered, setCovered] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setOpened(false);
    }, []),
  );
  useEffect(() => {
    if (!opened) return undefined;
    const timer = setTimeout(() => {
      setCovered(true);
    }, after);
    return () => {
      clearTimeout(timer);
      setCovered(false);
    };
  }, [opened, after]);
  return {
    covered: pageStaysUnder && covered && !focused,
    /** The page opens the other one now. */
    opens: useCallback(() => {
      setOpened(true);
    }, []),
  };
}
