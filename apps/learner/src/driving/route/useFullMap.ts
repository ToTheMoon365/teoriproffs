// The map of a page in full screen (EP-024). It grows over the page, and the way
// back of the phone closes it before it leaves the page.
import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { BackHandler, useWindowDimensions, type LayoutChangeEvent } from 'react-native';

export function useFullMap(onClose?: () => void) {
  const window = useWindowDimensions();
  // The map fills the whole screen, which can be larger than what the phone calls its window.
  const [screen, setScreen] = useState({ width: window.width, height: window.height });
  const [full, setFull] = useState(false);
  const closes = () => {
    setFull(false);
    onClose?.();
  };
  const opens = useCallback(() => {
    setFull(true);
  }, []);
  const goesBack = useEffectEvent(closes);
  useEffect(() => {
    if (!full) return undefined;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      goesBack();
      return true;
    });
    return () => {
      back.remove();
    };
  }, [full]);
  return {
    full,
    screen,
    opens,
    closes,
    onLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      setScreen({ width: layout.width, height: layout.height });
    },
    /** Under the map in full screen a screen reader finds nothing of the page. */
    hides: {
      accessibilityElementsHidden: full,
      importantForAccessibility: full ? 'no-hide-descendants' : 'auto',
    } as const,
  };
}
