// Dusk and dawn between the light of the day and the dark of the cabin (D-242).
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { dusk } from './looks';

export function Sky({
  kind,
  width,
  height,
}: {
  kind: 'dusk' | 'dawn';
  width: number;
  height: number;
}) {
  const [from, to] = kind === 'dusk' ? ['0', '1'] : ['1', '0'];
  return (
    <Svg
      width={width}
      height={height}
      style={[styles.sky, kind === 'dusk' ? styles.top : styles.foot]}
    >
      <Defs>
        <LinearGradient id={kind} x1="0" y1={from} x2="0" y2={to}>
          {dusk.map(([at, colour]) => (
            <Stop key={at} offset={at} stopColor={colour} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${kind})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  sky: {
    position: 'absolute',
    left: 0,
  },
  top: {
    top: 0,
  },
  foot: {
    bottom: 0,
  },
});
