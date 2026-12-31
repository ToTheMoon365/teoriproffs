// How far one has read (D-242): a short line for each part at the top of the page, which
// fills as one scrolls through it.
import { Animated, StyleSheet, View } from 'react-native';

import { useFit } from '../../design/fit';
import { useLanguage } from '../../i18n/LanguageProvider';

import type { Look } from './looks';

/** Where a part begins and ends along the scroll. */
export interface Stretch {
  readonly from: number;
  readonly to: number;
}

export function ReadLine({
  parts,
  scroll,
  look,
}: {
  parts: readonly (Stretch | undefined)[];
  scroll: Animated.Value;
  look: Look;
}) {
  const fit = useFit();
  const { direction } = useLanguage();
  const line = { height: 4 * fit, borderRadius: 2 * fit };
  return (
    <View
      style={[styles.line, { gap: 5 * fit }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="read-line"
    >
      {parts.map((part, i) => (
        // The parts of a chapter never change places.
        <View key={i} style={[styles.part, line, { backgroundColor: look.track }]}>
          {part === undefined ? null : (
            <Animated.View
              style={[
                styles.fill,
                line,
                {
                  backgroundColor: look.fill,
                  transformOrigin: direction === 'rtl' ? 'right' : 'left',
                  transform: [
                    {
                      scaleX: scroll.interpolate({
                        inputRange: [part.from, Math.max(part.to, part.from + 1)],
                        outputRange: [0, 1],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}
            />
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  part: {
    flex: 1,
    overflow: 'hidden',
  },
  fill: {
    flex: 1,
  },
});
