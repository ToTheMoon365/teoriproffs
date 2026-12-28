// What a screen reader says of an exercise, on the road of S34 (SWR-APP-474) and
// on the page of its place (SWR-APP-391): its name, where the learner is with it or
// that it comes with Hela vägen, and how dangerous it is what it is about
// (SWR-APP-541).
import type { RiskGrade } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';

import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import { riskGrades } from './RiskMark';
import type { ExerciseGroup } from './situationFacts';

/** The words for the grade of a risk, such as "risk 2 av 3", or "Risk 2 av 3" where they begin a sentence. */
export function useSpokenRisk(): (grade: RiskGrade, begins?: boolean) => string {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (grade, begins = false) => {
    const words = t('simulator.risk.spoken', { grade, of: riskGrades.length });
    return begins ? words.charAt(0).toLocaleUpperCase(language) + words.slice(1) : words;
  };
}

export function useSpokenExercise(): (group: ExerciseGroup) => string {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const spokenRisk = useSpokenRisk();
  return ({ exercise, situations, open, counts, state, risk }) => {
    const name = textIn(exercise.name, language).text;
    const total = situations.length;
    const danger = risk === undefined ? [] : [spokenRisk(risk)];
    if (!open) {
      const what = [name, t('simulator.count', { count: total }), ...danger].join(', ');
      return t('access.lockedWholeWay', { name: what });
    }
    const words = t('simulator.place.exerciseSpoken', {
      exercise: name,
      state: t(`simulator.states.${state}`),
      solved: counts.solved,
      total,
    });
    return [words, ...danger].join(', ');
  };
}
