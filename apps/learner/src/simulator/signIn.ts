// The road sign that the learner meets in a situation and acts on, by its code
// in Vägmärkesförordningen: the one at their own road into a crossing, that of
// a roundabout or of a crossing for those who walk, or the one beside a road
// that it is about. It is the way from an exercise to its sign (WP-258).
import type { StoredSituation } from '@teoriproffs/local-store';
import { introductionTo, learnersRoad } from '@teoriproffs/simulator';

import { signsOfFilms } from './introduction';

/** The films name the sign that they begin with. Beside the road on to a motorway stands the sign of the motorway. */
const signsOfRoads = { ...signsOfFilms, joinMotorway: 'E1' } as const;

function signIn(situation: StoredSituation): string | undefined {
  switch (situation.task) {
    case 'order': {
      const { place } = situation;
      if (place.kind === 'roundabout') return 'D3';
      return place.signs[learnersRoad] ?? (place.walks === undefined ? undefined : 'B3');
    }
    case 'drive':
      return situation.walks === undefined ? 'D3' : 'B3';
    case 'road': {
      const about = introductionTo(situation.event);
      return about === undefined ? undefined : signsOfRoads[about];
    }
  }
}

/** The one that there are most of, or the first of them. */
export function mostOf<One>(all: readonly One[]): One | undefined {
  const times = new Map<One, number>();
  for (const one of all) times.set(one, (times.get(one) ?? 0) + 1);
  const most = Math.max(...times.values());
  return [...times].find(([, count]) => count === most)?.[0];
}

/** The sign of an exercise: the one that the learner meets in most of its situations, or none when they have none. */
export const signOf = (situations: readonly StoredSituation[]): string | undefined =>
  mostOf(situations.map(signIn));
