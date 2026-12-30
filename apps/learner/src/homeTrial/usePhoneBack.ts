import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

/** The phone's Back does `goBack` while `on`, and otherwise what it does on every page. */
export function usePhoneBack(on: boolean, goBack: () => void): void {
  const latest = useRef(goBack);
  useEffect(() => {
    latest.current = goBack;
  });
  useFocusEffect(
    useCallback(() => {
      if (!on) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        latest.current();
        return true;
      });
      return () => {
        subscription.remove();
      };
    }, [on]),
  );
}
