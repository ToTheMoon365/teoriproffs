// What the end of a round of traffic situations shows (S44, SWR-APP-399): how
// many the learner had right at the first try, how many they have solved now,
// and the exercises of the round.
import { situationCounts, situationRecords } from '@teoriproffs/core';
import type { StoredSituation } from '@teoriproffs/local-store';

import type { ExerciseGroup, SituationFacts } from './situationFacts';

export interface PractisedExercise {
  exercise: ExerciseGroup['exercise'];
  /** The situation that stands for it: the one that the learner missed, or the first of the round. */
  situation: StoredSituation;
  /** Whether each of its situations in the round was right at the first try. */
  right: boolean;
  /** How many of its situations the round had. */
  met: number;
}

export interface SituationRoundEnd {
  /** The exercises of the round, those with a mistake first, and then as the learner met them. */
  exercises: readonly PractisedExercise[];
  /** Whether each situation was right at the first try, as the learner met them, and how many were. */
  answers: readonly boolean[];
  right: number;
  /** How many of all the situations of the package are solved now. */
  solved: number;
  total: number;
  /** How many more they are than before the round. */
  gained: number;
}

export function situationRoundEnd(
  { all, answers, places, records }: Pick<SituationFacts, 'all' | 'answers' | 'places' | 'records'>,
  roundId: string,
): SituationRoundEnd {
  const before = situationRecords(answers.filter((answer) => answer.roundId !== roundId));
  const first = new Map<string, boolean>();
  const inRound = answers.filter((answer) => answer.roundId === roundId);
  for (const { situationId, right } of [...inRound].sort((a, b) => a.answeredAt - b.answeredAt)) {
    if (!first.has(situationId)) first.set(situationId, right);
  }
  const met = [...first.keys()].flatMap((id) => all.find((situation) => situation.id === id) ?? []);
  const groups = places.flatMap(({ exercises }) => exercises);
  const practised = [...new Set(met.map(({ exercise }) => exercise))].flatMap(
    (id): PractisedExercise[] => {
      const group = groups.find(({ exercise }) => exercise.id === id);
      const own = met.filter(({ exercise }) => exercise === id);
      const missed = own.find((situation) => first.get(situation.id) === false);
      const situation = missed ?? own[0];
      if (group === undefined || situation === undefined) return [];
      return [
        { exercise: group.exercise, situation, right: missed === undefined, met: own.length },
      ];
    },
  );
  const { solved } = situationCounts(all, records);
  return {
    exercises: [
      ...practised.filter(({ right }) => !right),
      ...practised.filter(({ right }) => right),
    ],
    answers: [...first.values()],
    right: [...first.values()].filter(Boolean).length,
    solved,
    total: all.length,
    gained: solved - situationCounts(all, before).solved,
  };
}
