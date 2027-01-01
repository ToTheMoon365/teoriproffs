import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { BackHandler } from 'react-native';

/**
 * What the phone's Back does while the page is in view, as the arrow in its bar
 * does, or undefined when it just leaves the page.
 */
export function useBack(goes: (() => void) | undefined): void {
  const focused = useIsFocused();
  const go = useEffectEvent(() => {
    goes?.();
  });
  const takes = focused && goes !== undefined;
  useEffect(() => {
    if (!takes) return undefined;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      go();
      return true;
    });
    return () => {
      listener.remove();
    };
  }, [takes]);
}
