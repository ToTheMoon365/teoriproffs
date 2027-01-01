// S48, a test area in its popup over Framsteg (SWR-APP-289, SWR-APP-290,
// D-200, WP-258): its share against the pass mark, how much that has changed
// and how many of its questions the learner has answered, and the moments
// behind its mistakes with the way to their lessons. The button practises it.
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';

import type { BookMoment } from '../book/book';
import { MissedMomentRow } from '../book/MissedMomentRow';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { meaningColours } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';
import { areaNameIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { thingRoom } from '../part/PartThing';
import { Popup, PopupText } from '../part/Popup';
import { softWhite } from '../part/SoftRow';
import { areaThing } from '../practice/things';

import type { AreaMistakes, ProgressArea } from './progressFacts';
import { progressLook as look } from './progressLook';
import type { Since } from './progressPage';
import { useChangeWords } from './stage/standings';

export function AreaSheet({
  area,
  mistakes,
  open,
  release,
  pass,
  since,
  onPractise,
  onMoment,
  onClose,
}: {
  /** What the popup shows, which stays while it goes out. */
  area: ProgressArea;
  mistakes: AreaMistakes;
  open: boolean;
  release: InstalledRelease;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
  /** Since when the page counts a change, or undefined on the first day. */
  since: Since | undefined;
  onPractise: () => void;
  onMoment: (item: BookMoment) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const changeOf = useChangeWords();
  const { id, share = 0, answered, questions } = area;
  const name = areaNameIn(release.definition.testAreas, id, language).text;
  const { ink } = share >= pass ? meaningColours.good : meaningColours.gap;
  return (
    <Popup
      open={open}
      onClose={onClose}
      look={look}
      thing={
        <Image
          source={areaThing(id).large}
          fadeDuration={0}
          resizeMode="contain"
          style={{ width: thingRoom * fit, height: thingRoom * fit }}
        />
      }
      title={name}
      action={{
        label: t('practice.page.practiseArea', { area: name }),
        onPress: onPractise,
        testID: 'progress-area-practise',
      }}
      quiet={{ label: t('progress.area.close'), onPress: onClose, testID: 'progress-area-close' }}
      testID="progress-area-sheet"
    >
      <AppText
        style={[styles.share, { color: ink, marginTop: 2 * fit }]}
        testID="progress-area-share"
      >
        {t('progress.stage.share', {
          percent: Math.round(100 * share),
          pass: Math.round(100 * pass),
        })}
      </AppText>
      <PopupText testID="progress-area-facts">
        {`${changeOf(area, since)}\n${t('progress.stage.answered', { answered, questions })}`}
      </PopupText>
      {mistakes.moments.length > 0 ? (
        <View
          style={[
            styles.behind,
            {
              marginTop: 16 * fit,
              borderRadius: 20 * fit,
              paddingTop: 12 * fit,
              paddingBottom: 4 * fit,
            },
          ]}
          testID="progress-behind"
        >
          <AppText
            accessibilityRole="header"
            style={[styles.head, { color: look.ink, marginHorizontal: 16 * fit }]}
          >
            {t('progress.area.behind')}
          </AppText>
          {mistakes.moments.map(({ item, missed }, index) => (
            <MissedMomentRow
              key={item.moment.id}
              item={item}
              missed={missed}
              ink={look.ink}
              first={index === 0}
              onPress={() => {
                onMoment(item);
              }}
            />
          ))}
        </View>
      ) : mistakes.count === 0 ? (
        <View
          style={[styles.none, { gap: 10 * fit, marginTop: 14 * fit }]}
          testID="progress-behind"
        >
          <VerdictMark passed size={22} />
          <AppText style={styles.noneText}>{t('progress.area.noMistakes')}</AppText>
        </View>
      ) : null}
    </Popup>
  );
}

const styles = StyleSheet.create({
  share: { fontSize: 17, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
  behind: { overflow: 'hidden', backgroundColor: softWhite },
  head: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  none: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  noneText: { flexShrink: 1, lineHeight: 22, fontWeight: '600' },
});
