// What the pages of Simulator show (S34, S53, S36 and S44, D-218), from the
// situations in the release on the device and what the learner has answered in
// them. The rules of the states and the rounds are those of packages/core
// (situations.ts).
import {
  exerciseState,
  freeSituations,
  inPlaceOrder,
  riskGrade,
  situationCounts,
  situationRecords,
  type ExerciseState,
  type RiskGrade,
  type SituationRecord,
  type SituationState,
} from '@teoriproffs/core';
import {
  publishedSituations,
  situationAnswers,
  type Database,
  type InstalledRelease,
  type StoredSituation,
  type StoredSituationAnswer,
} from '@teoriproffs/local-store';

import type { Offer } from '../access/offer';

import { faceOf } from './face';
import { introductionOf } from './introduction';

/** A place of the simulator, such as crossings, as the package names it (SWR-CMS-076). */
type Place = InstalledRelease['definition']['simulatorPlaces'][number];

/** What one practises at a place, such as a left turn. */
export interface ExerciseGroup {
  exercise: Place['exercises'][number];
  /** Its situations, the easiest first. */
  situations: readonly StoredSituation[];
  /** The one whose picture stands for it. */
  face: StoredSituation;
  /** Whether the learner may play one of them (SWR-APP-401). */
  open: boolean;
  /** Whether the learner has solved all of them that they may play. */
  done: boolean;
  /** Whether the app can show how one does it (SWR-APP-476). */
  film: boolean;
  /** How many of them are in each state (SWR-APP-392). */
  counts: Readonly<Record<SituationState, number>>;
  /** Where the learner is with the exercise (SWR-APP-393). */
  state: ExerciseState;
  /** How dangerous it is what the exercise is about (SWR-APP-541), when the package says so. */
  risk: RiskGrade | undefined;
}

export interface PlaceGroup {
  place: Place;
  exercises: readonly ExerciseGroup[];
  /** The situations of all its exercises. */
  situations: readonly StoredSituation[];
  /** The one whose picture stands for it. */
  face: StoredSituation;
  counts: Readonly<Record<SituationState, number>>;
}

export interface SituationFacts {
  /** Every situation of the package, in the order of the places and their exercises. */
  all: readonly StoredSituation[];
  /** The ones that the learner may play: all of them, or the first of each place (SWR-APP-401). */
  open: readonly StoredSituation[];
  /** The places with situations (SWR-APP-389). */
  places: readonly PlaceGroup[];
  /** The places that have none yet (SWR-APP-390). */
  coming: readonly Place[];
  answers: readonly StoredSituationAnswer[];
  records: ReadonlyMap<string, SituationRecord>;
}

/** The first situation that has an introduction, which shows how one does it (SWR-APP-457). */
export const withFilm = (situations: readonly StoredSituation[]): StoredSituation | undefined =>
  situations.find((situation) => introductionOf(situation) !== undefined);

/** Reads the situations of the package on the device, and what the learner has solved. */
export function readSituationFacts(
  db: Database,
  release: InstalledRelease,
  offer: Offer,
): SituationFacts {
  const { simulatorPlaces, risks } = release.definition;
  const killedIn = new Map(risks?.exercises.map(({ exercise, killed }) => [exercise, killed]));
  const all = inPlaceOrder(publishedSituations(db, release.package), simulatorPlaces);
  const open =
    offer === 'everything'
      ? all
      : offer === 'free tier'
        ? freeSituations(simulatorPlaces, all)
        : [];
  const answers = situationAnswers(db, release.package);
  const records = situationRecords(answers);
  const coming: Place[] = [];
  const places = simulatorPlaces.flatMap((place): PlaceGroup[] => {
    const exercises = place.exercises.flatMap((exercise): ExerciseGroup[] => {
      const situations = all.filter((situation) => situation.exercise === exercise.id);
      const face = faceOf(situations);
      if (face === undefined) return [];
      const free = situations.filter((situation) => open.includes(situation));
      const killed = killedIn.get(exercise.id);
      return [
        {
          exercise,
          situations,
          face,
          open: free.length > 0,
          done: free.length > 0 && situationCounts(free, records).solved === free.length,
          film: withFilm(free) !== undefined,
          counts: situationCounts(situations, records),
          state: exerciseState(situations, records),
          risk: killed === undefined ? undefined : riskGrade(killed),
        },
      ];
    });
    const situations = exercises.flatMap((group) => group.situations);
    const face = faceOf(situations);
    if (face === undefined) {
      coming.push(place);
      return [];
    }
    return [{ place, exercises, situations, face, counts: situationCounts(situations, records) }];
  });
  return {
    all,
    open,
    places,
    coming,
    answers,
    records,
  };
}

/**
 * The place in the row of the exercise that the learner goes on with, in the
 * order in which one learns to drive (SWR-APP-403): the one after the exercise
 * that they finished last, and when there is none after it, the first that they
 * have not finished. Then come those of Hela vägen, and when they have finished
 * everything, the one that they practised longest ago.
 */
export function goesOnWith(
  groups: readonly Pick<ExerciseGroup, 'open' | 'done' | 'situations'>[],
  records: ReadonlyMap<string, SituationRecord>,
): number {
  const practised = groups.map(({ situations }) =>
    Math.max(0, ...situations.map(({ id }) => records.get(id)?.last.answeredAt ?? 0)),
  );
  const finished = practised.filter((_, index) => groups[index]?.done === true);
  const latest = finished.length === 0 ? -1 : practised.indexOf(Math.max(...finished));
  const isLeft = (_: unknown, index: number) => groups[index]?.open === true && !groups[index].done;
  const after = groups.findIndex((group, index) => index > latest && isLeft(group, index));
  if (after >= 0) return after;
  const left = groups.findIndex(isLeft);
  if (left >= 0) return left;
  const locked = groups.findIndex(({ open }) => !open);
  return Math.max(0, locked >= 0 ? locked : practised.indexOf(Math.min(...practised)));
}
