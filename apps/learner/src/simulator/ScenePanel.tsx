import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFit } from '../design/fit';
import { sheetFall, sheetRise } from '../design/Sheet';
import { colours, pageMargin, radius, spacing } from '../design/tokens';

/** How far the round corners of the sheet reach over the scene, in dp, which therefore shows behind them. */
export const panelCorner = 2 * radius;

/** The most of the screen that a sheet takes under a scene. A larger text scrolls in it. */
const most = 0.66;

export type PanelTone = 'plain' | 'right' | 'help' | 'wrong';

/** How far below its own height a sheet sets off, so that its shadow is not there before it. */
const below = 60;

/**
 * A sheet under a scene of the simulator (S36). It does not dim the scene,
 * because the learner looks at both. It rises on the curve of the app's
 * sheets and goes down the same way, and with reduced motion it only fades.
 */
export function ScenePanel({
  shown,
  tone = 'plain',
  onHeight,
  children,
  testID,
}: {
  shown: boolean;
  /** The ground, which has the colour of an answer that was right or wrong, or that needed some help. */
  tone?: PanelTone;
  /** Tells the scene how much of it the sheet covers. */
  onHeight: (height: number) => void;
  children: ReactNode;
  testID: string;
}) {
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const still = useReducedMotion();
  const panel = useRef<ComponentRef<typeof View>>(null);
  const [measured, setMeasured] = useState(false);
  const on = useSharedValue(0);
  const high = useSharedValue(window.height);
  const up = shown && measured;

  // A sheet often gets its text in the moment in which it rises. The phone tells its new height a little later,
  // and until then the sheet would stand too high, and the scene would not know how much of it goes away.
  const known = useEffectEvent((height: number) => {
    if (height <= 0) return;
    high.set(height);
    onHeight(height);
  });
  useLayoutEffect(() => {
    if (!up) return;
    panel.current?.measure((_x, _y, _wide, height) => {
      known(height);
    });
  }, [up]);

  useEffect(() => {
    on.set(
      withTiming(up ? 1 : 0, {
        ...(up ? sheetRise : sheetFall),
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [up, on]);

  const moving = useAnimatedStyle(() => {
    const part = on.get();
    // While it waits it is far below, whatever its text does.
    const down = part === 0 ? window.height : (1 - part) * (high.get() + below);
    return { opacity: still ? part : 1, transform: [{ translateY: still ? 0 : down }] };
  });

  return (
    <Animated.View
      ref={panel}
      onLayout={({ nativeEvent }) => {
        high.set(nativeEvent.layout.height);
        setMeasured(true);
        onHeight(nativeEvent.layout.height);
      }}
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.panel,
        styles[tone],
        { borderTopStartRadius: panelCorner * fit, borderTopEndRadius: panelCorner * fit },
        moving,
      ]}
      testID={testID}
    >
      <ScrollView
        style={{ maxHeight: window.height * most }}
        contentContainerStyle={{
          paddingTop: 20 * fit,
          paddingHorizontal: pageMargin * fit,
          paddingBottom: insets.bottom + spacing.m * fit,
        }}
        alwaysBounceVertical={false}
        overScrollMode="never"
      >
        {children}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    boxShadow: '0 -10px 30px rgba(16, 22, 32, 0.16)',
  },
  plain: {
    backgroundColor: colours.surface,
  },
  right: {
    backgroundColor: colours.correctBackground,
  },
  help: {
    backgroundColor: '#fdf3df',
  },
  wrong: {
    backgroundColor: colours.incorrectBackground,
  },
});
