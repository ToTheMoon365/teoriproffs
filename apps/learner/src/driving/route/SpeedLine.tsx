// The speed of a whole drive as one small picture (EP-024): its height is how
// fast they drove, its colour where they were, and the thin line over it is the
// limit. What was too fast for long is orange. A finger on it goes to that moment:
// the line lies under the finger at every picture that the phone draws, and the
// map and the words come after it as fast as they can.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { useFit } from '../../design/fit';
import { overPictureShadow } from '../../design/RoundTool';
import { colours, meaningColours } from '../../design/tokens';
import { partColours } from '../../home/parts';

import { evenly } from './evenly';
import { groundColours, grounds } from './grounds';
import { paceShape } from './paceShape';
import type { Round } from './round';

/** As long as the film waits between two words of where the car is, in milliseconds. */
const between = 120;
/** The page hears of the finger so often, in milliseconds. The line itself waits for nothing. */
const tellsEvery = 45;
/** How wide the line is that shows the moment, and the knob at its top, in dp, and how much the knob grows under a finger. */
const sizes = { line: 2.5, knob: 15, edge: 2.5, held: 1.3 };

export function SpeedLine({
  round,
  width,
  high,
  over = 0,
  at,
  goesOn = false,
  said,
  onAt,
  children,
  testID,
}: {
  round: Round;
  /** Its width and height and the room over it, in dp at a fit of 1. */
  width: number;
  high: number;
  over?: number;
  /** The second of the drive that they look at, and whether it goes on by itself. */
  at: number | undefined;
  goesOn?: boolean;
  /** What screen readers hear of that moment. */
  said: string;
  onAt: (second: number) => void;
  /** What stands in the room over it. */
  children?: ReactNode;
  testID: string;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { from, lasted } = round;
  const shape = paceShape(round, width, high);
  /** The moment that a finger here has asked for last. The line stands there already. */
  const asked = useRef<number>(undefined);
  const looks = (second: number) => {
    onAt(from + Math.min(Math.max(second - from, 0), lasted));
  };
  const asks = (share: number) => {
    asked.current = from + share * lasted;
    onAt(asked.current);
  };
  const [page] = useState(() => evenly(tellsEvery));
  const hears = (share: number) => {
    page.says(share, asks);
  };
  const wide = width * fit;
  const placeOf = (second: number) => ((second - from) / Math.max(lasted, 1)) * wide;
  const x = useSharedValue(at === undefined ? 0 : placeOf(at));
  const shows = useSharedValue(at === undefined ? 0 : 1);
  const held = useSharedValue(1);
  useEffect(() => {
    if (at !== undefined && at === asked.current) return;
    asked.current = undefined;
    shows.set(at === undefined ? 0 : 1);
    if (at === undefined) return;
    const place = ((at - from) / Math.max(lasted, 1)) * wide;
    x.set(goesOn ? withTiming(place, { duration: between, easing: Easing.linear }) : place);
  }, [at, from, lasted, wide, goesOn, x, shows]);

  /** The finger is gone. The car of a film may have taken the line along once more before the page heard of the finger, so it comes back to where the finger was. */
  const ends = () => {
    page.ends();
    if (asked.current !== undefined) x.set(placeOf(asked.current));
  };
  const puts = (to: number) => {
    'worklet';
    const place = Math.min(Math.max(to, 0), wide);
    x.set(place);
    shows.set(1);
    scheduleOnRN(hears, place / wide);
  };
  const finger = usePanGesture({
    testID: `${testID}-gesture`,
    // A finger that goes up or down scrolls the page.
    activeOffsetX: [-3, 3],
    failOffsetY: [-12, 12],
    onBegin: (event) => {
      'worklet';
      held.set(withTiming(sizes.held, { duration: 120 }));
      puts(event.x);
    },
    onUpdate: (event) => {
      'worklet';
      puts(event.x);
    },
    onFinalize: () => {
      'worklet';
      held.set(withTiming(1, { duration: 180 }));
      scheduleOnRN(ends);
    },
  });
  const line = useAnimatedStyle(() => ({
    opacity: shows.get(),
    transform: [{ translateX: x.get() }],
  }));
  const knob = useAnimatedStyle(() => ({ transform: [{ scale: held.get() }] }));
  return (
    <GestureDetector gesture={finger}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('driving.pace.spoken')}
        accessibilityValue={{ text: said }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          const step = lasted / 20;
          looks((at ?? from) + (nativeEvent.actionName === 'increment' ? step : -step));
        }}
        style={{ height: (high + over) * fit, direction: 'ltr' }}
        testID={testID}
      >
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {children}
          <View style={[styles.graph, { height: high * fit }]}>
            <Svg width="100%" height="100%" viewBox={`0 0 ${String(width)} ${String(high)}`}>
              {grounds.map((ground) => (
                <Path key={ground} d={shape.under[ground]} fill={groundColours[ground]} />
              ))}
              <Path d={shape.over} fill={meaningColours.gap.mark} />
              <Path
                d={shape.limits}
                stroke={colours.text}
                strokeOpacity={0.45}
                strokeWidth={1.4}
                fill="none"
              />
            </Svg>
          </View>
          <Animated.View
            style={[
              styles.now,
              {
                left: (-sizes.line / 2) * fit,
                top: Math.max(over - 2, 0) * fit,
                width: sizes.line * fit,
                borderRadius: (sizes.line / 2) * fit,
              },
              line,
            ]}
          >
            <Animated.View
              style={[
                styles.knob,
                {
                  top: (-sizes.knob / 2) * fit,
                  width: sizes.knob * fit,
                  height: sizes.knob * fit,
                  borderRadius: (sizes.knob / 2) * fit,
                  borderWidth: sizes.edge * fit,
                },
                knob,
              ]}
            />
          </Animated.View>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  graph: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
  },
  now: {
    position: 'absolute',
    bottom: 0,
    alignItems: 'center',
    backgroundColor: colours.text,
  },
  knob: {
    position: 'absolute',
    backgroundColor: partColours.drive.ink,
    borderColor: colours.surface,
    boxShadow: overPictureShadow,
  },
});
