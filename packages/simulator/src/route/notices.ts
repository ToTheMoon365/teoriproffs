// What to look at after a drive (EP-024): what the phone itself measured, next
// to what the map says of the place. It never says that somebody broke a rule,
// because the sign on the street rules over the map, and the learner has the
// last word. Where the map shows no sign it says nothing before the two in the
// car have said whether one stands there. It names the most dangerous first.
import { stepAt, type Moment, type Way } from './match.ts';
import type { Roads } from './pack.ts';
import { pointOn, type Place } from './places.ts';

interface Seen {
  readonly at: number;
  /** Which of the ways it is on, and where it begins and ends there, in metres from its start. */
  readonly way: number;
  readonly along: number;
  readonly until: number;
  /** Where on the ground it was the worst. */
  readonly x: number;
  readonly y: number;
  readonly name: string;
}
export type Notice =
  /** Faster than the limit of the map, and for how long, in km/h and seconds. */
  | (Seen & {
      readonly kind: 'fast';
      readonly limit: number;
      readonly speed: number;
      readonly lasted: number;
    })
  /** Never slow enough before a crossroads or a roundabout to stop for somebody who comes. It ends where the car would have stood still. */
  | (Seen & {
      readonly kind: 'couldNotStop';
      readonly place: Place;
      readonly speed: number;
      /** How long the car needs to stop from that speed, in metres. */
      readonly needs: number;
    })
  /** Never stood still at a stop sign. The slowest that the car went there, in km/h. */
  | (Seen & { readonly kind: 'rolled'; readonly place: Place; readonly speed: number })
  /** Came out on a fast road much slower than its limit, in km/h. */
  | (Seen & {
      readonly kind: 'joinedSlowly';
      readonly place: Place;
      readonly speed: number;
      readonly limit: number;
    })
  /** Braked hard, from a speed to another, in km/h. */
  | (Seen & { readonly kind: 'braked'; readonly from: number; readonly to: number });

const limits = {
  /** What a phone may be wrong by, in km/h, and for how long the car has to be too fast, in seconds. */
  speed: 3,
  lasts: 4,
  /** How long it may be slower in between and still be one time, in seconds. */
  pause: 30,
  /** How far before a lower limit a drive may still be on its way down, in metres. */
  sign: 40,
  /** How much room there usually is to stop when one sees somebody come, in metres. Before a roundabout one sees the others earlier. */
  room: { crossroads: 16.5, ring: 24 },
  /** From where before a place its speed counts, and how far before its middle the other road begins, in metres. */
  before: 40,
  edge: 5,
  /** How much slower than the limit the car may be when it has joined a fast road, in km/h. */
  joins: 30,
  /** Slower than this, in km/h, a car stands still for a phone. */
  stands: 3.5,
  /** How much of its speed a car loses in a second when it brakes hard, in metres a second, and from which speed it counts, in km/h. */
  hard: 3.4,
  brakesFrom: 25,
  /** By how much the car slows down for it to count as once, in km/h, and for how long it may keep its speed in between, in seconds. */
  slows: 12,
  keeps: 2,
  /** Over a longer or a shorter time than this, in seconds, two speeds say nothing of how hard the car braked. */
  silent: 3,
  apart: 0.9,
} as const;

/** A second before the foot brakes, and the grip of a dry road (docs/03-system/simulator-rules.md). */
const stops = { reaction: 1, grip: 0.6 };
const gravity = 9.81;

/** How far a car goes before it stands still, in metres: during the reaction, and while it brakes. */
export function stoppingDistance(kmh: number): number {
  const speed = kmh / 3.6;
  return speed * stops.reaction + speed ** 2 / (2 * stops.grip * gravity);
}

export function noticesOf(
  roads: Roads,
  ways: readonly Way[],
  places: readonly Place[],
): readonly Notice[] {
  return ways
    .flatMap((way, index) => {
      const seenAt: SeenAt = ({ at, along }, from = along, until = along) => ({
        at,
        way: index,
        along: from,
        until,
        ...pointOn(roads, way, along),
        name: roads.roadOf(stepAt(way, along)).name,
      });
      const here = places.filter((place) => place.way === index);
      return [
        ...tooFast(roads, way, seenAt),
        ...atPlaces(way, here, seenAt),
        ...hardBrakes(way, seenAt),
      ];
    })
    .sort((one, other) => one.at - other.at)
    .sort((one, other) => weightOf(other) - weightOf(one));
}

/** How much a notice says about what could have happened. The most dangerous comes first. */
function weightOf(notice: Notice): number {
  switch (notice.kind) {
    case 'rolled':
      return 90;
    case 'couldNotStop':
      return (notice.place.kind === 'ring' ? 50 : 60) + notice.needs;
    case 'joinedSlowly':
      return 50 + (notice.limit - notice.speed) / 2;
    case 'fast':
      return 40 + (notice.speed - notice.limit) * 3;
    case 'braked':
      return 30 + (notice.from - notice.to) / 2;
  }
}

/** What a moment of the way looks like in a notice, with where it begins and ends on the way. */
type SeenAt = (moment: Moment, from?: number, until?: number) => Seen;

/** Whether the car goes faster there than any limit near it, and than what a phone may be wrong by. */
export function isTooFast(roads: Roads, way: Way, { along, speed }: Moment): boolean {
  const { limit } = roads.roadOf(stepAt(way, along));
  if (limit === undefined) return false;
  // A map puts the sign of a new limit some metres wrong.
  const near = [-limits.sign, limits.sign].map(
    (by) => roads.roadOf(stepAt(way, along + by)).limit ?? 0,
  );
  return speed * 3.6 > Math.max(limit, ...near) + limits.speed;
}

function tooFast(roads: Roads, way: Way, seenAt: SeenAt): readonly Notice[] {
  const runs: Moment[][] = [];
  let run: Moment[] = [];
  const nameAt = ({ along }: Moment) => roads.roadOf(stepAt(way, along)).name;
  const end = () => {
    const before = runs.at(-1);
    const [first, last] = [run[0], before?.at(-1)];
    // Whoever slows down for a moment on the same street is still too fast there.
    if (
      first !== undefined &&
      last !== undefined &&
      first.at - last.at < limits.pause &&
      nameAt(first) === nameAt(last)
    ) {
      before!.push(...run);
    } else if (run.length > 1) runs.push(run);
    run = [];
  };
  for (const moment of steady(way)) {
    if (isTooFast(roads, way, moment)) run.push(moment);
    else end();
  }
  end();
  return runs.flatMap((all): Notice[] => {
    const lasted = Math.round(all.at(-1)!.at - all[0]!.at) + 1;
    if (lasted < limits.lasts) return [];
    const top = all.reduce((best, one) => (one.speed > best.speed ? one : best));
    const { limit } = roads.roadOf(stepAt(way, top.along));
    return [
      {
        kind: 'fast',
        limit: limit!,
        speed: Math.round(top.speed * 3.6),
        lasted,
        ...seenAt(top, all[0]!.along, all.at(-1)!.along),
      },
    ];
  });
}

function atPlaces(way: Way, places: readonly Place[], seenAt: SeenAt): readonly Notice[] {
  return places.flatMap((place): Notice[] => {
    if (place.kind === 'fastRoad') {
      const { joined, from } = place;
      if (joined === undefined || joined.speed >= joined.limit - limits.joins) return [];
      const seen = way.moments.find(({ along }) => along >= from);
      return seen === undefined
        ? []
        : [{ kind: 'joinedSlowly', place, ...joined, ...seenAt(seen) }];
    }
    if (!givesWay(place) && !mayGiveWay(place)) return [];
    const before = way.moments.filter(
      ({ along }) => along > place.from - limits.before && along <= place.from - limits.edge + 4,
    );
    const slowest = before.reduce<Moment | undefined>(
      (best, one) => (best === undefined || one.speed < best.speed ? one : best),
      undefined,
    );
    if (slowest === undefined) return [];
    const speed = Math.round(slowest.speed * 3.6);
    if (place.kind === 'crossroads' && place.rule === 'stop') {
      if (slowest.speed * 3.6 <= limits.stands) return [];
      return [{ kind: 'rolled', place, speed, ...seenAt(before.at(-1)!) }];
    }
    const needs = stoppingDistance(speed);
    if (needs <= limits.room[place.kind]) return [];
    return [
      {
        kind: 'couldNotStop',
        place,
        speed,
        needs: Math.round(needs),
        ...seenAt(slowest, slowest.along, slowest.along + needs),
      },
    ];
  });
}

/** Whether the learner gives way there to those who may come, and it is sure. */
export function givesWay(place: Place): place is Place & { kind: 'crossroads' | 'ring' } {
  return (
    place.kind === 'ring' ||
    (place.kind === 'crossroads' && ['rightHand', 'giveWay', 'stop'].includes(place.rule))
  );
}

/** Whether they give way there only if the map lacks no sign. */
const mayGiveWay = (place: Place): place is Place & { kind: 'crossroads' } =>
  place.kind === 'crossroads' && place.rule === 'noSign';

/** Whether a thing to look at counts first when the two in the car have said that no sign stands there. */
export const asksForSign = (notice: Notice): boolean =>
  notice.kind === 'couldNotStop' && mayGiveWay(notice.place);

/**
 * What the phone said of the speed, about once a second, and without a speed
 * that jumps for a single second, which is an error of the phone.
 */
function steady({ moments }: Way): readonly Moment[] {
  const said: Moment[] = [];
  for (const moment of moments) {
    if (!moment.guessed && moment.at - (said.at(-1)?.at ?? -Infinity) >= limits.apart)
      said.push(moment);
  }
  return said.map((moment, i) => {
    const [one, other] = [said[i - 1]?.speed, said[i + 1]?.speed];
    if (one === undefined || other === undefined) return moment;
    const { speed } = moment;
    const middle = Math.max(Math.min(one, other), Math.min(Math.max(one, other), speed));
    return { ...moment, speed: middle };
  });
}

/** How often the car slowed down for something, by a speed that one feels. */
export function timesSlower(way: Way): number {
  const moments = steady(way);
  let times = 0;
  let [from, low] = [0, 0];
  for (let i = 1; i <= moments.length; i += 1) {
    const goesOn =
      i < moments.length &&
      (moments[i]!.speed <= moments[low]!.speed ||
        moments[i]!.at - moments[low]!.at <= limits.keeps);
    if (goesOn && moments[i]!.speed < moments[low]!.speed) low = i;
    if (goesOn && moments[i]!.speed <= moments[from]!.speed) continue;
    if ((moments[from]!.speed - moments[low]!.speed) * 3.6 >= limits.slows) times += 1;
    [from, low] = [i, i];
  }
  return times;
}

function hardBrakes(way: Way, seenAt: SeenAt): readonly Notice[] {
  const moments = steady(way);
  const found: Notice[] = [];
  /** How much slower the car got in a second before a moment, in metres a second. */
  const lost = (i: number) => {
    const [one, other] = [moments[i - 1]!, moments[i]!];
    const lasted = other.at - one.at;
    return lasted > limits.silent ? 0 : (one.speed - other.speed) / lasted;
  };
  for (let i = 1; i < moments.length; i += 1) {
    if (lost(i) < limits.hard) continue;
    const from = i - 1;
    while (i + 1 < moments.length && lost(i + 1) > 1) i += 1;
    if (moments[from]!.speed * 3.6 < limits.brakesFrom) continue;
    found.push({
      kind: 'braked',
      from: Math.round(moments[from]!.speed * 3.6),
      to: Math.round(moments[i]!.speed * 3.6),
      ...seenAt(moments[from]!, moments[from]!.along, moments[i]!.along),
    });
  }
  return found;
}
