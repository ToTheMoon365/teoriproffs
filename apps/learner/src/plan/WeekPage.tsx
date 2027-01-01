// Din vecka behind its card on Din plan (C39, SWR-APP-198 to SWR-APP-200,
// WP-258): the time of the seven days as one large number, a bar for each day,
// and where the time went. The arrows beside the dates step seven days back to
// the week of the first day of study, and forward to the last seven days.
import type { StudyPart } from '@teoriproffs/core';
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useRouter, type Href } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { useOffer } from '../access/useAccess';
import { dayAndMonth, dayNumbers } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { planColours, type PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { ScrollPage } from '../part/ScrollPage';
import { softWhite } from '../part/SoftRow';
import { useFresh } from '../part/useFresh';
import { flyingThings } from '../signpost/pictures';
import { useStore } from '../store/StoreProvider';

import { dayOfNumber, planOfToday } from './planFacts';
import { weekOf, type Week } from './week';
import { WeekChart } from './WeekChart';
import { doorOf, nameKeys, useShownTime, useSpokenTime } from './weekWords';

/** The page of each part, which its row opens. */
const pages = {
  theory: '/book',
  signs: '/signs',
  practice: '/practice',
  exam: '/exam',
  simulator: '/simulator',
} as const satisfies Record<StudyPart, Href>;

export function WeekPage({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const db = useStore();
  const offer = useOffer();
  const packageId = release.package;
  const facts = useFresh(
    useCallback(
      () => planOfToday(db, release, learnerAnswers.get(), new Date(), offer),
      [db, release, offer],
    ),
  );
  const [weeksBack, setWeeksBack] = useState(0);
  const today = facts?.today ?? 0;
  const week = useFresh(
    useCallback(() => weekOf(db, packageId, today, weeksBack), [db, packageId, today, weeksBack]),
  );
  const look = planColours(facts?.share ?? 0);
  const spoken = useSpokenTime();
  const [fromDay, toDay] = [dayOfNumber(week.from), dayOfNumber(week.to)];
  const range =
    fromDay.slice(0, 7) === toDay.slice(0, 7)
      ? t('plan.week.datesInMonth', {
          from: dayNumbers(language)(fromDay),
          to: dayAndMonth(toDay, language),
        })
      : t('plan.week.dates', {
          from: dayAndMonth(fromDay, language),
          to: dayAndMonth(toDay, language),
        });
  const studied = week.total > 0;
  return (
    <ScrollPage
      look={look}
      under="/plan"
      title={t('plan.week.title')}
      line={studied ? t('plan.page.mean', { minutes: week.mean }) : t('plan.page.noStudy')}
      testID="plan-week"
    >
      {(room) => (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={room}>
          <View
            accessible
            accessibilityLabel={`${spoken(week.total)}, ${range}`}
            testID="plan-week-total"
          >
            <BigTime minutes={week.total} />
          </View>
          <View style={[styles.dates, { marginTop: 2 * fit }]}>
            <Arrow
              kind="back"
              enabled={week.back}
              look={look}
              onPress={() => {
                setWeeksBack(weeksBack + 1);
              }}
            />
            <AppText style={styles.range} testID="plan-week-range">
              {range}
            </AppText>
            <Arrow
              kind="forward"
              enabled={week.forward}
              look={look}
              onPress={() => {
                setWeeksBack(Math.max(0, weeksBack - 1));
              }}
            />
          </View>
          <View
            style={[
              styles.card,
              {
                marginTop: 12 * fit,
                borderRadius: 24 * fit,
                paddingHorizontal: 16 * fit,
                paddingBottom: 14 * fit,
              },
            ]}
          >
            <WeekChart
              week={week}
              goal={facts?.testDay === today ? undefined : facts?.plan.goal.minutes}
              today={today}
              goalColour={look.ink}
            />
          </View>
          {studied ? (
            <Parts week={week} look={look} />
          ) : (
            <AppText style={[styles.empty, { marginTop: 18 * fit }]}>
              {t('plan.week.empty')}
            </AppText>
          )}
        </ScrollView>
      )}
    </ScrollPage>
  );
}

/** Where the time went (SWR-APP-199), the most first. Each row opens its part. */
function Parts({ week, look }: { week: Week; look: PartColours }) {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const [shown, spoken] = [useShownTime(), useSpokenTime()];
  return (
    <View
      style={[
        styles.card,
        { marginTop: 14 * fit, borderRadius: 24 * fit, paddingVertical: 4 * fit },
      ]}
    >
      {week.byPart.map(({ part, minutes }, index) => (
        <Pressable
          key={part}
          accessibilityRole="button"
          accessibilityLabel={`${t(nameKeys[part])}, ${spoken(minutes)}`}
          onPress={() => {
            router.push(pages[part]);
          }}
          style={({ pressed }) => [
            styles.part,
            { minHeight: 58 * fit, gap: 14 * fit, paddingHorizontal: 16 * fit },
            pressed && styles.pressed,
          ]}
          testID={`plan-week-${part}`}
        >
          {index === 0 ? null : <View style={[styles.line, { start: 70 * fit, end: 0 }]} />}
          <Image
            source={flyingThings[doorOf[part]]}
            fadeDuration={0}
            resizeMode="contain"
            style={{ width: 40 * fit, height: 40 * fit }}
          />
          <AppText style={styles.name}>{t(nameKeys[part])}</AppText>
          <AppText style={styles.minutes}>{shown(minutes)}</AppText>
          <Icon icon={ChevronRight} directional colour={look.line} size={19} />
        </Pressable>
      ))}
    </View>
  );
}

/** The time of the seven days as one large number, its units small beside it, such as 2 h 47 min. */
function BigTime({ minutes }: { minutes: number }) {
  const { t } = useTranslation();
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const unit = (key: 'plan.week.hourUnit' | 'plan.week.minuteUnit') => (
    <AppText style={styles.unit}>{`\u2009${t(key)}`}</AppText>
  );
  return (
    <AppText style={styles.total} testID="plan-week-time">
      {hours > 0 ? (
        <>
          <AppText style={styles.digits}>{String(hours)}</AppText>
          {unit('plan.week.hourUnit')}
        </>
      ) : null}
      {hours > 0 && rest > 0 ? ' ' : null}
      {hours === 0 || rest > 0 ? (
        <>
          <AppText style={styles.digits}>{String(rest)}</AppText>
          {unit('plan.week.minuteUnit')}
        </>
      ) : null}
    </AppText>
  );
}

/** An arrow that steps seven days back or forward, off at the end of the way. */
function Arrow({
  kind,
  enabled,
  look,
  onPress,
}: {
  kind: 'back' | 'forward';
  enabled: boolean;
  look: PartColours;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(kind === 'back' ? 'plan.week.back' : 'plan.week.forward')}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.arrow,
        { width: 44 * fit, height: 44 * fit, borderRadius: 22 * fit },
        pressed && styles.pressed,
        !enabled && styles.off,
      ]}
      testID={`plan-week-${kind}`}
    >
      <Icon
        icon={kind === 'back' ? ChevronLeft : ChevronRight}
        directional
        colour={look.ink}
        size={22}
        strokeWidth={2.4}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dates: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  range: { color: colours.mutedText, fontSize: 16, lineHeight: 22, textAlign: 'center' },
  arrow: { alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: 'rgba(255, 255, 255, 0.7)' },
  off: { opacity: 0.25 },
  card: { backgroundColor: softWhite, overflow: 'hidden' },
  part: { flexDirection: 'row', alignItems: 'center' },
  line: { position: 'absolute', top: 0, height: 1, backgroundColor: 'rgba(30, 42, 59, 0.07)' },
  name: { flex: 1, fontSize: 16, lineHeight: 22 },
  minutes: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  total: { fontSize: 46, lineHeight: 54, textAlign: 'center' },
  digits: { fontSize: 46, lineHeight: 54, fontWeight: '600', letterSpacing: -0.8 },
  unit: { color: colours.mutedText, fontSize: 20, lineHeight: 54, fontWeight: '600' },
  empty: { color: colours.mutedText, fontSize: 16, lineHeight: 23, textAlign: 'center' },
});
