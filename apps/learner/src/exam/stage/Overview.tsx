import type { StoredExam } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useFit } from '../../design/fit';
import { pageMargin } from '../../design/tokens';
import { AnswerSheet } from '../AnswerSheet';

/** The room round the answer sheet for its shadow, in dp at a fit of 1. */
const air = 26;

interface OverviewProps {
  exam: StoredExam;
  /** The place of the question that the learner came from, counted from 0. */
  current: number;
  onOpen: (index: number) => void;
  /** Tells whether the sheet has scrolled under the bar. */
  onScrolled: (scrolled: boolean) => void;
}

/**
 * The overview of an exam in progress (S13, WP-258): its answer sheet, on which
 * every question shows at once, with an answer, without one (SWR-APP-019) or
 * with a flag (SWR-APP-247). A tap goes to the question.
 */
export function Overview({ exam, current, onOpen, onScrolled }: OverviewProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const marked = new Set(exam.marked);
  return (
    <ScrollView
      onScroll={({ nativeEvent }) => {
        onScrolled(nativeEvent.contentOffset.y > 0);
      }}
      scrollEventThrottle={32}
      overScrollMode="never"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: pageMargin * fit, paddingBottom: 18 * fit }}
    >
      {/* The phone keeps one picture of the sheet with its shadow, and moves that. */}
      <View
        renderToHardwareTextureAndroid
        style={[styles.sheet, { margin: -air * fit, padding: air * fit }]}
      >
        <AnswerSheet
          questions={exam.questionIds.map((id, index) => {
            const answered = exam.answers[id] !== undefined;
            const question = t(answered ? 'exam.questionAnswered' : 'exam.questionOpen', {
              number: index + 1,
            });
            return {
              id,
              state: answered ? ('answered' as const) : ('open' as const),
              marked: marked.has(id),
              spoken: marked.has(id) ? t('exam.during.markedSpoken', { question }) : question,
            };
          })}
          legend={[
            { state: 'answered', name: t('exam.during.legendAnswered') },
            { state: 'open', name: t('exam.during.legendOpen') },
            { state: 'marked', name: t('exam.during.legendMarked') },
          ]}
          current={current}
          onOpen={onOpen}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheet: { alignSelf: 'stretch' },
});
