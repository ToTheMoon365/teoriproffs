// What to look at after a drive (EP-024): what the phone itself measured, next
// to what the map says of the place. It speaks only when it is sure. A second
// over the limit, a queue, a red light and a slow car ahead are no mistakes, and
// neither is what a phone or a map may be wrong by. It never says that somebody
// broke a rule, because the sign on the street rules over the map, and the
// learner has the last word. Where the map shows no sign it says nothing before
// the two in the car have said whether one stands there. The most dangerous
// comes first.
import { isHeld, type Held } from './held.ts';
import { pointOn, stepAt, type Moment, type Way } from './match.ts';
import { turnBetween, type Roads } from './pack.ts';
import type { Place } from './places.ts';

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
  /** Came out on a fast road much slower than its limit, in km/h, and sped up first there, to a speed. */
  | (Seen & {
      readonly kind: 'joinedSlowly';
      readonly place: Place;
      readonly speed: number;
      readonly limit: number;
      readonly later: number;
    })
  /** Braked hard, from a speed to another, in km/h. */
  | (Seen & { readonly kind: 'braked'; readonly from: number; readonly to: number });

const limits = {
  /**
   * How much faster than the limit the car has to go before it counts, in km/h.
   * The speedometer never shows less than the car drives (UN Regulation 39), so
   * whoever drives so much over it has seen that.
   */
  speed: 5,
  /** For how long, in seconds, and how much in all: the seconds times the km/h over the limit. */
  lasts: 4,
  sum: 60,
  /** How long it may be slower in between and still be one time, in seconds. */
  pause: 30,
  /** How far before and after a new limit both of them hold, in metres. The map puts its sign some metres wrong, and it takes a while to slow down. */
  sign: 80,
  /** Another road beside it so near, in metres, and in the same way, in radians, may be the one that the car is on. */
  beside: 18,
  same: 0.35,
  /** How much room there usually is to stop when one sees somebody come, in metres. Before a roundabout one sees the others earlier. */
  room: { crossroads: 19, ring: 24 },
  /** From where before a place its speed counts, and how far before its middle the other road begins, in metres. */
  before: 40,
  edge: 5,
  /** How much slower than the limit the car may be when it has joined a fast road, in km/h, and within how many metres. */
  joins: 35,
  joined: 250,
  /** Whoever never came up to this there, in km/h, was in a queue. */
  queue: 40,
  /** Whoever speeds up by so much, in km/h, in so many seconds after that had a free road. */
  rises: 20,
  soon: 30,
  /** Slower than this, in km/h, a car stood still for a phone, whose speed comes late. Up to the other it may have. */
  stands: 3.5,
  rolls: 9,
  /** How much of its speed a car loses in a second when it brakes hard, in metres a second, and from which speed it counts, in km/h. */
  hard: 4,
  brakesFrom: 25,
  /** Over how many seconds, because a phone gives each speed a little wrong. */
  over: 1.8,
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
  held: readonly Held[] = [],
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
        ...here.flatMap((place) => atPlace(roads, way, place, held, seenAt) ?? []),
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

/** How many km/h the car goes over every limit near it, or less than none, and nothing where the map has no limit. */
function overAt(roads: Roads, way: Way, { along, speed }: Moment): number | undefined {
  const { limit } = roads.roadOf(stepAt(way, along));
  if (limit === undefined) return undefined;
  const near = [-limits.sign, limits.sign].map(
    (by) => roads.roadOf(stepAt(way, along + by)).limit ?? 0,
  );
  const over = speed * 3.6 - Math.max(limit, ...near);
  return over <= limits.speed ? over : Math.min(over, speed * 3.6 - besides(roads, way, along));
}

/** The highest limit of the roads that run beside the way there. A phone cannot always tell which one of them the car is on. */
function besides(roads: Roads, way: Way, along: number): number {
  const { x, y } = pointOn(roads, way, along);
  const { bearing } = roads.step(stepAt(way, along));
  return Math.max(
    0,
    ...roads
      .near(x, y, limits.beside)
      .filter(({ step }) => Math.abs(turnBetween(bearing, roads.step(step).bearing)) < limits.same)
      .map(({ step }) => roads.roadOf(step).limit ?? 0),
  );
}

/** Whether the car goes so much too fast there that it may count. */
export const isTooFast = (roads: Roads, way: Way, moment: Moment): boolean =>
  (overAt(roads, way, moment) ?? 0) > limits.speed;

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
    const seconds = all.map(({ at }, i) =>
      Math.min(i === 0 ? 1 : at - all[i - 1]!.at, limits.silent),
    );
    const lasted = Math.round(seconds.reduce((sum, one) => sum + one, 0));
    const much = all.reduce(
      (sum, moment, i) => sum + (overAt(roads, way, moment) ?? 0) * seconds[i]!,
      0,
    );
    if (lasted < limits.lasts || much < limits.sum) return [];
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

function atPlace(
  roads: Roads,
  way: Way,
  place: Place,
  held: readonly Held[],
  seenAt: SeenAt,
): Notice | undefined {
  if (place.kind === 'joins') {
    const joined = joinedAt(roads, way, place, held);
    if (joined === undefined || joined.speed >= joined.limit - limits.joins) return undefined;
    return { kind: 'joinedSlowly', place, ...joined, ...seenAt(momentAt(way, place.from)) };
  }
  if ((!givesWay(place) && !mayGiveWay(place)) || merges(place)) return undefined;
  const slowest = slowestBefore(way, place);
  if (slowest === undefined) return undefined;
  const speed = Math.round(slowest.speed * 3.6);
  if (place.kind === 'crossroads' && place.rule === 'stop') {
    if (slowest.speed * 3.6 <= limits.rolls) return undefined;
    return { kind: 'rolled', place, speed, ...seenAt(slowest) };
  }
  const needs = stoppingDistance(speed);
  if (needs <= limits.room[place.kind]) return undefined;
  return {
    kind: 'couldNotStop',
    place,
    speed,
    needs: Math.round(needs),
    ...seenAt(slowest, slowest.along, slowest.along + needs),
  };
}

const momentAt = ({ moments }: Way, along: number): Moment =>
  moments.find((moment) => moment.along >= along) ?? moments.at(-1)!;

/** The slowest that the car went at a place, in km/h. */
export function slowestAt(way: Way, place: Place): number | undefined {
  const { from, to } = place;
  const there = way.moments.filter(
    ({ along }) => along > from - limits.before && along <= to + limits.edge,
  );
  return there.length === 0
    ? undefined
    : Math.round(3.6 * Math.min(...there.map(({ speed }) => speed)));
}

/** When the car was the slowest just before a place, and until it is in it, because the speed of a phone comes late. */
function slowestBefore({ moments }: Way, { from }: Place): Moment | undefined {
  return moments
    .filter(({ along }) => along > from - limits.before && along <= from + limits.edge)
    .reduce<Moment | undefined>(
      (best, one) => (best === undefined || one.speed < best.speed ? one : best),
      undefined,
    );
}

/**
 * How fast the car was when it had joined a fast road, the limit there, and how
 * fast it was soon after. It is nothing where the others may have held it back:
 * only whoever speeds up at once on the great road had it free.
 */
export function joinedAt(
  roads: Roads,
  way: Way,
  { from, way: index }: Place,
  held: readonly Held[],
): { speed: number; limit: number; later: number } | undefined {
  const until = from + limits.joined;
  const { limit } = roads.roadOf(stepAt(way, until));
  const after = way.moments.filter(({ along }) => along >= from && along <= until);
  const last = after.at(-1);
  if (last === undefined || limit === undefined) return undefined;
  const soon = way.moments.filter(({ at }) => at > last.at && at <= last.at + limits.soon);
  const fastest = (moments: readonly Moment[]) =>
    Math.round(3.6 * Math.max(0, ...moments.map(({ speed }) => speed)));
  const [speed, later] = [fastest(after), fastest(soon)];
  if (speed >= limit - limits.joins) return { speed, limit, later };
  const wasFree =
    speed >= limits.queue && later >= speed + limits.rises && later >= limit - limits.rises;
  return wasFree && !isHeld(held, index, from - 300, until) ? { speed, limit, later } : undefined;
}

/** Whether the app can say how a place went, where they had to give way. At a stop sign a phone cannot tell a short stop from none. */
export function isJudged(way: Way, place: Place): boolean {
  if (!givesWay(place) || merges(place)) return false;
  const slowest = slowestBefore(way, place);
  if (slowest === undefined) return false;
  if (place.kind !== 'crossroads' || place.rule !== 'stop') return true;
  const speed = slowest.speed * 3.6;
  return speed <= limits.stands || speed > limits.rolls;
}

/** Whether the learner gives way there to those who may come, and it is sure. */
export function givesWay(place: Place): place is Place & { kind: 'crossroads' | 'ring' } {
  return (
    place.kind === 'ring' ||
    (place.kind === 'crossroads' && ['rightHand', 'giveWay', 'stop'].includes(place.rule))
  );
}

/** Whether two roads only run together there, so that one gives way without a need to stop. */
const merges = (place: Place): boolean =>
  place.kind === 'crossroads' &&
  place.rule === 'giveWay' &&
  place.turn === 'straight' &&
  !place.arms.some((turn) => Math.abs(turn) > 0.6 && Math.abs(turn) < 2.5);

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

/** Every time that the car lost much of its speed in two seconds. One second alone may be an error of the phone. */
function hardBrakes(way: Way, seenAt: SeenAt): readonly Notice[] {
  const moments = steady(way);
  const found: Notice[] = [];
  /** How much slower the car got in a second between two moments, in metres a second. */
  const lost = (one: number, other: number) => {
    const lasted = moments[other]!.at - moments[one]!.at;
    return lasted > limits.silent ? 0 : (moments[one]!.speed - moments[other]!.speed) / lasted;
  };
  for (let i = 2; i < moments.length; i += 1) {
    if (moments[i]!.at - moments[i - 2]!.at < limits.over || lost(i - 2, i) < limits.hard) continue;
    let from = i - 2;
    while (from > 0 && lost(from - 1, from) > 1) from -= 1;
    while (i + 1 < moments.length && lost(i, i + 1) > 1) i += 1;
    if (moments[from]!.speed * 3.6 < limits.brakesFrom) continue;
    found.push({
      kind: 'braked',
      from: Math.round(moments[from]!.speed * 3.6),
      to: Math.round(moments[i]!.speed * 3.6),
      ...seenAt(moments[from]!, moments[from]!.along, moments[i]!.along),
    });
    // The next one begins first where this one has ended.
    i += 1;
  }
  return found;
}
