// A place on the road of S34 (SWR-APP-389): a card that the road goes under,
// with its name and how many of its situations the learner has solved. The
// exercises of the place follow it down the road, and a press opens the page
// of the place (S53).
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, meaningColours, pageMargin, partSizes } from '../design/tokens';
import { whiteTrack } from '../design/WhiteCard';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import type { PlaceGroup } from './situationFacts';

export function PlaceSign({
  group: { place, situations, counts },
  onPress,
}: {
  group: PlaceGroup;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const name = textIn(place.name, language);
  const { solved } = counts;
  const total = situations.length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('simulator.page.placeSpoken', { place: name.text, solved, total })}
      onPress={onPress}
      style={({ pressed }) => [
        styles.sign,
        {
          minHeight: 64 * fit,
          marginHorizontal: (pageMargin - 4) * fit,
          borderRadius: 20 * fit,
          paddingVertical: 11 * fit,
          paddingStart: 18 * fit,
          paddingEnd: 14 * fit,
          gap: 14 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={`place-${place.id}`}
    >
      <View style={styles.words}>
        <View style={styles.top}>
          <ContentText language={name.language} style={styles.name}>
            {name.text}
          </ContentText>
          <AppText style={styles.figure}>
            {t('practice.page.ofCount', { done: solved, total })}
          </AppText>
        </View>
        <View
          style={[styles.track, { height: 8 * fit, borderRadius: 4 * fit, marginTop: 6 * fit }]}
        >
          <View
            style={[
              styles.fill,
              { width: `${String(Math.round((100 * solved) / total))}%`, borderRadius: 4 * fit },
            ]}
            testID={`place-${place.id}-solved`}
          />
        </View>
      </View>
      <Icon icon={ChevronRight} directional colour={partColours.sim.ink} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sign: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.1)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  name: {
    flexShrink: 1,
    fontSize: partSizes.lesson,
    lineHeight: 24,
    fontWeight: '600',
  },
  figure: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  track: {
    overflow: 'hidden',
    backgroundColor: whiteTrack,
  },
  fill: {
    height: '100%',
    backgroundColor: meaningColours.good.mark,
  },
});
