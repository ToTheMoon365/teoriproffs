// How the map shows a drive again (EP-024): where the car is at each moment of
// the film, and how one sees it. The film does not take the time that the drive
// took. It glides on between the places that the drive met, and goes calmly past
// each of them, so that one sees where they were. All of it is worked out before
// the car leaves, and so nothing jerks.
import { laneWide } from '@teoriproffs/simulator/route';

import type { Softness, Track } from '../../../simulator/world/round/track';

import type { LaneRoad } from './track';

export interface Shot {
  /** The second of the drive, and how far the car has come, in metres. */
  readonly second: number;
  readonly along: number;
  /** Which way the car points and which way one looks, in degrees with the clock from the north. They go on past 360, so they never leap. */
  readonly heading: number;
  readonly bearing: number;
  /** How near the ground one is, as the zoom of the map. */
  readonly zoom: number;
  /** How far to the right of the line of its road the middle of the picture lies, in metres. */
  readonly aside: number;
}

/** A piece of the way on which the car changes lanes, once or a few times. */
export interface Scene {
  /** From where to where it goes over, in metres of the way. */
  readonly changes: readonly { readonly from: number; readonly to: number }[];
  /** How far to the right of the line of the road the middle of all its lanes lies, in metres. */
  readonly middle: number;
}

/** So many metres are between two steps on the way, and so many moments has a second of the film. */
const steps = { metres: 4, second: 60 };
/** How fast the film goes, in metres of the way a second: past a place, in between, and at both ends. */
const speeds = { place: 40, least: 90, most: 300, ends: 16 };
/** At a change of lanes one comes down until one sees the lanes: how near, how fast the film goes from so far before it to so far after it and between two of them, how long before and after it one is there, and how long the road lies still in the picture, in seconds. */
const lanes = {
  ...{ zoom: 18.25, speed: 34, before: 80, after: 25, between: 90 },
  ...{ comes: 3.4, goes: 3, still: 3.6 },
};
/** How far around a place it is calm, in metres, and by how much of itself the speed changes in a second. */
const calm = { before: 42, after: 14, changes: 1.4 };
/** On so many pieces of road the film of a whole drive comes down to the lanes at most. */
const mostScenes = 6;
/** The car is many times larger on the map than on the road, and takes the bends of the road as softly as a car of that size. */
export const wideBends: Softness = { reach: 4, times: 4 };
/** How many degrees a second one turns at most where the way bends, and the car itself, as the way is over so many metres to each side, and how slowly the car goes there at least. */
const bends = [
  { degrees: 80, reach: 40, chord: 6, least: 18 },
  { degrees: 125, reach: 7, chord: 5, least: 12 },
] as const;
/** How long the way between the places takes in all, in seconds, by its metres. */
const between = { metres: 215, least: 10, most: 56 };
/** How many dp of the ground go by in a second, how near and how far one is, and how many metres a dp is at zoom 0. */
const sees = { dp: 235, near: 16.9, far: 15.2, whole: 78_271.5 };
/** Over how many seconds of the film each thing is made soft. */
const soft = { way: 0.22, heading: 0.12, bearing: 0.9, zoom: 1.25, lanes: 3.4, aside: 1.2 };

export class Tour {
  /** How long the film is, in seconds. */
  readonly lasts: number;
  private readonly along: Float32Array;
  private readonly second: Float32Array;
  private readonly heading: Float32Array;
  private readonly bearing: Float32Array;
  private readonly zoom: Float32Array;
  private readonly aside: Float32Array;

  /** The way, the places that the film is calm at, in metres of the way, how far north it is, in degrees, and where it comes down to the lanes. */
  constructor(way: Track, places: readonly number[], north: number, scenes: readonly Scene[] = []) {
    const times = timesOn(way, places, scenes);
    this.lasts = times.at(-1) ?? 0;
    const count = Math.ceil(this.lasts * steps.second) + 1;
    const along = new Float32Array(count);
    let step = 0;
    for (let i = 0; i < count; i += 1) {
      const time = Math.min(i / steps.second, this.lasts);
      while (step < times.length - 2 && times[step + 1]! <= time) step += 1;
      const [from, to] = [times[step]!, times[step + 1] ?? this.lasts];
      const part = to > from ? (time - from) / (to - from) : 0;
      along[i] = Math.min((step + part) * steps.metres, way.long);
    }
    this.along = blurred(along, soft.way, true);
    this.second = this.along.map((at) => way.second(at));
    this.heading = blurred(
      this.points((at) => way.angle(at, 5)),
      soft.heading,
    );
    this.bearing = blurred(
      this.points((at) => way.course(at, 9)),
      soft.bearing,
    );
    const metres = sees.whole * Math.cos((north * Math.PI) / 180);
    const zoom = this.along.map((at, i) => {
      const [one, other] = [this.along[i - 1] ?? at, this.along[i + 1] ?? at];
      const speed = Math.max(((other - one) * steps.second) / 2, 1);
      return Math.min(Math.max(Math.log2((metres * sees.dp) / speed), sees.far), sees.near);
    });
    // The road lies still in the picture while the car goes over from one lane to the next.
    const near = new Float32Array(count);
    const aside = this.along.map((at) => way.aside(at));
    for (const { changes, middle } of scenes) {
      const [first, last] = [changes[0], changes.at(-1)];
      if (first === undefined || last === undefined) continue;
      const [begins, ends] = [this.timeOf(first.from), this.timeOf(last.to)];
      const fills = (list: Float32Array, value: number, from: number, to: number) =>
        list.fill(value, ...[from, to].map((time) => Math.max(Math.round(time * steps.second), 0)));
      fills(near, 1, begins - lanes.comes, ends + lanes.goes);
      fills(aside, middle, begins - lanes.still, ends + lanes.still);
    }
    const nears = blurred(near, soft.lanes);
    this.zoom = blurred(zoom, soft.zoom).map(
      (far, i) => far + Math.max(lanes.zoom - far, 0) * nears[i]!,
    );
    this.aside = blurred(aside, soft.aside);
  }

  /** Which way something points at each moment, in degrees with the clock from the north that never leap. */
  private points(angleAt: (along: number) => number): Float32Array {
    let turned = 0;
    let last: number | undefined;
    return this.along.map((at) => {
      const next = 90 - (angleAt(at) * 180) / Math.PI;
      turned += last === undefined ? next : shortest(next - last);
      last = next;
      return turned;
    });
  }

  /** What one sees so many seconds into the film. */
  at(time: number): Shot {
    const here = Math.min(Math.max(time, 0) * steps.second, this.along.length - 1);
    const i = Math.min(Math.floor(here), Math.max(this.along.length - 2, 0));
    const mix = (list: Float32Array) =>
      list[i]! + ((list[i + 1] ?? list[i]!) - list[i]!) * (here - i);
    return {
      second: mix(this.second),
      along: mix(this.along),
      heading: mix(this.heading),
      bearing: mix(this.bearing),
      zoom: mix(this.zoom),
      aside: mix(this.aside),
    };
  }

  /** When in the film the drive has come to a second. */
  time(second: number): number {
    return this.when(this.second, second);
  }

  /** When in the film the car has come so far, in metres. */
  timeOf(along: number): number {
    return this.when(this.along, along);
  }

  private when(list: Float32Array, value: number): number {
    let [low, high] = [0, list.length - 1];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (list[middle]! <= value) low = middle;
      else high = middle;
    }
    const [from, to] = [list[low]!, list[high]!];
    const part = to > from ? Math.min(Math.max((value - from) / (to - from), 0), 1) : 0;
    return (low + part * (high - low)) / steps.second;
  }
}

/** Where the film comes down to the lanes: the pieces of road on which the car went over most often, in the order of the way. */
export function scenesOn(
  roads: readonly LaneRoad[],
  way: Track,
  most = mostScenes,
): readonly Scene[] {
  return [...roads]
    .sort((one, other) => other.changes.length - one.changes.length)
    .slice(0, most)
    .sort((one, other) => way.on(one.way, one.from) - way.on(other.way, other.from))
    .map(({ way: of, count, halves, changes }) => ({
      changes: changes.map(({ from, to }) => ({ from: way.on(of, from), to: way.on(of, to) })),
      middle: ((halves - count) / 2) * laneWide,
    }));
}

/** When the film has come to each step of the way. It speeds up and slows down as softly as it can. */
function timesOn(way: Track, places: readonly number[], scenes: readonly Scene[]): Float32Array {
  const { long } = way;
  const count = Math.max(Math.ceil(long / steps.metres), 1) + 1;
  const lasts = Math.min(Math.max(long / between.metres, between.least), between.most);
  const quick = Math.min(Math.max(long / lasts, speeds.least), speeds.most);
  const speed = new Float32Array(count).fill(quick);
  const slows = (from: number, to: number, most: number) => {
    const first = Math.max(Math.ceil(from / steps.metres), 0);
    for (let i = first; i <= to / steps.metres && i < count; i += 1) {
      speed[i] = Math.min(speed[i]!, most);
    }
  };
  for (const at of places) slows(at - calm.before, at + calm.after, speeds.place);
  for (const { changes } of scenes) {
    const [first, last] = [changes[0], changes.at(-1)];
    if (first !== undefined && last !== undefined) slows(first.from, last.to, lanes.between);
    for (const { from, to } of changes) slows(from - lanes.before, to + lanes.after, lanes.speed);
  }
  for (let i = 0; i < count; i += 1) {
    const at = i * steps.metres;
    for (const { degrees, reach, chord, least } of bends) {
      const [before, after] = [at - reach, at + reach].map((one) => way.angle(one, chord));
      const bend = Math.abs(shortest(((after! - before!) * 180) / Math.PI)) / (2 * reach);
      speed[i] = Math.min(speed[i]!, Math.max(degrees / Math.max(bend, 1e-6), least));
    }
  }
  [speed[0], speed[count - 1]] = [speeds.ends, speeds.ends];
  const more = steps.metres * calm.changes;
  for (let i = 1; i < count; i += 1) speed[i] = Math.min(speed[i]!, speed[i - 1]! + more);
  for (let i = count - 2; i >= 0; i -= 1) speed[i] = Math.min(speed[i]!, speed[i + 1]! + more);
  const times = new Float32Array(count);
  for (let i = 1; i < count; i += 1) {
    times[i] = times[i - 1]! + (2 * steps.metres) / (speed[i - 1]! + speed[i]!);
  }
  return times;
}

/** Each number as a mean of those around it in time, three times over. What has two ends that count begins and ends there. */
function blurred(list: Float32Array, seconds: number, hasEnds = false): Float32Array {
  const reach = Math.max(Math.round(seconds * steps.second), 1);
  let from = list;
  for (let time = 0; time < 3; time += 1) {
    const sums = new Float64Array(from.length + 1);
    for (let i = 0; i < from.length; i += 1) sums[i + 1] = sums[i]! + from[i]!;
    const next = new Float32Array(from.length);
    const last = from.length - 1;
    for (let i = 0; i <= last; i += 1) {
      const wide = hasEnds ? Math.min(reach, i, last - i) : reach;
      const [one, other] = [Math.max(i - wide, 0), Math.min(i + wide, last)];
      // Before the first number it was as that, and so it is after the last one.
      const around = (i - wide - one) * -from[0]! + (i + wide - other) * from[last]!;
      next[i] = (sums[other + 1]! - sums[one]! + around) / (2 * wide + 1);
    }
    from = next;
  }
  return from;
}

/** A turn of some degrees, the short way round. */
export const shortest = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;
