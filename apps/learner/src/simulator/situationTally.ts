// What the learner has solved at a place or in an exercise (SWR-APP-392,
// SWR-APP-393), with the four symbols of a moment's state (C33) and words of
// their own: klarad, på väg, öva igen and ny.
import type { ExerciseState, MomentState, SituationState } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';

import type { StateCount } from '../book/StateMarks';

/** The state of a moment whose symbol a state has. */
export const stateSymbols: Readonly<Record<ExerciseState, MomentState>> = {
  solved: 'understood',
  started: 'partly understood',
  missed: 'not understood',
  new: 'not done',
};

/** The states of a situation in the order of the bar. */
const situationStates: readonly SituationState[] = ['solved', 'missed', 'new'];

/** How many situations are in each state, for a bar and a tally (StateMarks). */
export function useSituationTally(): (
  counts: Readonly<Record<SituationState, number>>,
) => StateCount[] {
  const { t } = useTranslation();
  return (counts) =>
    situationStates.map((state) => ({
      state,
      symbol: stateSymbols[state],
      count: counts[state],
      word: t(`simulator.tally.${state}`, { count: counts[state] }),
    }));
}
