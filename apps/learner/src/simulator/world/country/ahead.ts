// Who is ahead on a country road: those that the picture does not reach, for its
// upper edge (upper-edge.ts), and the look to both sides before the rails.
import {
  learner,
  railsPlaces,
  type AnimalNow,
  type LongRoad,
  type Moment,
  type RoadDrive,
} from '@teoriproffs/simulator';

import { paintOf } from '../actors';
import type { Beside } from '../long-road';
import type { Ahead } from '../upper-edge';

/** From how far ahead somebody is told of, in metres: in the learner's lane, towards the learner, on foot, and a train from the road. */
const from = { along: 160, towards: 600, walker: 200, train: 280 };
/** An animal is out of the way when it is so far on the other side of the middle of the learner's lane, in metres. */
const animalGone = 9;
/** On so many places the way to somebody ahead is asked for, and never farther away than where it leaves the picture, in metres. */
const way = { places: 12, most: 180 };

/** What a drive looks like at one moment, from the front of the learner's car. */
interface Sight {
  readonly drive: RoadDrive;
  readonly now: readonly Moment[];
  readonly beside: Beside;
  readonly nose: number;
}

/** The way along the road to a place ahead, so far to the left of its line. */
function wayTo({ line }: LongRoad, nose: number, s: number, d: number): Ahead['along'] {
  const to = Math.min(s, nose + way.most);
  return Array.from({ length: way.places + 1 }, (_, place) =>
    line.at(nose + ((to - nose) * place) / way.places, d),
  );
}

function drivers({ drive, now, nose }: Sight): Ahead[] {
  const { road, movers } = drive;
  return movers.flatMap((mover, index): Ahead[] => {
    const { at, aside = 0, gone } = now[index]!;
    const { size, lane } = mover;
    if (mover.id === learner || gone) return [];
    // Those who come towards count their way from its other end, with the road to their left.
    const [there, d] = lane.towards === true ? [road.line.length - at, -aside] : [at, aside];
    const metres = there - (lane.towards === true ? size.front : size.rear) - nose;
    const which = lane.towards === true ? 'towards' : 'along';
    if (metres < 0 || metres > from[which]) return [];
    const who = { colour: paintOf(mover) };
    return [{ lane: which, who, metres, along: wayTo(road, nose, there, d) }];
  });
}

const animals = ({ drive, beside, nose }: Sight): Ahead[] =>
  (beside.animals ?? []).flatMap(({ s, d, looks, speed }: AnimalNow): Ahead[] =>
    speed === 0 || s < nose || d * looks > animalGone
      ? []
      : [
          {
            lane: 'animal',
            who: 'animal',
            metres: s - nose,
            along: wayTo(drive.road, nose, s, d),
          },
        ],
  );

function walkers({ drive, beside, nose }: Sight): Ahead[] {
  const { onFoot } = beside;
  if (onFoot === undefined) return [];
  const { s, d } = onFoot;
  const metres = s - nose;
  if (metres < 0 || metres > from.walker) return [];
  return [{ lane: 'walker', who: 'walker', metres, along: wayTo(drive.road, nose, s, d) }];
}

function trains({ drive, beside, nose }: Sight): Ahead[] {
  const { at, train } = beside.rails ?? {};
  const railway = drive.road.railways?.find((one) => one.at === at);
  if (railway === undefined || train === undefined || railway.at < nose) return [];
  if (train > 0 || train < -from.train) return [];
  const side = railway.train === 'left' ? 1 : -1;
  // Nearer to the road the places lie closer, because the picture ends there.
  const along = Array.from({ length: way.places + 1 }, (_, place) =>
    drive.road.line.at(railway.at, -side * train * (place / way.places) ** 2),
  );
  return [{ lane: 'train', who: 'train', metres: -train, along }];
}

/**
 * Who is ahead, the nearest first: in the learner's lane, towards the learner,
 * an animal that runs, somebody who walks, and a train on its way. From behind the car one sees far
 * along the road, so only the train is outside the picture there.
 */
export const whoIsAhead = (sight: Sight, view: 'above' | 'behind'): readonly Ahead[] =>
  view === 'behind'
    ? trains(sight)
    : [...drivers(sight), ...animals(sight), ...walkers(sight), ...trains(sight)].sort(
        (one, other) => one.metres - other.metres,
      );

/**
 * Before a railway without lights the head looks to the left and to the right,
 * when the car is slow enough for it (2 kap. 7 § TF): from how far before the
 * line, in metres, below which speed, in m/s, how far it turns, in radians, and
 * for how long each way, in seconds.
 */
const looks = { before: 38, slower: 50 / 3.6, turns: 0.8, each: 1.15 };

/**
 * Whoever waits at the line for red lights that have no barriers looks at them. They stand so far to the right
 * that one does not see them straight ahead: how far the head turns, in radians, how near the line and how slow
 * the car is then, in metres and m/s.
 */
const looksAtLight = { turns: -0.42, near: 14, slower: 3 };

/** How far the head turns to the lights that one waits for. */
export function glanceAtLight({ rails }: Beside, { nose, speed }: Riding): number {
  if (rails?.lights !== true || !rails.red || speed > looksAtLight.slower) return 0;
  const left = rails.at - railsPlaces.line - nose;
  return left > 0 && left < looksAtLight.near ? looksAtLight.turns : 0;
}

/** The look for a train. */
export class LookForTrain {
  /** The railway that the learner looks along, and since when, in seconds. */
  private last: { readonly at: number; readonly since: number } | undefined;

  /** How far the head turns now, in radians and to the left. */
  glance({ railways = [] }: LongRoad, { nose, speed, seconds }: Riding): number {
    const next = railways.find(({ at, barriers }) => {
      const left = at - railsPlaces.line - nose;
      return !barriers && left > 0 && left < looks.before;
    });
    const { last } = this;
    // A new drive begins its time again.
    const isNew = last === undefined || last.at !== next?.at || last.since > seconds;
    if (next !== undefined && speed < looks.slower && isNew) {
      this.last = { at: next.at, since: seconds };
    }
    const lasts = seconds - (this.last?.since ?? -Infinity);
    if (lasts < 0 || lasts >= 2 * looks.each) return 0;
    return lasts < looks.each ? looks.turns : -looks.turns;
  }
}

/** Where the front of the learner's car is along the road, in metres, how fast it goes, in m/s, and how long it has driven, in seconds. */
interface Riding {
  readonly nose: number;
  readonly speed: number;
  readonly seconds: number;
}
