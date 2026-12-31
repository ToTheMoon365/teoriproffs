import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { colours } from '../../design/tokens';
import { standing, type ExamReview } from '../review';

import { SheetOnPage } from './SheetOnPage';

interface CorrectedSheetProps {
  review: ExamReview;
  /** The place in the exam of the question that the learner came from, counted from 0, if any. */
  current: number | undefined;
  onOpen: (index: number) => void;
  onScrolled: (scrolled: boolean) => void;
}

/**
 * The answer sheet of a submitted exam, corrected (S15, C18, SWR-APP-254): a
 * bubble for each question, which opens it with its explanation, and how many
 * were wrong, had no answer and were right.
 */
export function CorrectedSheet({ review, ...page }: CorrectedSheetProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const { items, notScored } = review;
  const count = (state: ReturnType<typeof standing>) =>
    items.filter((item) => standing(item) === state).length;
  const legend = [
    { state: 'wrong' as const, count: count('wrong'), name: 'plan.steps.mistakesFlag' as const },
    { state: 'none' as const, count: count('none'), name: 'exam.answers.openCount' as const },
    { state: 'right' as const, count: count('right'), name: 'exam.stage.rightCount' as const },
  ];
  return (
    <SheetOnPage
      questions={items.map((item) => {
        const state = standing(item);
        const { id, number } = item;
        return { id, state, spoken: t(spokenAs[state], { number }) };
      })}
      legend={legend.flatMap(({ state, count: many, name }) =>
        many === 0 ? [] : [{ state, name: t(name, { count: many }) }],
      )}
      {...page}
    >
      <AppText style={[styles.under, { marginTop: 16 * fit }]} testID="corrected-text">
        {[
          t('exam.stage.openIt'),
          ...(notScored === 0 ? [] : [t('exam.stage.notScored', { count: notScored })]),
        ].join('\n')}
      </AppText>
    </SheetOnPage>
  );
}

/** What screen readers say of a question that stands so. */
export const spokenAs = {
  right: 'exam.answers.right',
  wrong: 'exam.answers.wrong',
  none: 'exam.answers.open',
} as const;

const styles = StyleSheet.create({
  under: { color: colours.mutedText, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
