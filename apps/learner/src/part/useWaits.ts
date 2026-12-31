import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { afterDrawing } from './motion';

/** Whether what comes up first on a page still waits for the page to be in view. */
export function useWaits(waits: boolean): boolean {
  const still = useReducedMotion();
  const [waiting, setWaiting] = useState(waits && !still);
  useFocusEffect(
    useCallback(() => {
      if (!waiting) return undefined;
      return afterDrawing(() => {
        setWaiting(false);
      });
    }, [waiting]),
  );
  return waiting;
}
