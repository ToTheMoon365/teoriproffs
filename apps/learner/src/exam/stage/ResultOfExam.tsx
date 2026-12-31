// What stands round the stopwatch with the score of an exam in its dial (S14,
// WP-258): in one word whether the learner passed (SWR-APP-251), what is good
// to know about it, and the way on, which practises the mistakes that are left
// (SWR-APP-245). Områden at the top deals how it went in each test area to the
// table, and the quiet way at the foot goes through the answers
// (SWR-APP-254).
import { useRouter } from 'expo-router';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useExplainLock } from '../../access/LockProvider';
import { dateOf, dayAndMonth } from '../../dates';
import { useFit } from '../../design/fit';
import { useLanguage } from '../../i18n/LanguageProvider';
import { BarPill } from '../../part/BarPill';
import { Foot } from '../../part/Foot';
import type { Shown } from '../../part/motion';
import { PageBar } from '../../part/PageBar';
import { rooms } from '../../part/rooms';
import type { useTable } from '../../part/useTable';
import { scopeParams } from '../../practice/session';
import { useStartPractice } from '../../practice/useStartPractice';
import { examLook as look } from '../examLook';
import { useExamPage } from '../examPages';
import type { ExamResultFacts } from '../readResult';
import { VerdictMark } from '../VerdictMark';

import { ResultTable } from './ResultTable';
import { useGoodToKnow } from './useGoodToKnow';
import type { WatchLayout } from './watchLayout';
import { WatchWords } from './WatchWords';

interface ResultOfExamProps {
  result: ExamResultFacts;
  /** Whether the learner has just handed it in. */
  fresh: boolean;
  layout: WatchLayout;
  table: ReturnType<typeof useTable>;
  /** How much shows of the words, of the foot and of the bar. */
  shown: { words: Shown; foot: Shown; bar: Shown };
  /** Back to where the exam began, or where the learner opened its result. */
  onDone: () => void;
}

export function ResultOfExam({ result, fresh, layout, table, shown, onDone }: ResultOfExamProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const explainLock = useExplainLock();
  const fit = useFit();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const practise = useStartPractice(result.packageId);
  const { exam, went, left, unlocks } = result;
  const { correctScored: correct, scored, passMark, passed } = exam;
  const word = t(passed ? 'exam.passed' : 'exam.failed');
  const known = useGoodToKnow(result.testAreas);
  useExamPage(exam.id);
  const top = bars.top + rooms.bar * fit;
  const format = unlocks?.definition.examFormat;
  return (
    <>
      {table.there ? (
        <View style={StyleSheet.absoluteFill} pointerEvents={table.open ? 'box-none' : 'none'}>
          <ResultTable
            result={result}
            unlock={
              format === undefined
                ? undefined
                : {
                    title: t('exam.page.unlock'),
                    line: t('home.doors.exam', {
                      questions: format.questions,
                      minutes: format.timeLimitMinutes,
                    }),
                  }
            }
            room={{
              top,
              width: screen.width,
              height: screen.height - top,
              under: bars.bottom + rooms.under * fit,
            }}
            from={{ x: screen.width / 2, y: layout.middle }}
            shown={table.shown}
            onPractise={(testArea) => {
              practise({ kind: 'area', testArea });
            }}
            onMoment={(item) => {
              const lesson = {
                pathname: '/book/lesson' as const,
                params: { moment: item.moment.id },
              };
              if (item.lock === 'locked') explainLock({ what: 'moment', target: lesson });
              else router.push(lesson);
            }}
            onUnlock={() => {
              explainLock({ what: 'exam', target: { pathname: '/exam' } });
            }}
          />
        </View>
      ) : null}
      <View
        pointerEvents={table.open ? 'none' : 'box-none'}
        accessibilityElementsHidden={table.open}
        importantForAccessibility={table.open ? 'no-hide-descendants' : 'auto'}
        style={StyleSheet.absoluteFill}
      >
        <WatchWords
          layout={layout}
          name={word}
          mark={<VerdictMark passed={passed} size={26} />}
          line={
            passed
              ? t('exam.result.wellDone')
              : t('exam.stage.toPass', { count: passMark - correct })
          }
          more={result.timeRanOut ? t('exam.result.timeRanOut') : undefined}
          known={known.after(went)}
          spoken={`${word}. ${t('exam.result.rightOf', { correct, scored })}.`}
          shown={shown.words}
          testID="exam-result"
        />
        <Animated.View style={[styles.foot, { opacity: shown.foot }]} pointerEvents="box-none">
          <Foot
            look={look}
            {...(left.length === 0
              ? { label: t('exam.done'), onPress: onDone, testID: 'exam-done' }
              : {
                  on: true,
                  label: t('exam.page.practise', { count: left.length }),
                  onPress: () => {
                    router.push({
                      pathname: '/practice/session',
                      params: scopeParams({ kind: 'exam', questions: left }),
                    });
                  },
                  testID: 'exam-result-practise',
                })}
            quiet={{
              label: t('exam.result.goThrough'),
              onPress: () => {
                router.push({ pathname: '/exam/review', params: { id: exam.id } });
              },
              testID: 'review-all',
            }}
          />
        </Animated.View>
      </View>
      <Animated.View style={[styles.top, { opacity: shown.bar }]} pointerEvents="box-none">
        <PageBar
          look={look}
          testID="exam-result-bar"
          kind={fresh && !table.open ? 'close' : 'back'}
          onPress={table.open ? table.close : onDone}
          title={{
            text: table.open
              ? t('practice.page.areas')
              : fresh
                ? t('exam.result.yours')
                : t('exam.answers.examOf', {
                    day: dayAndMonth(dateOf(new Date(exam.submittedAt)), language),
                  }),
            language,
          }}
          line={
            table.open
              ? t('practice.stage.passes', { pass: Math.round((100 * passMark) / scored) })
              : t('exam.stage.tookOf', { minutes: went.minutes, limit: went.limit })
          }
          tools={
            table.open ? undefined : (
              <BarPill
                icon={LayoutGrid}
                label={t('exam.stage.areas')}
                onPress={table.deal}
                testID="exam-result-areas"
              />
            )
          }
        />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
  foot: { position: 'absolute', bottom: 0, start: 0, end: 0 },
});
