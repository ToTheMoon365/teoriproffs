import { memo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useFit } from '../design/fit';
import type { PartColours } from '../home/parts';

interface DotsProps {
  count: number;
  /** How far the row has gone, in things. */
  at: Animated.AnimatedSubtraction;
  /** How much shows of them. */
  shown: Animated.Value;
  look: PartColours;
}

/** A dot for each thing of a short row, of which the one in front is full. They say that a finger goes on, and where. */
export const Dots = memo(function Dots({ count, at, shown, look }: DotsProps) {
  const fit = useFit();
  const middle = Math.floor(count / 2);
  const size = 6 * fit;
  return (
    <Animated.View style={[styles.dots, { gap: 7 * fit, opacity: shown }]}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={{ width: size, height: size }}>
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.empty,
              { borderRadius: size / 2, backgroundColor: look.ink },
            ]}
          />
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: size / 2,
                backgroundColor: look.ink,
                // The dots go round with a row that does.
                opacity: Animated.modulo(
                  Animated.add(at, middle - index + count),
                  count,
                ).interpolate({
                  inputRange: [middle - 1, middle, middle + 1],
                  outputRange: [0, 1, 0],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          />
        </View>
      ))}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    // The next thing lies to the right in every language.
    direction: 'ltr',
  },
  empty: { opacity: 0.2 },
});
