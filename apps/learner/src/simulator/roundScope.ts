// Which situations a round takes (SWR-APP-394): everything that the learner may
// play, from S34, a place, from its page (S53), an exercise, from its picture
// there, or one situation alone.
import type { StoredSituation } from '@teoriproffs/local-store';

import type { SituationFacts } from './situationFacts';

export type RoundScope =
  | { kind: 'all' }
  | { kind: 'place'; place: string }
  | { kind: 'exercise'; exercise: string }
  | { kind: 'situation'; situation: string };

/** The scope in the address of a round, such as /simulator/practice?exercise=left-turn. */
export function roundScopeOf(params: Readonly<Record<string, unknown>>): RoundScope {
  if (typeof params.place === 'string') return { kind: 'place', place: params.place };
  if (typeof params.exercise === 'string') return { kind: 'exercise', exercise: params.exercise };
  if (typeof params.situation === 'string') {
    return { kind: 'situation', situation: params.situation };
  }
  return { kind: 'all' };
}

/** The address of a round with this scope. */
export function roundParams(scope: RoundScope): Record<string, string> {
  switch (scope.kind) {
    case 'all':
      return {};
    case 'place':
      return { place: scope.place };
    case 'exercise':
      return { exercise: scope.exercise };
    case 'situation':
      return { situation: scope.situation };
  }
}

/** The address of a round of an exercise that begins with how one does it, also when the learner has seen that. */
export const filmParams = (exercise: string): Record<string, string> => ({
  ...roundParams({ kind: 'exercise', exercise }),
  film: 'yes',
});

/** Whether the round in this address begins with how one does it. */
export const beginsWithFilm = (params: Readonly<Record<string, unknown>>): boolean =>
  params.film === 'yes';

/** The situations that the scope names, or every one when it names nothing in the package. */
function named(
  scope: RoundScope,
  { all, places }: Pick<SituationFacts, 'all' | 'places'>,
): readonly StoredSituation[] {
  switch (scope.kind) {
    case 'all':
      return all;
    case 'place':
      return places.find(({ place }) => place.id === scope.place)?.situations ?? [];
    case 'exercise':
      return all.filter(({ exercise }) => exercise === scope.exercise);
    case 'situation':
      return all.filter(({ id }) => id === scope.situation);
  }
}

/** The situations that a round with this scope may take, and whether all that it names comes with Hela vägen (SWR-APP-401). */
export function situationsOf(
  scope: RoundScope,
  facts: Pick<SituationFacts, 'all' | 'open' | 'places'>,
): { situations: readonly StoredSituation[]; locked: boolean } {
  const wanted = named(scope, facts);
  const situations = wanted.filter((situation) => facts.open.includes(situation));
  return { situations, locked: wanted.length > 0 && situations.length === 0 };
}
