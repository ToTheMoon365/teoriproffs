import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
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

/** How far below the screen a sheet waits, so that no edge of it shows when its text has changed. */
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
  const [measured, setMeasured] = useState(false);
  const on = useSharedValue(0);
  const high = useSharedValue(window.height);
  const up = shown && measured;

  useEffect(() => {
    on.set(
      withTiming(up ? 1 : 0, {
        ...(up ? sheetRise : sheetFall),
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [up, on]);

  const moving = useAnimatedStyle(() => ({
    opacity: still ? on.get() : 1,
    transform: [{ translateY: still ? 0 : (1 - on.get()) * (high.get() + below) }],
  }));

  return (
    <Animated.View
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
