// Before an exam (S11, SWR-APP-246, WP-258): the stopwatch with the time in its
// dial, how many questions there are and what it takes to pass, and what holds
// until it is handed in. The learner who needs more time chooses it at the top
// (SWR-APP-022).
import Timer from 'lucide-react-native/icons/timer';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet } from 'react-native';

import { useLanguage } from '../../i18n/LanguageProvider';
import { BarPill } from '../../part/BarPill';
import { Foot } from '../../part/Foot';
import type { Shown } from '../../part/motion';
import { PageBar } from '../../part/PageBar';
import { examLook as look } from '../examLook';
import type { ExamOffer } from '../examOffer';

import type { Known } from './GoodToKnow';
import type { WatchLayout } from './watchLayout';
import { WatchWords } from './WatchWords';

interface StartOfExamProps {
  exam: ExamOffer;
  /** Whether the package has enough questions for it. */
  ready: boolean;
  layout: WatchLayout;
  /** The chosen time. */
  minutes: number;
  /** Why the plan has an exam now, and which step stands before it (D-170). */
  why: string | undefined;
  note: string | undefined;
  rules: readonly Known[];
  shown: Shown;
  /** Opens the choice of time, when there is one. */
  onTime: (() => void) | undefined;
  onStart: () => void;
  onBack: () => void;
}

export function StartOfExam({
  exam: { format, free },
  ready,
  layout,
  minutes,
  why,
  note,
  rules,
  shown,
  onTime,
  onStart,
  onBack,
}: StartOfExamProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const said = [why, note].filter((text) => text !== undefined).join('\n');
  return (
    <>
      <WatchWords
        layout={layout}
        name={t('practice.questionCount', { count: format.questions })}
        line={
          ready
            ? t('exam.stage.passWith', { passMark: format.passMark, scored: format.scored })
            : t('exam.tooFewQuestions')
        }
        more={said === '' ? undefined : said}
        known={rules}
        shown={shown}
        testID="exam-start"
      />
      <Animated.View style={[styles.foot, { opacity: shown }]} pointerEvents="box-none">
        <Foot
          look={look}
          label={t('exam.start')}
          disabled={!ready}
          onPress={onStart}
          testID="start-exam"
        />
      </Animated.View>
      <Animated.View style={[styles.top, { opacity: shown }]} pointerEvents="box-none">
        <PageBar
          look={look}
          testID="exam-start"
          title={{ text: t(free ? 'exam.page.freeExam' : 'home.next.examTitle'), language }}
          line={t('exam.stage.like')}
          onPress={onBack}
          tools={
            onTime === undefined ? undefined : (
              <BarPill
                icon={Timer}
                label={t('plan.session.minutes', { minutes })}
                onPress={onTime}
                testID="exam-time"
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
