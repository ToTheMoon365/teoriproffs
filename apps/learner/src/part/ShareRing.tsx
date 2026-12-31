import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { bookColours } from '../book/bookColours';
import { useFit } from '../design/fit';

/** How large the ring is, in dp at a fit of 1. */
export const ringSize = 36;

/**
 * The ring round the arrow of a row on the sheet of a part's page (PartPage),
 * which fills with how much of the row the learner can, from 0 to 1, in the
 * green of progress. The words of the row say the same.
 */
export function ShareRing({ share, children }: { share: number; children: ReactNode }) {
  const fit = useFit();
  const centre = ringSize / 2;
  const radius = centre - 2;
  const length = 2 * Math.PI * radius;
  return (
    <View style={[styles.middle, { width: ringSize * fit, height: ringSize * fit }]}>
      <Svg
        width={ringSize * fit}
        height={ringSize * fit}
        viewBox={`0 0 ${String(ringSize)} ${String(ringSize)}`}
        style={StyleSheet.absoluteFill}
      >
        <Circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke={bookColours.ringTrack}
          strokeWidth={3}
        />
        {share > 0 ? (
          <Circle
            cx={centre}
            cy={centre}
            r={radius}
            fill="none"
            stroke={bookColours.ring}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={[length, length]}
            strokeDashoffset={length * (1 - share)}
            transform={`rotate(-90 ${String(centre)} ${String(centre)})`}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  middle: { alignItems: 'center', justifyContent: 'center' },
});
