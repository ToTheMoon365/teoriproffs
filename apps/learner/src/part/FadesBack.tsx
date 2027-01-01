import { useNavigation, usePreventRemove } from 'expo-router';
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactElement,
} from 'react';
import { Animated, StyleSheet } from 'react-native';

import { afterDrawing, even, move, native } from './motion';
import { uncovers } from './useCovered';

/** Whether the navigator fades the page in over the one below, which shows through. */
export const FadesIn = createContext(false);

/**
 * A page that goes as softly as it comes (WP-258). Android fades a page in over
 * the one below, and only cuts it off on the way back.
 */
export function fadesBack(Page: ComponentType): ComponentType {
  return function PageThatFadesBack() {
    const page = <Page />;
    return use(FadesIn) ? <FadesBack>{page}</FadesBack> : page;
  };
}

/** In ms: a page goes as quickly as it came. */
const time = 170;
/** The steps of the navigator that take one page away. */
const stepsBack: readonly string[] = ['GO_BACK', 'POP'];

function FadesBack({ children }: { children: ReactElement }) {
  const navigation = useNavigation();
  const [shown] = useState(() => native(1));
  const [way, setWay] = useState<'stays' | 'fades' | 'gone'>('stays');
  const stop = useRef<(() => void) | undefined>(undefined);
  useEffect(
    () => () => {
      stop.current?.();
    },
    [],
  );
  usePreventRemove(way !== 'gone', ({ data, repeat }) => {
    const close = () => {
      setWay('gone');
      repeat();
    };
    // A page further in may close them all, and a page may give its place to another.
    if (!navigation.isFocused() || !stepsBack.includes(data.action.type)) {
      close();
      return;
    }
    if (stop.current !== undefined) return;
    setWay('fades');
    uncovers();
    // The page below is drawn again first, and this one has become one picture.
    stop.current = afterDrawing(() => {
      const fade = move(shown, 0, time, even);
      fade.start(({ finished }) => {
        if (finished) close();
      });
      stop.current = () => {
        fade.stop();
      };
    });
  });
  const goes = way !== 'stays';
  return (
    <Animated.View
      pointerEvents={goes ? 'none' : 'box-none'}
      renderToHardwareTextureAndroid={goes}
      style={[styles.page, { opacity: shown }]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
