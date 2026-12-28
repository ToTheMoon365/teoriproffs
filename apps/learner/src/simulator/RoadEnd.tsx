// The end of the road on S34 (C85, SWR-APP-390): it goes on into soft clouds,
// which part a little as the page scrolls, and under them stand the names of
// the places that are still to come.
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import cloud from '../../assets/simulator/cloud.webp';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import { inSentence, textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import type { SituationFacts } from './situationFacts';

/** The most places to come that the page names. */
const mostToCome = 2;

/** The clouds from the back to the front: how wide each is, how far down and to the right of the middle it begins, in dp, and how much it moves. */
const clouds = [
  { wide: 250, down: 18, right: -190, moves: -46 },
  { wide: 260, down: 34, right: -40, moves: 52 },
  { wide: 320, down: 62, right: -170, moves: -24 },
] as const;

export function RoadEnd({
  coming,
  off,
}: {
  coming: SituationFacts['coming'];
  /** How far from the middle of the screen it is, in screens. */
  off: SharedValue<number>;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const names = coming.slice(0, mostToCome).map(({ name }) => inSentence(textIn(name, language)));
  return (
    <View style={{ paddingTop: 212 * fit, paddingHorizontal: pageMargin * fit }}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.sky}
      >
        {clouds.map((one, index) => (
          <Cloud key={index} {...one} off={off} />
        ))}
      </View>
      <AppText style={styles.coming} testID="places-coming">
        {t('simulator.page.soon', { places: listed(names, t('simulator.and')) })}
      </AppText>
    </View>
  );
}

function Cloud({
  wide,
  down,
  right,
  moves,
  off,
}: (typeof clouds)[number] & { off: SharedValue<number> }) {
  const fit = useFit();
  const drifts = useAnimatedStyle(() => ({ transform: [{ translateX: off.get() * -moves }] }));
  return (
    <Animated.View
      style={[
        styles.cloud,
        { top: down * fit, marginLeft: right * fit, width: wide * fit, height: (wide / 2) * fit },
        drifts,
      ]}
    >
      <Image source={cloud} resizeMode="contain" fadeDuration={0} style={styles.picture} />
    </Animated.View>
  );
}

/** Names in a row, such as rondeller, stadskörning och landsväg. */
function listed(names: readonly string[], and: string): string {
  const last = names.at(-1) ?? '';
  return names.length < 2 ? last : `${names.slice(0, -1).join(', ')} ${and} ${last}`;
}

const styles = StyleSheet.create({
  sky: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  cloud: {
    position: 'absolute',
    left: '50%',
  },
  picture: {
    width: '100%',
    height: '100%',
  },
  coming: {
    color: colours.mutedText,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
