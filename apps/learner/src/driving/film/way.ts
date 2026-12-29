// The way that the car took on its roads, for the films of a drive (EP-024). On
// a street for both ways it drives on the right half. Where a road has more than
// one lane it drives in the right one of those that go on with the road, for that
// is where one drives (3 kap. 7 § trafikförordningen), until the phone felt that
// it went over to another one.
import {
  middleOf,
  pointOn,
  type Change,
  type Lanes,
  type Road,
  type Roads,
  type Spot,
  type Way,
} from '@teoriproffs/simulator/route';

import { spotsOf } from '../route/drawing';

/** One of the ways of the drive, in the middle of its roads. The phone may have lost the car between two of them. */
export interface FilmWay {
  /** The metres east and north of one corner after the other. */
  readonly line: readonly number[];
  /** How far to the right of that line the car drives, at each of its corners, in metres. */
  readonly aside: readonly number[];
  /** Where the first corner is on the way, in metres from its start. */
  readonly from: number;
  /** Second, metres along the way and metres a second, one moment after the other. */
  readonly moments: readonly number[];
}

/** A piece of road around one change of lanes or more, on which one sees the lanes. */
export interface Laned {
  /** Which way it is on, and where it begins and ends there, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly to: number;
  readonly lanes: Lanes;
  readonly changes: readonly Change[];
}

/** How far before the first change and after the last one the lanes show, in metres, and over how many metres the car comes into the lane that the phone knows. */
const shows = { around: 260, softly: 90 };
/** The films have a corner so often where the car does not only follow the road, in metres. */
const each = 5;

/** The pieces of road around the changes of lanes. Two changes near each other are on one. */
export function lanedOn(
  roads: Roads,
  ways: readonly Way[],
  changes: readonly Change[] = [],
): readonly Laned[] {
  const pieces: Laned[] = [];
  for (const change of changes) {
    const way = ways[change.way];
    if (way === undefined) continue;
    const last = pieces.at(-1);
    const [from, to] = sameLanes(roads, way, change);
    if (last?.way === change.way && change.from <= last.to) {
      pieces[pieces.length - 1] = { ...last, to, changes: [...last.changes, change] };
    } else pieces.push({ way: change.way, from, to, lanes: change.lanes, changes: [change] });
  }
  return pieces;
}

/** From where to where around a change the road has the same lanes. */
function sameLanes(roads: Roads, { steps, starts, moments }: Way, change: Change) {
  const { lanes } = change;
  const isSame = (i: number) => {
    const step = steps[i];
    const there = step === undefined ? undefined : roads.lanesOf(step);
    return there?.count === lanes.count && there.halves === lanes.halves;
  };
  let first = starts.findIndex((_, i) => (starts[i + 1] ?? Infinity) > change.from);
  let last = first;
  while (first > 0 && isSame(first - 1)) first -= 1;
  while (last + 1 < steps.length && isSame(last + 1)) last += 1;
  return [
    Math.max(starts[first] ?? 0, change.from - shows.around, moments[0]?.along ?? 0),
    Math.min(
      starts[last + 1] ?? Infinity,
      change.to + shows.around,
      moments.at(-1)?.along ?? Infinity,
    ),
  ] as const;
}

/** How wide the asphalt of a road usually is, in metres, which the map seldom says. */
export function widthOf({ kind, oneWay, ring }: Road): number {
  if (ring) return 6.4;
  if (kind === 'service') return 4.2;
  if (kind === 'aisle') return 5.4;
  if (kind.endsWith('Link')) return 5;
  if (kind === 'residential' || kind === 'walkingSpeed') return oneWay ? 4.4 : 6;
  if (kind === 'street') return oneWay ? 4.4 : 6.4;
  return oneWay ? 7.2 : 7.8;
}

/** How far to the right of the line of its road the car drives, where the phone knows nothing of its lane. */
function usually(roads: Roads, step: number): number {
  const lanes = roads.lanesOf(step);
  if (lanes !== undefined) return -middleOf(lanes, lanes.right + 1);
  const road = roads.roadOf(step);
  return road.oneWay || road.kind === 'aisle' ? 0 : widthOf(road) / 4;
}

/** How far to the right of the line of its road the car drives on a piece where the phone knows its lane. */
export function rightOn({ from, to, lanes, changes }: Laned, along: number, usual: number): number {
  const before = changes.filter((change) => change.from <= along).at(-1);
  const [first] = changes;
  const lane = (number: number) => -middleOf(lanes, number);
  const known =
    before === undefined
      ? lane(first?.left ?? 1)
      : lane(before.left) +
        glide((along - before.from) / (before.to - before.from)) *
          (lane(before.took) - lane(before.left));
  const softly = glide(Math.min(along - from, to - along) / shows.softly);
  return usual + softly * (known - usual);
}

/** A part of the way as the map draws it: in the middle of its roads, but in the lane of the car where one sees the lanes. */
export function inLanes(
  roads: Roads,
  way: Way,
  laned: readonly Laned[],
  from: number,
  to: number,
): readonly Spot[] {
  const spots: Spot[] = [];
  let at = from;
  for (const piece of laned) {
    const [begins, ends] = [Math.max(piece.from, at), Math.min(piece.to, to)];
    if (ends <= begins) continue;
    if (begins > at) spots.push(...spotsOf(roads, way, at, begins));
    for (let along = begins; along < ends; along += each) {
      spots.push(beside(roads, way, along, rightOn(piece, along, 0)));
    }
    spots.push(beside(roads, way, ends, rightOn(piece, ends, 0)));
    at = ends;
  }
  return at < to || spots.length === 0 ? [...spots, ...spotsOf(roads, way, at, to)] : spots;
}

/** A place so many metres to the right of the way. */
function beside(roads: Roads, way: Way, along: number, right: number): Spot {
  const [here, before, after] = [
    pointOn(roads, way, along),
    pointOn(roads, way, along - 2),
    pointOn(roads, way, along + 2),
  ];
  const [x, y] = [after.x - before.x, after.y - before.y];
  const long = Math.max(Math.hypot(x, y), 1e-6);
  return { x: here.x + (y / long) * right, y: here.y - (x / long) * right };
}

/** Softly from 0 to 1. */
function glide(part: number): number {
  const held = Math.min(Math.max(part, 0), 1);
  return held - Math.sin(2 * Math.PI * held) / (2 * Math.PI);
}

/** A way with every corner of its roads, and how far to the right of the middle the car drives there. */
export function wayIn(roads: Roads, way: Way, laned: readonly Laned[] = []): FilmWay {
  const [first, last] = [way.moments[0]?.along ?? 0, way.moments.at(-1)?.along ?? 0];
  const line: Spot[] = [];
  const aside: number[] = [];
  const corner = (along: number, step: number) => {
    const piece = laned.find(({ from, to }) => along >= from && along <= to);
    const usual = usually(roads, step);
    line.push(pointOn(roads, way, along));
    aside.push(piece === undefined ? usual : rightOn(piece, along, usual));
  };
  way.steps.forEach((step, i) => {
    const [begins, ends] = [way.starts[i] ?? 0, way.starts[i + 1] ?? 0];
    if (ends <= first || begins >= last) return;
    corner(Math.max(begins, first), step);
    for (const { from, to } of laned) {
      const until = Math.min(ends, to, last);
      for (let along = Math.max(begins, from, first) + each; along < until; along += each) {
        corner(along, step);
      }
    }
    if (ends >= last || i === way.steps.length - 1) corner(Math.min(ends, last), step);
  });
  return {
    line: line.flatMap(({ x, y }) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]),
    aside: aside.map((right) => Math.round(right * 100) / 100),
    from: first,
    moments: way.moments.flatMap(({ at, along, speed }) => [
      Math.round(at * 100) / 100,
      Math.round(along * 10) / 10,
      Math.round(speed * 100) / 100,
    ]),
  };
}
