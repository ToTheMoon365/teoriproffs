// What the pages of Simulator show (S34, S53, S36 and S44, D-218), from the
// situations in the release on the device and what the learner has answered in
// them. The rules of the states and the rounds are those of packages/core
// (situations.ts).
import {
  exerciseState,
  freeSituations,
  inPlaceOrder,
  nextSituations,
  situationCounts,
  situationRecords,
  type ExerciseState,
  type SituationAnswer,
  type SituationRecord,
  type SituationState,
} from '@teoriproffs/core';
import {
  publishedSituations,
  situationAnswers,
  type Database,
  type InstalledRelease,
  type StoredSituation,
} from '@teoriproffs/local-store';

import type { Offer } from '../access/offer';

/** A place of the simulator, such as crossings, as the package names it (SWR-CMS-076). */
type Place = InstalledRelease['definition']['simulatorPlaces'][number];

/** What one practises at a place, such as a left turn. */
export interface ExerciseGroup {
  exercise: Place['exercises'][number];
  /** Its situations, the easiest first. */
  situations: readonly StoredSituation[];
  /** Whether the learner may play one of them (SWR-APP-401). */
  open: boolean;
  /** How many of them are in each state (SWR-APP-392). */
  counts: Readonly<Record<SituationState, number>>;
  /** Where the learner is with the exercise (SWR-APP-393). */
  state: ExerciseState;
}

export interface PlaceGroup {
  place: Place;
  exercises: readonly ExerciseGroup[];
  /** The situations of all its exercises. */
  situations: readonly StoredSituation[];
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
  answers: readonly SituationAnswer[];
  records: ReadonlyMap<string, SituationRecord>;
}

/** Reads the situations of the package on the device, and what the learner has solved. */
export function readSituationFacts(
  db: Database,
  release: InstalledRelease,
  offer: Offer,
): SituationFacts {
  const { simulatorPlaces } = release.definition;
  const all = inPlaceOrder(publishedSituations(db, release.package), simulatorPlaces);
  const open =
    offer === 'everything'
      ? all
      : offer === 'free tier'
        ? freeSituations(simulatorPlaces, all)
        : [];
  const answers = situationAnswers(db, release.package);
  const records = situationRecords(answers);
  const groups = simulatorPlaces.map((place): PlaceGroup => {
    const exercises = place.exercises.flatMap((exercise): ExerciseGroup[] => {
      const situations = all.filter((situation) => situation.exercise === exercise.id);
      if (situations.length === 0) return [];
      return [
        {
          exercise,
          situations,
          open: situations.some((situation) => open.includes(situation)),
          counts: situationCounts(situations, records),
          state: exerciseState(situations, records),
        },
      ];
    });
    const situations = exercises.flatMap((group) => group.situations);
    return { place, exercises, situations, counts: situationCounts(situations, records) };
  });
  return {
    all,
    open,
    places: groups.filter(({ situations }) => situations.length > 0),
    coming: groups.filter(({ situations }) => situations.length === 0).map(({ place }) => place),
    answers,
    records,
  };
}

/** What the card on top of S34 shows: the situation that Börja begins with (SWR-APP-403). */
export interface NextSituation {
  /**
   * Before the first answer, one that the learner missed, one on the way, one
   * to keep when all are solved, or one that comes with Hela vägen when the
   * learner has solved the free ones.
   */
  kind: 'first' | 'again' | 'next' | 'done' | 'locked';
  situation: StoredSituation;
}

export function nextSituationOf(
  { all, open, records }: Pick<SituationFacts, 'all' | 'open' | 'records'>,
  now: number,
): NextSituation | undefined {
  const solved = situationCounts(open, records).solved === open.length;
  const locked = solved && open.length < all.length;
  const scope = locked ? all.filter((situation) => !open.includes(situation)) : open;
  const [situation] = nextSituations(scope, records, now);
  if (situation === undefined) return undefined;
  if (locked) return { kind: 'locked', situation };
  if (open.every(({ id }) => !records.has(id))) return { kind: 'first', situation };
  if (records.get(situation.id)?.state === 'missed') return { kind: 'again', situation };
  return { kind: solved ? 'done' : 'next', situation };
}
