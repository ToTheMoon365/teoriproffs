// The places of the simulator on S34 (SWR-APP-389, D-218): each with a picture
// from above, its name and how many of its situations the learner has solved,
// as the groups of Vägmärken stand on S18. Last come the names of the places
// that are still to come (SWR-APP-390).
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, meaningColours } from '../design/tokens';
import { Hairline, RowGround, WhiteCard, whiteTrack } from '../design/WhiteCard';
import { partColours } from '../home/parts';
import { inSentence, textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import type { PlaceGroup, SituationFacts } from './situationFacts';
import { SituationPicture } from './SituationPicture';

/** The most places to come that the page names, which keeps them on one line. */
const mostToCome = 3;

export function PlaceRows({
  facts: { all, places, coming },
  onOpen,
}: {
  facts: Pick<SituationFacts, 'all' | 'places' | 'coming'>;
  onOpen: (place: PlaceGroup) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const solved = places.reduce((sum, { counts }) => sum + counts.solved, 0);
  const total = all.length;
  const names = coming.slice(0, mostToCome).map(({ name }) => inSentence(textIn(name, language)));
  return (
    <WhiteCard
      title={t('simulator.page.places')}
      end={
        <AppText
          accessibilityLabel={t('simulator.page.solvedSpoken', { solved, total })}
          style={styles.figure}
          testID="places-solved"
        >
          {t('practice.page.ofCount', { done: solved, total })}
        </AppText>
      }
      testID="simulator-places"
    >
      {places.map((place, index) => (
        <Fragment key={place.place.id}>
          {index === 0 ? null : <Hairline start={82} />}
          <PlaceRow
            place={place}
            onPress={() => {
              onOpen(place);
            }}
          />
        </Fragment>
      ))}
      {names.length === 0 ? null : (
        <>
          <Hairline start={14} />
          <AppText
            style={[
              styles.coming,
              { paddingHorizontal: 16 * fit, paddingTop: 13 * fit, paddingBottom: 10 * fit },
            ]}
            testID="places-coming"
          >
            {t('simulator.page.soon', { places: listed(names, t('simulator.and')) })}
          </AppText>
        </>
      )}
    </WhiteCard>
  );
}

/** Names in a row, such as rondeller, stadskörning och landsväg. */
function listed(names: readonly string[], and: string): string {
  const last = names.at(-1) ?? '';
  return names.length < 2 ? last : `${names.slice(0, -1).join(', ')} ${and} ${last}`;
}

function PlaceRow({
  place: { place, situations, counts },
  onPress,
}: {
  place: PlaceGroup;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const name = textIn(place.name, language);
  const { solved } = counts;
  const total = situations.length;
  const size = 56 * fit;
  const [face] = situations;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('simulator.page.placeSpoken', { place: name.text, solved, total })}
      onPress={onPress}
      style={[
        styles.row,
        {
          minHeight: 77 * fit,
          paddingVertical: 10 * fit,
          paddingStart: 12 * fit,
          paddingEnd: 14 * fit,
          gap: 14 * fit,
        },
      ]}
      testID={`place-${place.id}`}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          {face === undefined ? null : (
            <SituationPicture
              situation={face}
              style={{ width: size, height: size, borderRadius: 15 * fit }}
            />
          )}
          <View style={styles.text}>
            <ContentText language={name.language} style={styles.name}>
              {name.text}
            </ContentText>
            <View style={[styles.meter, { gap: 12 * fit, marginTop: 3 * fit }]}>
              <View style={[styles.track, { height: 8 * fit, borderRadius: 4 * fit }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${String(Math.round((100 * solved) / total))}%`,
                      borderRadius: 4 * fit,
                    },
                  ]}
                  testID={`place-${place.id}-solved`}
                />
              </View>
              <AppText style={[styles.figure, { minWidth: 56 * fit }]}>
                {t('practice.page.ofCount', { done: solved, total })}
              </AppText>
            </View>
          </View>
          <Icon icon={ChevronRight} directional colour={partColours.sim.ink} size={20} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  meter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  track: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: whiteTrack,
  },
  fill: {
    height: '100%',
    backgroundColor: meaningColours.good.mark,
  },
  figure: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'right',
  },
  coming: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
