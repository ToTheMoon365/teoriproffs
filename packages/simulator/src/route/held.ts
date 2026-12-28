// What held the car back on a drive (EP-024): a red light, somebody whom the
// learner waited for, or the traffic ahead. Whoever stands in a queue or creeps
// along with the others drives right, so nothing of it is a thing to practise.
// The app says that it has seen it, because then one can trust the rest.
import { stepAt, type Moment, type Way } from './match.ts';
import type { Roads } from './pack.ts';
import type { Place } from './places.ts';

export interface Held {
  readonly by: 'lights' | 'waits' | 'traffic';
  /** When it began and for how long it lasted, in seconds. */
  readonly at: number;
  readonly lasted: number;
  /** Which of the ways it is on, and where it begins and ends there, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly to: number;
  readonly name: string;
}

const limits = {
  /** Slower than this part of the limit, a car creeps, and slower than this, in metres a second, it stands still. */
  creeps: 0.45,
  stands: 0.7,
  /** A shorter time than this, in seconds, is a turn, a roundabout or a hump. */
  lasts: 20,
  stood: 3,
  /** Two times so near each other, in seconds, are one queue. */
  pause: 45,
  /** How far before the lights and before another place its queue begins, in metres. */
  lights: 130,
  place: 50,
  /** At the start and at the end of a drive one drives slowly anyway, for so many seconds. */
  ends: 20,
} as const;
/** The limit where the map does not say one, in km/h. */
const usual = 40;

/** What held the car back on each way, in the order they drove. */
export function heldOf(
  roads: Roads,
  ways: readonly Way[],
  places: readonly Place[],
): readonly Held[] {
  return ways.flatMap((way, index) => {
    const here = places.filter((place) => place.way === index);
    const found: Held[] = [];
    for (const run of slowOn(roads, way)) {
      const held = heldBy(roads, way, index, here, run);
      const last = found.at(-1);
      if (held === undefined) continue;
      if (
        last?.by === 'traffic' &&
        held.by === 'traffic' &&
        held.at - last.at - last.lasted < limits.pause
      ) {
        found[found.length - 1] = { ...last, to: held.to, lasted: held.at + held.lasted - last.at };
      } else found.push(held);
    }
    return found;
  });
}

/** Every time that the car crept or stood still. */
function slowOn(roads: Roads, way: Way): readonly (readonly Moment[])[] {
  const runs: Moment[][] = [];
  let run: Moment[] = [];
  for (const moment of way.moments) {
    const { kind, limit = usual } = roads.roadOf(stepAt(way, moment.along));
    const isYard = kind === 'service' || kind === 'aisle';
    if (!isYard && moment.speed * 3.6 < limit * limits.creeps) run.push(moment);
    else if (run.length > 0) {
      runs.push(run);
      run = [];
    }
  }
  return run.length > 0 ? [...runs, run] : runs;
}

function heldBy(
  roads: Roads,
  way: Way,
  index: number,
  places: readonly Place[],
  run: readonly Moment[],
): Held | undefined {
  const [first, last] = [run[0]!, run.at(-1)!];
  const stood = run.reduce(
    (sum, { at, speed }, i) => sum + (i > 0 && speed <= limits.stands ? at - run[i - 1]!.at : 0),
    0,
  );
  const lasted = last.at - first.at;
  const isAhead = (place: Place, within: number) =>
    place.from > first.along - 8 && place.from < last.along + within;
  const as = (by: Held['by']): Held => ({
    by,
    at: first.at,
    lasted,
    way: index,
    from: first.along,
    to: last.along,
    name: roads.roadOf(stepAt(way, first.along)).name,
  });
  if (stood >= limits.stood) {
    if (places.some((place) => place.kind === 'lights' && isAhead(place, limits.lights))) {
      return { ...as('lights'), lasted: stood };
    }
    if (places.some((place) => mayWait(place) && isAhead(place, limits.place))) {
      return { ...as('waits'), lasted: stood };
    }
  }
  const [start, end] = [way.moments[0]!.at, way.moments.at(-1)!.at];
  const isEnd = last.at < start + limits.ends || first.at > end - limits.ends;
  return isEnd || lasted < limits.lasts ? undefined : as('traffic');
}

/** Where one stands still for somebody else without lights. */
function mayWait(place: Place): boolean {
  return (
    place.kind === 'ring' ||
    place.kind === 'walkers' ||
    place.kind === 'cyclists' ||
    place.kind === 'rail' ||
    place.kind === 'busStop' ||
    (place.kind === 'crossroads' && (place.turn !== 'straight' || place.rule !== 'mainRoad'))
  );
}

/** Whether the traffic held the car back somewhere on a piece of the way. */
export const isHeld = (held: readonly Held[], way: number, from: number, to: number): boolean =>
  held.some((one) => one.by === 'traffic' && one.way === way && one.from < to && one.to > from);
