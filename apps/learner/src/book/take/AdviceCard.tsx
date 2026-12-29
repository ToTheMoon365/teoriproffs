// Advice in a lesson (D-230, D-242): in a card of its own with a lamp that lights up as
// one comes to it, so that one always sees what is advice and what is law. The law and
// its section never stand in the card.
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import type { ShownText } from '../../i18n/contentText';

import type { TakeLook } from './takeColours';

/** How wide the round of the lamp is, and the light round it, in dp. */
const round = 38;
const halo = 54;
/** When the lamp lights up after one has come to the step, and for how long it does, in milliseconds. */
const lights = { after: 420, lasts: 480 } as const;

export function AdviceCard({
  text,
  look,
  isLit,
}: {
  text: ShownText;
  look: TakeLook;
  /** Whether one has come to it. */
  isLit: boolean;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const still = useReducedMotion();
  const [light] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    if (still) {
      light.setValue(1);
      return undefined;
    }
    const goes = Animated.timing(light, {
      toValue: isLit ? 1 : 0,
      delay: isLit ? lights.after : 0,
      duration: lights.lasts,
      useNativeDriver: true,
    });
    goes.start();
    return () => {
      goes.stop();
    };
  }, [light, isLit, still]);
  const { ground, label, off, on, glow, sign } = look.advice;
  const disc = (size: number, colour: string) => ({
    width: size * fit,
    height: size * fit,
    borderRadius: (size / 2) * fit,
    backgroundColor: colour,
    margin: ((round - size) / 2) * fit,
  });
  return (
    <View
      style={[
        styles.card,
        {
          gap: 13 * fit,
          marginTop: 12 * fit,
          // The card is a little wider than the words round it, so that its own words are as wide.
          marginHorizontal: -10 * fit,
          paddingVertical: 14 * fit,
          paddingStart: 14 * fit,
          paddingEnd: 16 * fit,
          borderRadius: 22 * fit,
          backgroundColor: ground,
        },
      ]}
      testID="advice-card"
    >
      <View style={{ width: round * fit, height: round * fit }}>
        <View style={[styles.under, disc(round, off)]} />
        <Animated.View style={[styles.under, disc(halo, glow), { opacity: light }]} />
        <Animated.View style={[styles.under, disc(round, on), { opacity: light }]} />
        <View style={[styles.under, styles.sign, { width: round * fit, height: round * fit }]}>
          <Icon icon={Lightbulb} colour={sign} size={21} />
        </View>
      </View>
      <View style={styles.words}>
        <AppText style={[styles.label, { color: label }]}>{t('book.advice')}</AppText>
        <ContentText language={text.language} style={[styles.text, { color: look.text }]}>
          {text.text}
        </ContentText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  under: {
    position: 'absolute',
    top: 0,
    start: 0,
  },
  sign: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: {
    flex: 1,
  },
  label: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  text: {
    fontSize: 18,
    lineHeight: 26,
    marginTop: 1,
  },
});
