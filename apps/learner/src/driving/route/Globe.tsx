// A drive on a round map (EP-024), as the phone keeps it: large in front on the
// door of Övningskörning, and small on the card of the drive. Until a web part
// has drawn the map (DrawsMaps.tsx), and where the app has none, the way of the
// drive stands there alone.
import { useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useFit } from '../../design/fit';
import { colours } from '../../design/tokens';
import type { Drive } from '../record/drives';

import { keptMap } from './keptMaps';
import type { Result } from './results';
import { WayOf } from './SmallRoute';

/** The two maps of a drive: the white edge, in dp at a fit of 1, and how wide the way is that stands there alone, in hundredths. */
const looks = {
  round: { edge: 7, way: 2.6 },
  small: { edge: 3, way: 5.4 },
} as const;
export type RoundPlace = keyof typeof looks;

/** How wide a small map is, in dp at a fit of 1. */
export const smallWide = 72;

interface GlobeProps {
  drive: Pick<Drive, 'id' | 'shape'>;
  result: Result | undefined;
  /** The map, when it has been drawn just now. */
  drawn: string | undefined;
  place: RoundPlace;
  /** How wide the map is, in dp. */
  side: number;
}

export function Globe({ drive: { id, shape }, result, drawn, place, side }: GlobeProps) {
  const fit = useFit();
  const { edge, way } = looks[place];
  const kept = useMemo(
    () => keptMap(id, place, result, { width: side, height: side }),
    [id, place, result, side],
  );
  return (
    <View
      style={[
        styles.edge,
        { margin: -edge * fit, padding: edge * fit, borderRadius: side / 2 + edge * fit },
      ]}
    >
      <View style={[styles.map, { width: side, height: side, borderRadius: side / 2 }]}>
        {kept === undefined ? <WayOf shape={shape} wide={way} /> : null}
        {kept !== undefined ? (
          <Image source={{ uri: kept }} style={StyleSheet.absoluteFill} fadeDuration={0} />
        ) : drawn !== undefined ? (
          <Animated.View entering={FadeIn.duration(320)} style={StyleSheet.absoluteFill}>
            <Image source={{ uri: drawn }} style={styles.fills} fadeDuration={0} />
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { backgroundColor: colours.surface },
  map: { overflow: 'hidden' },
  fills: { flex: 1 },
});
