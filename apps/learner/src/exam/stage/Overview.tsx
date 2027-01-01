import type { StoredExam } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';

import { SheetOnPage } from './SheetOnPage';

interface OverviewProps {
  exam: StoredExam;
  /** The place of the question that the learner came from, counted from 0. */
  current: number;
  onOpen: (index: number) => void;
  onScrolled: (scrolled: boolean) => void;
}

/**
 * The overview of an exam in progress (S13, WP-258): its answer sheet, on which
 * every question shows at once, with an answer, without one (SWR-APP-019) or
 * with a flag (SWR-APP-247). A tap goes to the question.
 */
export function Overview({ exam, ...page }: OverviewProps) {
  const { t } = useTranslation();
  const marked = new Set(exam.marked);
  return (
    <SheetOnPage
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
      {...page}
    />
  );
}
