import type { ContentPackage, ExamFormat } from '@teoriproffs/content-schema';
import type { AreaOutcome } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';

import check from '../../../assets/cards/small/check.webp';
import cross from '../../../assets/cards/small/cross.webp';
import flag from '../../../assets/cards/small/flag.webp';
import rise from '../../../assets/cards/small/rise.webp';
import watch from '../../../assets/cards/small/watch.webp';
import deck from '../../../assets/signpost/things/practice.webp';
import { areaNameIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { areaThing } from '../../practice/things';
import { areaShare } from '../exams';

import type { Known } from './GoodToKnow';

/** How an exam went, as far as it is good to know. */
export interface Went {
  /** Its test areas, the weakest first. */
  areas: readonly AreaOutcome[];
  /** How many more right answers it has than the exam before (SWR-APP-252). */
  gain: number;
  minutes: number;
  limit: number;
}

/** What is good to know at each stop of the stopwatch: before the first exam, before every exam, and after one. */
export function useGoodToKnow(testAreas: ContentPackage['testAreas']) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const unsure: Known = {
    id: 'unsure',
    thing: flag,
    word: t('exam.stage.know.unsure'),
    line: t('exam.stage.know.unsureLine'),
  };
  const mistakes: Known = {
    id: 'mistakes',
    thing: cross,
    word: t('exam.stage.know.mistakes'),
    line: t('exam.stage.know.mistakesLine'),
  };
  return {
    /** What an exam is, for a learner who has not taken one. */
    first: ({
      questions,
      scored,
      passMark,
    }: Pick<ExamFormat, 'questions' | 'scored' | 'passMark'>): Known[] => [
      {
        id: 'right',
        thing: check,
        word: t('exam.stage.know.right', { passMark }),
        line: t('exam.stage.know.rightLine'),
      },
      // The official test has questions that do not count, and does not say which.
      questions > scored
        ? {
            id: 'trial',
            thing: deck,
            word: t('exam.stage.know.trial', { count: questions - scored }),
            line: t('exam.stage.know.trialLine'),
          }
        : unsure,
      mistakes,
    ],
    /** What holds until it is handed in (SWR-APP-246). */
    rules: (): Known[] => [
      unsure,
      {
        id: 'answers',
        thing: check,
        word: t('exam.stage.know.answers'),
        line: t('exam.stage.know.answersLine'),
      },
      {
        id: 'clock',
        thing: watch,
        word: t('exam.stage.know.clock'),
        line: t('exam.stage.know.clockLine'),
      },
    ],
    /** What it says about the learner: where they are best, what to practise more, and what they gained or how long it took. */
    after: ({ areas, gain, minutes, limit }: Went): Known[] => {
      const weakest = areas[0];
      const best = areas.at(-1);
      const about = (id: 'best' | 'practise', { testArea }: AreaOutcome): Known => ({
        id,
        thing: areaThing(testArea).small,
        word: t(`exam.stage.know.${id}`),
        line: areaNameIn(testAreas, testArea, language).text,
      });
      const apart =
        weakest !== undefined && best !== undefined && areaShare(best) > areaShare(weakest);
      const took: Known = {
        id: 'took',
        thing: watch,
        word: t('exam.stage.know.took', { minutes }),
        line: t('exam.stage.know.tookLine', { limit }),
      };
      const gained: Known = {
        id: 'gain',
        thing: rise,
        word: t('exam.stage.know.gain', { count: gain }),
        line: t('exam.stage.know.gainLine'),
      };
      if (apart) return [about('best', best), about('practise', weakest), gain > 0 ? gained : took];
      const even: Known = {
        id: 'even',
        thing: check,
        word: t('exam.stage.know.even'),
        line: t('exam.stage.know.evenLine'),
      };
      return [
        best === undefined || areaShare(best) === 0 ? mistakes : even,
        ...(gain > 0 ? [gained] : []),
        took,
      ];
    },
  };
}
