// Dina prov on Prov (S33, WP-258), dealt to the table as the cards of Övning:
// first the day of the real test (SWR-APP-244), then each exam that the learner
// has taken, the newest first, with its score in a ring against the pass mark
// (SWR-APP-242). A tap opens the result. The conversations with the coach about
// exams come last, and in the free version the way to the whole exam.
import type { SubmittedExam } from '@teoriproffs/local-store';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { memo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { dateOf, dayAndMonth } from '../../dates';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { meaningColours, pageMargin } from '../../design/tokens';
import { useLanguage } from '../../i18n/LanguageProvider';
import { Drawn } from '../../part/Drawn';
import { PassRing } from '../../part/PassRing';
import { dealt } from '../../part/rising';
import { SoftRow } from '../../part/SoftRow';
import { sizes, tableOf, type TablePlace } from '../../practice/stage/table';
import { wayThings } from '../../practice/things';
import { examLook as look } from '../examLook';
import { examMinutes } from '../exams';
import type { ExamFacts } from '../readExams';
import type { RealTest } from '../useRealTest';
import { VerdictMark } from '../VerdictMark';

/** The room round a card for its shadow, in dp at a fit of 1. Android keeps one picture of the card with it, which is all that moves as it is dealt. */
const air = 24;
/** In dp at a fit of 1: the ring on a card, how thick it is, and the score in it. */
const ring = { size: 76, thick: 6.5, figure: 25 } as const;
/** The most cards that come one after another. The others lie there with the last of them. */
const mostDealt = 9;

interface ExamTableProps {
  facts: ExamFacts;
  test: RealTest;
  /** What the way to the whole exam says, in the free version. */
  unlock: { title: string; line: string } | undefined;
  /** Where it lies on the page, and the room at its foot that the phone needs, in dp. */
  top: number;
  width: number;
  height: number;
  under: number;
  /** The middle of the watch on the page, from which the cards are dealt. */
  from: { x: number; y: number };
  /** How far the cards have been dealt, from 0 to 1. */
  shown: Animated.Value;
  onExam: (id: string) => void;
  onCoach: () => void;
  onUnlock: () => void;
}

export function ExamTable({
  facts,
  test,
  unlock,
  top,
  width,
  height,
  under,
  from,
  shown,
  onExam,
  onCoach,
  onUnlock,
}: ExamTableProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const margin = pageMargin * fit;
  const wide = width - 2 * margin;
  const { exams, conversations } = facts;
  const rows = (conversations > 0 ? 1 : 0) + (unlock === undefined ? 0 : 1);
  const table = tableOf(
    exams.length,
    { width: wide, height: height - under },
    { mixed: true, after: rows > 0 },
    fit,
    fontScale,
  );
  const places = Math.min(mostDealt, exams.length + 1) + rows;
  /** Where a card lies, with the room for its shadow, and how it comes there from the watch. */
  const lies = (order: number, place: Omit<TablePlace, 'lean'>) => [
    styles.at,
    {
      left: place.x - air * fit,
      top: place.y - air * fit,
      width: place.width + 2 * air * fit,
      height: place.height + 2 * air * fit,
      padding: air * fit,
    },
    dealt(shown, Math.min(order, places - 1), places, {
      x: from.x - margin - place.x - place.width / 2,
      y: from.y - top - place.y - place.height / 2,
    }),
  ];
  const row = sizes.row * fit * fontScale;
  const lower = (index: number) => ({
    x: 0,
    y: table.after + index * (row + sizes.air * fit),
    width: wide,
    height: row,
  });
  const card = (order: number, place: Omit<TablePlace, 'lean'>, key: string, face: ReactNode) => (
    <Animated.View
      key={key}
      renderToHardwareTextureAndroid
      pointerEvents="box-none"
      style={lies(order, place)}
    >
      {face}
    </Animated.View>
  );
  const end = rows === 0 ? table.after : lower(rows).y;
  return (
    <Animated.View style={[styles.page, { top, height }]} testID="exam-table">
      <ScrollView
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ height: Math.max(end + under, height) }}
      >
        <View style={[styles.table, { marginHorizontal: margin }]}>
          {card(
            0,
            { x: 0, y: sizes.over * fit, width: wide, height: sizes.mixed * fit * fontScale },
            'test',
            <TestCard test={test} />,
          )}
          {exams.length === 0 ? (
            <Animated.View style={[styles.none, { top: table.after + 14 * fit, opacity: shown }]}>
              <AppText variant="muted" style={styles.middle}>
                {t('exam.stage.noneYet')}
              </AppText>
            </Animated.View>
          ) : null}
          {exams.map((exam, index) => {
            const place = table.cards[index];
            return place === undefined
              ? null
              : card(index + 1, place, exam.id, <ExamCard exam={exam} onOpen={onExam} />);
          })}
          {conversations === 0
            ? null
            : card(
                places - rows,
                lower(0),
                'coach',
                <SoftRow
                  look={look}
                  white
                  art={
                    <Image
                      source={wayThings.coach.small}
                      fadeDuration={0}
                      style={{ width: 42 * fit, height: 42 * fit }}
                    />
                  }
                  title={t('coach.conversations.title')}
                  line={t('coach.conversations.count', { count: conversations })}
                  onPress={onCoach}
                  testID="exam-coach"
                />,
              )}
          {unlock === undefined
            ? null
            : card(
                places - 1,
                lower(rows - 1),
                'unlock',
                <SoftRow look={look} white {...unlock} onPress={onUnlock} testID="exam-unlock" />,
              )}
        </View>
      </ScrollView>
    </Animated.View>
  );
}

/** The day of the real test on the leaf of a calendar, which opens the calendar or the report of how it went. */
function TestCard({ test }: { test: RealTest }) {
  const { t } = useTranslation();
  const fit = useFit();
  const name = t('exam.page.realTest');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${test.line}`}
      onPress={test.open}
      style={({ pressed }) => [
        styles.card,
        styles.wide,
        {
          borderRadius: 22 * fit,
          gap: 14 * fit,
          paddingStart: 16 * fit,
          paddingEnd: 16 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID="exam-real-test"
    >
      {test.art(54 * fit)}
      <View style={styles.fill}>
        <AppText style={styles.testName}>{name}</AppText>
        <AppText style={[styles.line, styles.start]}>{test.line}</AppText>
      </View>
      <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
    </Pressable>
  );
}

/** An exam that the learner has taken: its score in a ring, its day and its minutes. */
const ExamCard = memo(function ExamCard({
  exam,
  onOpen,
}: {
  exam: SubmittedExam;
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { id, correctScored: correct, scored, passMark, passed } = exam;
  const { ink } = passed ? meaningColours.good : meaningColours.gap;
  const day = dayAndMonth(dateOf(new Date(exam.submittedAt)), language);
  const minutes = t('exam.minutes', { count: examMinutes(exam) });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('exam.page.examSpoken', {
        day,
        outcome: t(passed ? 'exam.passed' : 'exam.failed'),
        correct,
        scored,
        minutes,
      })}
      onPress={() => {
        onOpen(id);
      }}
      style={({ pressed }) => [
        styles.card,
        styles.small,
        { borderRadius: 22 * fit, paddingHorizontal: 8 * fit },
        pressed && styles.pressed,
      ]}
      testID={`exam-row-${id}`}
    >
      <PassRing
        size={ring.size * fit}
        thick={ring.thick * fit}
        share={correct / scored}
        pass={passMark / scored}
        look={look}
      >
        <Drawn size={ring.figure * fit} colour={ink}>
          {String(correct)}
        </Drawn>
        {passed ? (
          <View style={[styles.at, { right: -5 * fit, bottom: -3 * fit }]}>
            <VerdictMark passed size={22} />
          </View>
        ) : null}
      </PassRing>
      <AppText numberOfLines={1} style={[styles.name, { marginTop: 8 * fit }]}>
        {day}
      </AppText>
      <AppText style={styles.line}>{minutes}</AppText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  page: { position: 'absolute', left: 0, right: 0 },
  // The cards lie in the same places in every language.
  table: { flex: 1, direction: 'ltr' },
  at: { position: 'absolute' },
  none: { position: 'absolute', left: 0, right: 0 },
  middle: { textAlign: 'center' },
  fill: { flex: 1, minWidth: 0 },
  card: {
    backgroundColor: '#fdfdfb',
    experimental_backgroundImage: 'linear-gradient(165deg, #ffffff, #f8f6fb)',
    boxShadow: '0 1.5px 0 rgba(82, 63, 143, 0.12), 0 9px 18px -8px rgba(58, 42, 108, 0.24)',
  },
  wide: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  small: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.98 }] },
  testName: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
  name: { fontSize: 15, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
  line: { color: look.ink, fontSize: 13.5, lineHeight: 18, textAlign: 'center' },
  start: { textAlign: 'auto', fontSize: 14, lineHeight: 19 },
});
