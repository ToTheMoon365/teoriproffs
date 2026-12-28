// The way of a drive as a small picture (EP-024), by which one knows it again
// in the list. A blue ring is where they began, and a green one where they
// arrived, as on the large map.
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useFit } from '../../design/fit';
import type { Drive } from '../record/drives';

import { mapColours } from './mapColours';

/** The side of the picture, in dp, and how much of it is air on each side, in hundredths. */
const size = 52;
const air = 20;

export function SmallRoute({ shape }: { shape: Drive['shape'] }) {
  const fit = useFit();
  const spots = shape.map(([x, y]) => [inside(x), inside(y)] as const);
  const line = spots.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${String(x)} ${String(y)}`).join('');
  const ends = [
    [spots[0], mapColours.way],
    [spots.at(-1), mapColours.end],
  ] as const;
  return (
    <View
      style={[styles.ground, { width: size * fit, height: size * fit, borderRadius: 15 * fit }]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
        <Path d={line} stroke={mapColours.street} strokeWidth={16} {...round} />
        <Path d={line} stroke={mapColours.way} strokeWidth={8} {...round} />
        {ends.map(([spot, colour]) =>
          spot === undefined ? null : (
            <Circle
              key={colour}
              cx={spot[0]}
              cy={spot[1]}
              r={7}
              fill="#ffffff"
              stroke={colour}
              strokeWidth={5}
            />
          ),
        )}
      </Svg>
    </View>
  );
}

const round = { strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const inside = (part: number) => air + (part * (100 - 2 * air)) / 100;

const styles = StyleSheet.create({
  ground: {
    overflow: 'hidden',
    backgroundColor: mapColours.ground,
  },
});
