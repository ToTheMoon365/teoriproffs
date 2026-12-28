// The speed of a whole drive as one small picture (EP-024): its height is how
// fast they drove, its colour where they were, and the thin line over it is the
// limit. What was too fast for long is orange. A finger on it goes to that moment.
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useFit } from '../../design/fit';
import { colours, meaningColours } from '../../design/tokens';

import { groundColours, grounds } from './grounds';
import { paceShape } from './paceShape';
import type { Round } from './round';

/** As long as the film waits between two words of where the car is, in milliseconds. */
const between = 120;
/** How wide the line is that shows the moment, in dp. */
const line = 2.5;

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
  const looks = (second: number) => {
    onAt(from + Math.min(Math.max(second - from, 0), lasted));
  };
  const touches = ({ nativeEvent }: GestureResponderEvent) => {
    looks(from + (nativeEvent.locationX / fit / width) * lasted);
  };
  const place = at === undefined ? 0 : ((at - from) / Math.max(lasted, 1)) * width * fit;
  const x = useSharedValue(place);
  useEffect(() => {
    x.set(goesOn ? withTiming(place, { duration: between, easing: Easing.linear }) : place);
  }, [place, goesOn, x]);
  const moves = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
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
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={touches}
      onResponderMove={touches}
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
        {at === undefined ? null : (
          <Animated.View
            style={[
              styles.now,
              {
                left: (-line / 2) * fit,
                top: Math.max(over - 2, 0) * fit,
                width: line * fit,
                borderRadius: (line / 2) * fit,
              },
              moves,
            ]}
          />
        )}
      </View>
    </View>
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
    backgroundColor: colours.text,
  },
});
