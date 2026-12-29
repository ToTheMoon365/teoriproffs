// How far one has come in a lesson (D-242): a short line for each part, which fills
// step by step, beside the way back.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useFit } from '../../design/fit';
import { useLanguage } from '../../i18n/LanguageProvider';

import type { TakeLook } from './takeColours';

export function TakeLine({
  parts,
  part,
  place,
  step,
  steps,
  look,
}: {
  /** How many steps each part has. */
  parts: readonly number[];
  /** The part that one is in, and how many of its steps one has come to. */
  part: number;
  place: number;
  step: number;
  steps: number;
  look: TakeLook;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={[styles.line, { gap: 5 * fit }]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('book.stepOf', { step: step + 1, of: steps })}
      accessibilityValue={{ min: 1, max: steps, now: step + 1 }}
      testID="take-line"
    >
      {parts.map((count, i) => (
        <Part
          // The parts of a lesson never change places.
          key={i}
          share={i < part ? 1 : i > part ? 0 : place / count}
          look={look}
          high={4 * fit}
        />
      ))}
    </View>
  );
}

function Part({ share, look, high }: { share: number; look: TakeLook; high: number }) {
  const still = useReducedMotion();
  const { direction } = useLanguage();
  const [filled] = useState(() => new Animated.Value(share));
  useEffect(() => {
    Animated.timing(filled, {
      toValue: share,
      duration: still ? 0 : 520,
      easing: (time) => 1 - (1 - time) ** 3,
      useNativeDriver: true,
    }).start();
  }, [filled, share, still]);
  return (
    <View
      style={[styles.part, { height: high, borderRadius: high / 2, backgroundColor: look.track }]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            borderRadius: high / 2,
            backgroundColor: look.fill,
            transformOrigin: direction === 'rtl' ? 'right' : 'left',
            transform: [{ scaleX: filled }],
          },
        ]}
      />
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
    ...StyleSheet.absoluteFill,
  },
});
