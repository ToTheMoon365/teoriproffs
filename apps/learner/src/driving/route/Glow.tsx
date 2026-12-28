// The light blue of the door over the top of a page and at its foot (EP-024). It
// goes from a deeper tone where the line begins to a light one where it ends,
// and it melts into the page without an edge or a frame (the PO, 2026-12-28).
import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Mask, Rect, Stop } from 'react-native-svg';

import { mixColours, partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';

const { tint, pill, line } = partColours.drive;
/** Its tones from the beginning of the line to the end. */
const tones = [
  [0, mixColours(pill, line, 0.44)],
  [0.34, mixColours(pill, line, 0.18)],
  [0.7, mixColours(pill, tint, 0.5)],
  [1, mixColours(tint, '#ffffff', 0.2)],
] as const;
/** How strong it is from the side of the page that it stands at. The steps are so soft that one sees none of them. */
const falls = [
  [0, 1],
  [0.34, 1],
  [0.48, 0.9],
  [0.62, 0.64],
  [0.75, 0.34],
  [0.87, 0.11],
  [1, 0],
] as const;

export function Glow({ at, width, height }: { at: 'top' | 'foot'; width: number; height: number }) {
  const id = `glow${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
  const [begins, ends] = useLanguage().direction === 'rtl' ? [1, 0] : [0, 1];
  const [strong, gone] = at === 'top' ? [0, 1] : [1, 0];
  return (
    <Animated.View
      entering={FadeIn.duration(420)}
      style={[styles.glow, styles[at], { width, height }]}
      pointerEvents="none"
    >
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={`${id}t`} x1={begins} y1={0} x2={ends} y2={0}>
            {tones.map(([where, tone]) => (
              <Stop key={where} offset={where} stopColor={tone} />
            ))}
          </LinearGradient>
          <LinearGradient id={`${id}f`} x1={0} y1={strong} x2={0} y2={gone}>
            {falls.map(([where, much]) => (
              <Stop key={where} offset={where} stopColor="#ffffff" stopOpacity={much} />
            ))}
          </LinearGradient>
          <Mask id={`${id}m`}>
            <Rect width={width} height={height} fill={`url(#${id}f)`} />
          </Mask>
        </Defs>
        <Rect width={width} height={height} fill={`url(#${id}t)`} mask={`url(#${id}m)`} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    alignSelf: 'center',
  },
  top: {
    top: 0,
  },
  foot: {
    bottom: 0,
  },
});
