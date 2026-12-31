// A drive that nobody made, for the tests and for the example: a way through
// real streets, driven as a learner drives, and what a phone would say of it
// once a second, some metres wrong. A real drive never comes here (EP-024).
import {
  laneWide,
  leftAtSlip,
  meetingOf,
  middleOf,
  placesOf,
  pointOn,
  ringLaneWide,
  slipLaneOf,
  slipsOn,
  stepAt,
  turnBetween,
  type Felt,
  type Fix,
  type Moment,
  type Roads,
  type Way,
} from '@teoriproffs/simulator/route';

export interface Stop {
  readonly north: number;
  readonly east: number;
  /** For how long the car stands there, in seconds. */
  readonly stands: number;
}
/** Something that the learner does wrong between two places of the way, in metres from its start. */
export type Slip =
  /** Drives faster than the limit, by so many km/h. */
  | { readonly kind: 'fast'; readonly from: number; readonly to: number; readonly over: number }
  /** Does not slow down for the crossroads there, so fast in km/h. */
  | { readonly kind: 'blind'; readonly from: number; readonly to: number; readonly speed: number }
  /** Brakes late and hard there, down to a speed in km/h. */
  | { readonly kind: 'late'; readonly at: number; readonly to: number };

/** Goes over to another lane, which counts from the right, between two places of the way, and stays there until the next one. Without a lane it goes back to where it drives else. */
export interface Change {
  readonly from: number;
  readonly to: number;
  readonly lane?: number;
}

/** How wrong a phone is: how far its places are off, in metres, for how long they are wrong in the same way, in seconds, and how much each one shakes. */
interface Phone {
  readonly wrong: number;
  readonly lasts: number;
  readonly shakes: number;
}

interface Driven {
  /** The way as it was driven, what the phone says of its places, and how its gyroscope felt the car turn. */
  readonly way: Way;
  readonly fixes: readonly Fix[];
  readonly felt: readonly Felt[];
}

/** Drives through every stop second by second, or gives nothing when no road leads to one of them. */
export function driven(
  roads: Roads,
  stops: readonly Stop[],
  {
    seed,
    slips,
    changes = [],
    phone,
  }: {
    readonly seed: number;
    readonly slips: readonly Slip[];
    readonly changes?: readonly Change[];
    readonly phone: Phone;
  },
): Driven | undefined {
  const random = numbers(seed);
  const found = through(roads, stops);
  if (found === undefined) return undefined;
  const { steps, ends } = found;
  const starts = [0];
  for (const step of steps) starts.push((starts.at(-1) ?? 0) + roads.step(step).length);
  const road: Way = { steps, starts, moments: [{ at: 0, along: 0, speed: 0, guessed: false }] };
  const waits = waitsOn(roads, road, random);
  ends.forEach((end, i) => {
    const isLast = i === ends.length - 1;
    // The last stop is where the way ends, and the others are on it.
    waits.set(Math.floor(starts[end + 1] ?? 0) - (isLast ? 1 : 2), stops[i + 1]?.stands ?? 0);
  });
  const moments = drive(road, pacesOn(roads, road, waits, slips), waits, stops[0]?.stands ?? 0);
  const way = { steps, starts, moments };
  const path = pathOf(roads, way, changes);
  return { way, fixes: heard(roads, way, path, phone, random), felt: felt(path, way) };
}

/** Even numbers between 0 and 1, the same for the same seed. */
export function numbers(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** The quickest way through every stop, as steps of the roads, and where on it each stop is. */
function through(
  roads: Roads,
  [first, ...others]: readonly Stop[],
): { steps: readonly number[]; ends: readonly number[] } | undefined {
  if (first === undefined) return undefined;
  const steps: number[] = [];
  const ends: number[] = [];
  let [from] = stepsNear(roads, first);
  for (const stop of others) {
    const part = quickest(roads, from, new Set(stepsNear(roads, stop)));
    if (part === undefined) return undefined;
    steps.push(...(steps.length === 0 ? part : part.slice(1)));
    ends.push(steps.length - 1);
    from = steps.at(-1) ?? from;
  }
  return { steps, ends };
}

/** The steps at a stop: the nearest one, and those as near, such as the same road the other way. */
function stepsNear(roads: Roads, { north, east }: Stop): [number, ...number[]] {
  const { x, y } = roads.placeOf(north, east);
  const [nearest, ...others] = roads.near(x, y, 60).sort((one, other) => one.away - other.away);
  if (nearest === undefined) throw new Error(`no road at ${String(north)}, ${String(east)}`);
  const near = others.filter(({ away }) => away < nearest.away + 3);
  return [nearest.step, ...near.map(({ step }) => step)];
}

/** The quickest way from a step to one of several, with a cost for each turn and a high one for turning back. */
function quickest(roads: Roads, from: number, to: ReadonlySet<number>): number[] | undefined {
  const done = new Set<number>();
  const before = new Map<number, number>();
  const open = new Map([[from, 0]]);
  while (open.size > 0) {
    let [step, least] = [from, Infinity];
    for (const [one, time] of open) if (time < least) [step, least] = [one, time];
    if (to.has(step)) {
      const steps = [step];
      for (let last = before.get(step); last !== undefined; last = before.get(last))
        steps.push(last);
      return steps.reverse();
    }
    open.delete(step);
    done.add(step);
    const here = roads.step(step);
    for (const next of roads.from(here.to)) {
      if (done.has(next)) continue;
      const on = roads.step(next);
      const { kind, limit } = roads.roadOf(next);
      const yard = kind === 'service' || kind === 'aisle' ? 3 : 1;
      const turns = on.to === here.from ? 60 : on.road === here.road ? 0 : 1;
      const time = least + (on.length / ((limit ?? 40) / 3.6)) * yard + turns;
      if (time >= (open.get(next) ?? Infinity)) continue;
      open.set(next, time);
      before.set(next, step);
    }
  }
  return undefined;
}

/** Where on the way the car has to wait for others, in whole metres, and for how long. */
function waitsOn(roads: Roads, { steps, starts }: Way, random: () => number): Map<number, number> {
  const waits = new Map<number, number>();
  steps.forEach((step, i) => {
    const { to, with: along } = roads.step(step);
    const at = Math.floor(starts[i + 1] ?? 0);
    const there = roads.marksAt(to);
    const isTheirs =
      there.includes('signals') || there.includes(along ? 'signalsWith' : 'signalsAgainst');
    if (isTheirs && random() < 0.45) waits.set(Math.max(1, at - 4), 8 + random() * 25);
    if (there.includes(along ? 'giveWayWith' : 'giveWayAgainst') && random() < 0.4)
      waits.set(Math.max(1, at - 1), 2 + random() * 5);
  });
  return waits;
}

/** How fast the learner goes at each metre of the way, in metres a second. */
function pacesOn(
  roads: Roads,
  way: Way,
  waits: ReadonlyMap<number, number>,
  slips: readonly Slip[],
): (along: number) => number {
  const { steps, starts } = way;
  const whole = starts.at(-1) ?? 0;
  const paces = new Float64Array(Math.ceil(whole) + 1).fill(Infinity);
  const paceAt = (at: number) => paces[at] ?? Infinity;
  const atMost = (from: number, to: number, kmh: number) => {
    for (let at = Math.max(0, Math.floor(from)); at <= Math.min(whole, to); at += 1)
      paces[at] = Math.min(paceAt(at), kmh / 3.6);
  };

  steps.forEach((step, i) => {
    const [begins, ends] = [starts[i] ?? 0, starts[i + 1] ?? 0];
    const { limit, kind, ring } = roads.roadOf(step);
    const isYard = kind === 'service' || kind === 'aisle';
    for (let at = Math.floor(begins); at <= ends; at += 1) {
      const slip = slips.find((one) => one.kind === 'fast' && at >= one.from && at <= one.to);
      const over = slip?.kind === 'fast' ? slip.over : -2.5;
      atMost(at, at, isYard ? 14 : ring ? 24 : (limit ?? 40) + over);
    }
    const next = steps[i + 1];
    if (next === undefined) return;
    const turn = Math.abs(turnBetween(roads.step(step).bearing, roads.step(next).bearing));
    if (turn > 0.6) atMost(ends - 3, ends + 5, 18);
  });
  for (const at of waits.keys()) atMost(at, at, 0.54);
  // A careful driver can stop where somebody else may have to go first.
  for (const place of placesOf(roads, [way])) {
    if (place.kind !== 'crossroads') continue;
    const { kind } = roads.roadOf(stepAt(way, place.from - 5));
    const isSmall = ['street', 'residential', 'walkingSpeed', 'service', 'aisle'].includes(kind);
    // Where a main road begins its sign stands there, although the map does not say who gives way.
    const begins = roads.roadOf(stepAt(way, place.to + 5)).mainRoad;
    const mayWait =
      ['noSign', 'giveWay', 'stop'].includes(place.rule) ||
      (place.rule === 'unknown' && isSmall && !begins);
    if (!mayWait) continue;
    const isBlind = slips.some(
      (slip) => slip.kind === 'blind' && place.from >= slip.from && place.from <= slip.to,
    );
    if (!isBlind) atMost(place.from - 16, place.from - 2, 21);
  }
  for (const slip of slips) if (slip.kind === 'late') paces[Math.floor(slip.at)] = slip.to / 3.6;

  // It takes time to slow down and to speed up.
  for (let at = paces.length - 2; at >= 0; at -= 1) {
    const isLate = slips.some((slip) => slip.kind === 'late' && at < slip.at && at > slip.at - 25);
    const brakes = isLate ? 6.5 : 1.9;
    paces[at] = Math.min(paceAt(at), Math.sqrt(paceAt(at + 1) ** 2 + 2 * brakes));
  }
  for (let at = 1; at < paces.length; at += 1)
    paces[at] = Math.min(paceAt(at), Math.sqrt(paceAt(at - 1) ** 2 + 2 * 1.4));
  return (along) => Math.max(0.4, paceAt(Math.floor(along)));
}

/** Where the car is at each second. */
function drive(
  { starts }: Way,
  paceAt: (along: number) => number,
  waits: ReadonlyMap<number, number>,
  stands: number,
): readonly Moment[] {
  const whole = starts.at(-1) ?? 0;
  const moments: Moment[] = [];
  let [along, at] = [1, 0];
  for (; at < stands; at += 1) moments.push({ at, along, speed: 0, guessed: false });
  const waited = new Set<number>();
  while (along < whole - 1.5 && at < 20_000) {
    const speed = paceAt(along);
    moments.push({ at, along, speed, guessed: false });
    const wait = [...waits].find(
      ([place]) => !waited.has(place) && place >= along && place < along + speed,
    );
    if (wait === undefined) along += speed;
    else {
      const [place, lasts] = wait;
      waited.add(place);
      along = place;
      for (let i = 0; i < lasts; i += 1) {
        at += 1;
        moments.push({ at, along, speed: 0, guessed: false });
      }
    }
    at += 1;
  }
  return moments;
}

/** Where the car itself drives, metre by metre. */
type Path = readonly { readonly x: number; readonly y: number }[];

/** Softly through the corners of the map, on the right half of a road for both ways, and in the middle of its lane on others. */
function pathOf(roads: Roads, way: Way, changes: readonly Change[]): Path {
  const metres = Array.from({ length: Math.ceil(way.starts.at(-1) ?? 0) + 1 }, (_, i) => i);
  const softly = (values: readonly number[], reach: number) =>
    [1, 2].reduce((list) => means(list, reach), values);
  const spots = metres.map((along) => pointOn(roads, way, along));
  const [x, y] = [
    softly(
      spots.map((spot) => spot.x),
      6,
    ),
    softly(
      spots.map((spot) => spot.y),
      6,
    ),
  ];
  const leftIn = (along: number, lane?: number) => {
    const step = stepAt(way, along);
    const lanes = roads.lanesOf(step);
    const { oneWay, ring } = roads.roadOf(step);
    if (lanes === undefined) return oneWay ? 0 : -1.7;
    return middleOf(lanes, lane ?? lanes.right + 1) * (ring ? ringLaneWide / laneWide : 1);
  };
  const drives = metres.map((along) => leftIn(along));
  // On to a great road and off it by the lane beside it, as a calm driver does.
  for (const slip of slipsOn(roads, [way])) {
    const meeting = meetingOf(roads, way, slip);
    const lane = meeting && slipLaneOf(way, slip, meeting);
    if (meeting === undefined || lane === undefined) continue;
    for (let along = Math.ceil(lane.from); along <= lane.to; along += 1) {
      drives[along] = leftAtSlip(slip, lane, meeting, along);
    }
  }
  changes.forEach(({ from, to, lane }, i) => {
    if (lane === undefined) return;
    const until = changes[i + 1]?.to ?? to;
    // Over to the lane on this change, and back from it on the next.
    for (let along = from; along <= until; along += 1) {
      const goes = Math.min((along - from) / (to - from), 1);
      const comes = Math.max((along - (changes[i + 1]?.from ?? Infinity)) / (to - from), 0);
      const part = glide(goes) - glide(Math.min(comes, 1));
      drives[along] = (drives[along] ?? 0) + part * (leftIn(along, lane) - leftIn(along));
    }
  });
  const left = softly(drives, 12);
  return metres.map((i) => {
    const [before, after] = [Math.max(i - 2, 0), Math.min(i + 2, metres.length - 1)];
    const [east, north] = [(x[after] ?? 0) - (x[before] ?? 0), (y[after] ?? 0) - (y[before] ?? 0)];
    const aside = (left[i] ?? 0) / Math.max(Math.hypot(east, north), 1e-6);
    return { x: (x[i] ?? 0) - north * aside, y: (y[i] ?? 0) + east * aside };
  });
}

/** Softly from 0 to 1. */
const glide = (part: number): number => part - Math.sin(2 * Math.PI * part) / (2 * Math.PI);

/** Each number as the mean of those around it. */
function means(list: readonly number[], reach: number): readonly number[] {
  const sums = [0];
  for (const value of list) sums.push((sums.at(-1) ?? 0) + value);
  return list.map((_, i) => {
    const wide = Math.min(reach, i, list.length - 1 - i);
    return ((sums[i + wide + 1] ?? 0) - (sums[i - wide] ?? 0)) / (2 * wide + 1);
  });
}

/** Where the car is after so many metres, and which way it points, in radians against the clock from the east. */
function poseOn(path: Path, along: number): { x: number; y: number; angle: number } {
  const at = (metre: number) => {
    const here = Math.min(Math.max(metre, 0), path.length - 1);
    const [one, other] = [path[Math.floor(here)], path[Math.ceil(here)]];
    if (one === undefined || other === undefined) throw new Error('The way has no such metre.');
    const part = here - Math.floor(here);
    return { x: one.x + part * (other.x - one.x), y: one.y + part * (other.y - one.y) };
  };
  const [before, after] = [at(along - 2), at(along + 2)];
  return { ...at(along), angle: Math.atan2(after.y - before.y, after.x - before.x) };
}

/** How fast the car itself goes at each moment: so far on its own path from a second before to a second after. In the inner lane of a roundabout that is less than on the line of the map. */
function speedsOn(path: Path, moments: readonly Moment[]): readonly number[] {
  const gone = [0];
  path.slice(1).forEach(({ x, y }, i) => {
    const before = path[i] ?? { x, y };
    gone.push((gone[i] ?? 0) + Math.hypot(x - before.x, y - before.y));
  });
  const goneAt = (along: number) => {
    const [one, other] = [gone[Math.floor(along)] ?? 0, gone[Math.ceil(along)] ?? 0];
    return one + (along - Math.floor(along)) * (other - one);
  };
  return moments.map((moment, i) => {
    const [before, after] = [moments[i - 1] ?? moment, moments[i + 1] ?? moment];
    return (goneAt(after.along) - goneAt(before.along)) / Math.max(after.at - before.at, 1);
  });
}

/** What a phone says of a way. Its error wanders slowly: it is wrong in the same way for a while. */
function heard(
  roads: Roads,
  way: Way,
  path: Path,
  { wrong, lasts, shakes }: Phone,
  random: () => number,
): readonly Fix[] {
  const keeps = Math.exp(-1 / lasts);
  const bell = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  let [errorEast, errorNorth] = [0, 0];
  const goes = speedsOn(path, way.moments);
  return way.moments.map(({ at, along }, i): Fix => {
    const speed = goes[i] ?? 0;
    errorEast = errorEast * keeps + bell() * wrong * Math.sqrt(1 - keeps ** 2);
    errorNorth = errorNorth * keeps + bell() * wrong * Math.sqrt(1 - keeps ** 2);
    const { x, y, angle } = poseOn(path, along);
    const [north, east] = earthOf(
      roads,
      x + errorEast + bell() * shakes,
      y + errorNorth + bell() * shakes,
    );
    const said = Math.max(0, speed + bell() * (speed > 0 ? 0.18 : 0.08));
    const heading = 90 - (angle * 180) / Math.PI + bell() * 0.6;
    return {
      at,
      north,
      east,
      speed: Math.round(said * 100) / 100,
      heading: speed > 1 ? (Math.round(heading * 10) / 10 + 720) % 360 : undefined,
      accuracy: Math.round(Math.max(3, wrong * 1.1)),
    };
  });
}

/** So many times a second the phone sums up how the car has turned. */
export const sums = 5;
/** How far from zero a gyroscope is when nothing turns, in radians a second, and how much later than what it feels the places come, in seconds. */
const gyroscope = { zero: 0.004, late: 0.3 };

/** How the car turned, as the gyroscope of the phone feels it. */
function felt(path: Path, { moments }: Way): readonly Felt[] {
  const last = moments.at(-1)?.at ?? 0;
  const angleAt = (second: number) => {
    const at = Math.min(Math.max(second, 0), last);
    const [one, other] = [moments[Math.floor(at)], moments[Math.ceil(at)]];
    const along = one === undefined ? 0 : one.along;
    const far = (other?.along ?? along) - along;
    return poseOn(path, along + (at - Math.floor(at)) * far).angle;
  };
  return Array.from({ length: Math.floor(last * sums) }, (_, i) => {
    const at = (i + 1) / sums;
    const turned = turnBetween(
      angleAt(at + gyroscope.late - 1 / sums),
      angleAt(at + gyroscope.late),
    );
    return { at, turned: turned + gyroscope.zero / sums };
  });
}

/** The place on the earth, by the two places that the roads themselves know. */
function earthOf(roads: Roads, x: number, y: number): readonly [north: number, east: number] {
  const [one, other] = [roads.placeOf(57, 11), roads.placeOf(58, 12)];
  return [57 + (y - one.y) / (other.y - one.y), 11 + (x - one.x) / (other.x - one.x)];
}
