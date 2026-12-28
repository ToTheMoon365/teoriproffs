// The way of a drive as a small picture (EP-024), by which one knows it again
// in the list.
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useFit } from '../../design/fit';
import { mixColours, partColours } from '../../home/parts';
import type { Drive } from '../record/drives';

const look = partColours.drive;
/** The side of the picture, in dp, and how much of it is air on each side, in hundredths. */
const size = 68;
const air = 22;

export function SmallRoute({ shape }: { shape: Drive['shape'] }) {
  const fit = useFit();
  return (
    <View
      style={[styles.ground, { width: size * fit, height: size * fit, borderRadius: 20 * fit }]}
    >
      <WayOf shape={shape} />
    </View>
  );
}

/** The way on the light blue of the door, as wide as this in hundredths. It fills the view that it lies in. */
export function WayOf({ shape, wide = 5 }: { shape: Drive['shape']; wide?: number }) {
  const line = softly(shape.map(([x, y]) => [inside(x), inside(y)] as const));
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
      <Defs>
        <LinearGradient id="way" x1="0.3" y1="0" x2="0.7" y2="1">
          <Stop offset="0" stopColor={mixColours(look.tint, '#ffffff', 0.3)} />
          <Stop offset="1" stopColor={look.pill} />
        </LinearGradient>
      </Defs>
      <Rect width={100} height={100} fill="url(#way)" />
      <Path d={line} stroke="#ffffff" strokeWidth={2 * wide + 1} {...round} />
      <Path d={line} stroke={look.ink} strokeWidth={wide} {...round} />
    </Svg>
  );
}

const round = { strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
type Spot = readonly [x: number, y: number];
const write = ([x, y]: Spot) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const between = (one: Spot, other: Spot): Spot => [
  (one[0] + other[0]) / 2,
  (one[1] + other[1]) / 2,
];
/** A line that rounds its corners. */
function softly(spots: readonly Spot[]): string {
  const [first, last] = [spots[0], spots.at(-1)];
  if (first === undefined || last === undefined) return '';
  const bends = spots.slice(1, -1).map((spot, i) => {
    const next = spots[i + 2] ?? last;
    return `Q${write(spot)} ${write(between(spot, next))}`;
  });
  return `M${write(first)}${bends.join('')}L${write(last)}`;
}
const inside = (part: number) => air + (part * (100 - 2 * air)) / 100;

const styles = StyleSheet.create({
  ground: {
    overflow: 'hidden',
  },
});
