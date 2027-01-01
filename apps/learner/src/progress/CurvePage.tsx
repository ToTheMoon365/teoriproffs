// Din utveckling behind its card on Framsteg (SWR-APP-288, C59, WP-258): how
// much the likely score has changed, the score from the first picture to today
// against the pass mark, and the learner's exams, which stand on the curve as
// rings. It ends today and never shows what may come (D-167).
import type { InstalledRelease, SubmittedExam } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { dateOf, dayAndMonth, daysUntil, shortDayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, meaningColours } from '../design/tokens';
import { examMinutes, examsOf } from '../exam/exams';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { Drawn } from '../part/Drawn';
import { PassRing } from '../part/PassRing';
import { ScrollPage } from '../part/ScrollPage';
import { SoftRow, softWhite } from '../part/SoftRow';
import { useFresh } from '../part/useFresh';
import { CalendarDrawing } from '../plan/CalendarDrawing';
import { DayLeaf } from '../plan/DayLeaf';
import { useStore } from '../store/StoreProvider';

import { CurveChart } from './CurveChart';
import { progressLook as look } from './progressLook';
import type { Development } from './progressPage';
import { useProgress } from './useProgress';

export function CurvePage({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const fit = useFit();
  const db = useStore();
  const { development, standing } = useProgress(release);
  const packageId = release.package;
  const exams = useFresh(useCallback(() => examsOf(db, packageId, false), [db, packageId]));
  const { passMark, scored } = release.definition.examFormat;
  return (
    <ScrollPage
      look={look}
      under="/progress"
      title={t('progress.development.title')}
      line={standing.kind === 'score' ? t('home.first.range', standing) : t('progress.stage.what')}
      testID="progress-curve-page"
    >
      {(room) => (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={room}>
          {development === undefined ? (
            <AppText style={styles.since}>{t('progress.stage.later.curve')}</AppText>
          ) : (
            <>
              <Gain development={development} />
              <Curve development={development} passMark={passMark} scored={scored} />
            </>
          )}
          <RealTestRow />
          {exams.length === 0 ? null : (
            <AppText
              accessibilityRole="header"
              style={[styles.head, { marginTop: 24 * fit, marginBottom: 10 * fit }]}
            >
              {t('exam.page.exams')}
            </AppText>
          )}
          <View style={{ gap: 10 * fit }}>
            {exams.map((exam) => (
              <ExamRow key={exam.id} exam={exam} />
            ))}
          </View>
        </ScrollView>
      )}
    </ScrollPage>
  );
}

/** How much the likely score has changed and since when, as one large figure, or the score itself while nothing has changed. */
function Gain({ development: { change, points } }: { development: Development }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const score = change?.score ?? 0;
  const day =
    change === undefined || change.since === 'window'
      ? undefined
      : dayAndMonth(change.since.day, language);
  return (
    <View accessible testID="progress-gain">
      <AppText style={[styles.gain, score > 0 && styles.more]}>
        {score === 0
          ? t('progress.stage.points', { count: Math.round(points.at(-1)?.score ?? 0) })
          : t(score > 0 ? 'progress.development.up' : 'progress.development.down', {
              count: Math.abs(score),
            })}
      </AppText>
      <AppText style={styles.since}>
        {change === undefined
          ? t('progress.development.grows')
          : score === 0
            ? day === undefined
              ? t('progress.development.sameWindow')
              : t('progress.development.sameDay', { day })
            : day === undefined
              ? t('progress.development.sinceWindow')
              : t('progress.development.sinceDay', { day })}
      </AppText>
    </View>
  );
}

/** The curve on its white ground, with its first day and today under it. Screen readers hear it in one sentence. */
function Curve({
  development,
  passMark,
  scored,
}: {
  development: Development;
  passMark: number;
  scored: number;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const [width, setWidth] = useState(0);
  const { firstDay, points, exams, change } = development;
  const spoken = [
    change === undefined
      ? undefined
      : t('progress.development.spoken', {
          day: dayAndMonth(firstDay, language),
          first: Math.round(points[0]?.score ?? 0),
          last: Math.round(points.at(-1)?.score ?? 0),
        }),
    exams.length === 0
      ? undefined
      : t('progress.development.exams', {
          scores: exams.map(({ score }) => String(Math.round(score))).join(', '),
        }),
  ].filter((text) => text !== undefined);
  return (
    <View
      accessible={spoken.length > 0}
      accessibilityLabel={spoken.length > 0 ? spoken.join(' ') : undefined}
      style={[
        styles.card,
        {
          marginTop: 18 * fit,
          borderRadius: 24 * fit,
          paddingHorizontal: 14 * fit,
          paddingTop: 12 * fit,
          paddingBottom: 12 * fit,
        },
      ]}
      testID="progress-curve-chart"
    >
      <View
        onLayout={({ nativeEvent: { layout } }) => {
          setWidth(layout.width);
        }}
      >
        {width === 0 ? null : (
          <CurveChart development={development} passMark={passMark} scored={scored} width={width} />
        )}
        <View style={[styles.days, { paddingTop: 7 * fit }]}>
          <AppText style={styles.day}>
            {change === undefined ? t('plan.week.today') : shortDayAndMonth(firstDay, language)}
          </AppText>
          {change === undefined ? null : (
            <AppText style={styles.day}>{t('plan.week.today')}</AppText>
          )}
        </View>
      </View>
    </View>
  );
}

/** An exam that the learner has taken, which opens its result. */
function ExamRow({ exam }: { exam: SubmittedExam }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { id, correctScored: correct, scored, passMark, passed } = exam;
  const day = dayAndMonth(dateOf(new Date(exam.submittedAt)), language);
  const minutes = t('exam.minutes', { count: examMinutes(exam) });
  const outcome = t(passed ? 'exam.passed' : 'exam.failed');
  return (
    <SoftRow
      look={look}
      art={
        <PassRing
          size={50 * fit}
          thick={4.6 * fit}
          share={correct / scored}
          pass={passMark / scored}
          look={look}
        >
          <Drawn size={17 * fit} colour={(passed ? meaningColours.good : meaningColours.gap).ink}>
            {String(correct)}
          </Drawn>
        </PassRing>
      }
      title={day}
      line={`${outcome}, ${minutes}`}
      spoken={t('exam.page.examSpoken', { day, outcome, correct, scored, minutes })}
      onPress={() => {
        router.push({ pathname: '/exam/result', params: { id } });
      }}
      testID={`progress-exam-${id}`}
    />
  );
}

/**
 * Ditt riktiga prov: the way to tell how the real test went, from its planned
 * day on. A learner without a planned day may have taken it, so the row is there
 * for them too (SWR-APP-294).
 */
function RealTestRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const { test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  const days = test === '' ? undefined : daysUntil(test);
  if (days !== undefined && days > 0) return null;
  return (
    <View style={{ marginTop: 14 * fit }}>
      <SoftRow
        look={look}
        art={
          test === '' ? (
            <View style={[styles.calendar, { borderRadius: 13 * fit }]}>
              <CalendarDrawing size={50 * fit} colours={look} />
            </View>
          ) : (
            <DayLeaf day={test} size={50 * fit} colours={look} />
          )
        }
        title={t('exam.page.realTest')}
        line={t(days === 0 ? 'exam.page.testToday' : 'exam.page.testAfter')}
        onPress={() => {
          router.push('/result-report');
        }}
        testID="progress-real-test"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  gain: {
    fontSize: 38,
    lineHeight: 46,
    fontWeight: '600',
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  more: { color: meaningColours.good.ink },
  since: { color: colours.mutedText, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  card: { backgroundColor: softWhite },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { color: colours.mutedText, fontSize: 13.5, lineHeight: 18 },
  head: { color: look.ink, fontSize: 16, lineHeight: 22, fontWeight: '600' },
  calendar: { overflow: 'hidden' },
});
