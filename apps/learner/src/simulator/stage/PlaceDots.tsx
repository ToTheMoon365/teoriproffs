import { memo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useFit } from '../../design/fit';
import type { PartColours } from '../../home/parts';

/** How large a dot is, and how far it is from one to the next, in dp at a fit of 1. */
const dot = { size: 6, apart: 13 } as const;

interface PlaceDotsProps {
  /** Where the exercises of each place begin in the row, and how many they are. */
  places: readonly { id: string; from: number; count: number }[];
  /** How far the row has gone, in exercises. */
  at: Animated.AnimatedSubtraction;
  /** How much shows of them. */
  shown: Animated.Value;
  look: PartColours;
}

/**
 * A dot for each exercise of the place in front (S34, WP-258), and a full one
 * that goes along with the finger. They say where in its place the learner is,
 * and those of the next place come as its first world does.
 */
export const PlaceDots = memo(function PlaceDots({ places, at, shown, look }: PlaceDotsProps) {
  const fit = useFit();
  const size = dot.size * fit;
  const apart = dot.apart * fit;
  const round = { width: size, height: size, borderRadius: size / 2, backgroundColor: look.ink };
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: shown }]}>
      {places.map(({ id, from, count }) => {
        const to = from + count - 1;
        return (
          <Animated.View
            key={id}
            style={[
              styles.place,
              {
                opacity: at.interpolate({
                  inputRange: [from - 0.5, from - 0.3, to + 0.3, to + 0.5],
                  outputRange: [0, 1, 1, 0],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          >
            <View style={[styles.row, { gap: apart - size }]}>
              {Array.from({ length: count }, (_, index) => (
                <View key={index} style={[round, styles.empty]} />
              ))}
              <Animated.View
                style={[
                  styles.full,
                  round,
                  {
                    transform: [
                      {
                        translateX: at.interpolate({
                          inputRange: [from, Math.max(to, from + 1)],
                          outputRange: [0, (count - 1) * apart],
                          extrapolate: 'clamp',
                        }),
                      },
                    ],
                  },
                ]}
              />
            </View>
          </Animated.View>
        );
      })}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  place: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  // The next exercise lies to the right in every language.
  row: { flexDirection: 'row', direction: 'ltr' },
  empty: { opacity: 0.2 },
  full: { position: 'absolute', left: 0, top: 0 },
});
