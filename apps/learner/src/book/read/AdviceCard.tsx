// Advice in a chapter (D-230, D-242): in a card of its own with a lamp that lights up as
// one comes to it, so that one always sees what is advice and what a source demands.
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import type { ShownText } from '../../i18n/contentText';

import { type } from './bookType';
import type { Look } from './looks';
import { useArrival, usePage } from './page';

/** How wide the round of the lamp is, and the light round it, in dp. */
const round = 38;
const halo = 54;

export function AdviceCard({ id, text, look }: { id: string; text: ShownText; look: Look }) {
  const { t } = useTranslation();
  const fit = useFit();
  const { put } = usePage();
  const light = useArrival(id, 0.84, 0.72);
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
      onLayout={put(id)}
      style={[
        styles.card,
        {
          gap: 13 * fit,
          marginTop: 22 * fit,
          // The card is a little wider than the words round it, so that its own words are as wide.
          marginHorizontal: -10 * fit,
          paddingVertical: 16 * fit,
          paddingStart: 14 * fit,
          paddingEnd: 16 * fit,
          borderRadius: 24 * fit,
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
        <ContentText language={text.language} style={[type.row, { color: look.text }]}>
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
});
