// The light blue of the door over the top of a page (EP-024). It goes from a
// deeper tone where the line begins to a light one where it ends, and it melts
// into the page without an edge or a frame, also under the bar, which has the
// colour of the page from the beginning (the PO, 2026-12-28 and 29).
import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Mask, Rect, Stop } from 'react-native-svg';

import { useFit } from '../../design/fit';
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
/** How strong it is from the top of the page downwards. The steps are so soft that one sees none of them. */
const falls = [
  [0.34, 1],
  [0.48, 0.9],
  [0.62, 0.64],
  [0.75, 0.34],
  [0.87, 0.11],
  [1, 0],
] as const;

/** So far under the bar it has come to its full strength, in dp. */
const rises = 64;

export function Glow({
  bar,
  width,
  height,
}: {
  /** How high the bar over the page is, in dp of the phone. */
  bar: number;
  width: number;
  height: number;
}) {
  const fit = useFit();
  const id = `glow${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
  const [begins, ends] = useLanguage().direction === 'rtl' ? [1, 0] : [0, 1];
  return (
    <Animated.View
      entering={FadeIn.duration(420)}
      style={[styles.glow, { width, height }]}
      pointerEvents="none"
    >
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={`${id}t`} x1={begins} y1={0} x2={ends} y2={0}>
            {tones.map(([where, tone]) => (
              <Stop key={where} offset={where} stopColor={tone} />
            ))}
          </LinearGradient>
          <LinearGradient id={`${id}f`} x1={0} y1={0} x2={0} y2={1}>
            {[
              [bar / height, 0] as const,
              [(bar + 0.5 * rises * fit) / height, 0.62] as const,
              [(bar + rises * fit) / height, 1] as const,
              ...falls,
            ].map(([where, much]) => (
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
    top: 0,
    alignSelf: 'center',
  },
});
