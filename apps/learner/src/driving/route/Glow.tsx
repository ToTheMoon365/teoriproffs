// The light blue of the door as a light over the top of a page (EP-024). It
// melts into the page and has no edge and no frame (the PO, 2026-12-28).
import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { partColours } from '../../home/parts';

const { tint, pill } = partColours.drive;
/** Its colour down the page, and how strong it is. The steps are so soft that one sees none of them. */
const falls = [
  [0, tint, 0.55],
  [0.16, tint, 0.9],
  [0.38, pill, 1],
  [0.56, pill, 0.86],
  [0.7, pill, 0.56],
  [0.82, pill, 0.27],
  [0.92, pill, 0.08],
  [1, pill, 0],
] as const;

export function Glow({ width, height }: { width: number; height: number }) {
  const id = `glow${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
  return (
    <Animated.View
      entering={FadeIn.duration(420)}
      style={[styles.glow, { width, height }]}
      pointerEvents="none"
    >
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {falls.map(([at, colour, strong]) => (
              <Stop key={at} offset={at} stopColor={colour} stopOpacity={strong} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
  },
});
