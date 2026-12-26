import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

/**
 * Whether a situation is answered in a list and shown as still pictures: when
 * a screen reader is on, or the phone asks for less motion (SWR-APP-370,
 * SWR-APP-371). The phone says it, so there is no setting to find.
 */
export function useListInstead(): boolean {
  const lessMotion = useReducedMotion();
  const [reader, setReader] = useState(false);
  useEffect(() => {
    let left = false;
    void AccessibilityInfo.isScreenReaderEnabled().then((on) => {
      if (!left) setReader(on);
    });
    const listening = AccessibilityInfo.addEventListener('screenReaderChanged', setReader);
    return () => {
      left = true;
      listening.remove();
    };
  }, []);
  return lessMotion || reader;
}
