// Dina prov on Prov (S33, WP-258), dealt to the table as the cards of Övning:
// first the day of the real test (SWR-APP-244), then each exam that the learner
// has taken, the newest first, with its score in a ring against the pass mark
// (SWR-APP-242). A tap opens the result. The conversations with the coach about
// exams come last, and in the free version the way to the whole exam.
import type { SubmittedExam } from '@teoriproffs/local-store';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View, type Animated } from 'react-native';

import { dateOf, dayAndMonth } from '../../dates';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { meaningColours } from '../../design/tokens';
import { useLanguage } from '../../i18n/LanguageProvider';
import { CardTable, type TableRoom } from '../../part/CardTable';
import { Drawn } from '../../part/Drawn';
import { PassRing } from '../../part/PassRing';
import { SoftRow } from '../../part/SoftRow';
import { cardStyles, shadowOf } from '../../part/ThingCard';
import { wayThings } from '../../practice/things';
import { examLook as look } from '../examLook';
import { examMinutes } from '../exams';
import type { ExamFacts } from '../readExams';
import type { RealTest } from '../useRealTest';
import { VerdictMark } from '../VerdictMark';

/** In dp at a fit of 1: the ring on a card, how thick it is, and the score in it. */
const ring = { size: 76, thick: 6.5, figure: 25 } as const;

interface ExamTableProps {
  facts: ExamFacts;
  test: RealTest;
  /** What the way to the whole exam says, in the free version. */
  unlock: { title: string; line: string } | undefined;
  room: TableRoom;
  /** The middle of the watch on the page, from which the cards are dealt. */
  from: { x: number; y: number };
  /** How far the cards have been dealt, from 0 to 1. */
  shown: Animated.Value;
  onExam: (id: string) => void;
  onCoach: () => void;
  onUnlock: () => void;
}

export function ExamTable({
  facts: { exams, conversations },
  test,
  unlock,
  room,
  from,
  shown,
  onExam,
  onCoach,
  onUnlock,
}: ExamTableProps) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <CardTable
      room={room}
      from={from}
      shown={shown}
      first={{ key: 'test', face: <TestCard test={test} /> }}
      cards={exams.map((exam) => ({
        key: exam.id,
        face: () => <ExamCard exam={exam} onOpen={onExam} />,
      }))}
      none={t('exam.stage.noneYet')}
      rows={[
        ...(conversations === 0
          ? []
          : [
              {
                key: 'coach',
                face: (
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
                  />
                ),
              },
            ]),
        ...(unlock === undefined
          ? []
          : [
              {
                key: 'unlock',
                face: (
                  <SoftRow look={look} white {...unlock} onPress={onUnlock} testID="exam-unlock" />
                ),
              },
            ]),
      ]}
      testID="exam-table"
    />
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
        cardStyles.card,
        shadowOf(look),
        styles.wide,
        {
          borderRadius: 22 * fit,
          gap: 14 * fit,
          paddingStart: 16 * fit,
          paddingEnd: 16 * fit,
        },
        pressed && cardStyles.pressed,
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
        cardStyles.card,
        shadowOf(look),
        styles.small,
        { borderRadius: 22 * fit, paddingHorizontal: 8 * fit },
        pressed && cardStyles.pressed,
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
  at: { position: 'absolute' },
  fill: { flex: 1, minWidth: 0 },
  wide: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  small: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  testName: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
  name: { fontSize: 15, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
  line: { color: look.ink, fontSize: 13.5, lineHeight: 18, textAlign: 'center' },
  start: { textAlign: 'auto', fontSize: 14, lineHeight: 19 },
});
