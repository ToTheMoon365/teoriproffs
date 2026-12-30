// The way that the car took on its roads, for the films of a drive (EP-024). On
// a street for both ways it drives on the right half, and on a road with more
// than one lane in the lane that the phone knows, or where a calm driver would.
import {
  middleOf,
  pointOn,
  type Change,
  type Lanes,
  type Place,
  type Roads,
  type Signal,
  type Spot,
  type Way,
} from '@teoriproffs/simulator/route';

import type { Softness } from '../../simulator/world/round/track';
import { spotsOf } from '../route/drawing';

import { calmOn, glide, type Calm, type Known } from './calm';
import { knownAround, rightIn, ringedOn, softlyAround, spotThrough, type Ringed } from './rings';
import { knownAtSlip, rightAtSlip, slippedOn, type Slipped } from './slips';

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

/** A piece of the way on which one sees the lanes: around changes of lanes, through a roundabout, or at a slip road. */
export type Shown = Laned | Ringed | Slipped;
const isRinged = (piece: Shown): piece is Ringed => 'round' in piece;
const isSlipped = (piece: Shown): piece is Slipped => 'slip' in piece;

/** How far before the first change and after the last one the lanes show, in metres, and over how many metres the car comes into the lane that the phone knows. */
const shows = { around: 260, softly: 90 };
/** The films have a corner so often where the car does not only follow the road, in metres, and in a roundabout. */
const each = 5;
const eachAround = 2;

/** Every piece of the ways on which one sees the lanes, by its kind and in the order of the drive. No two lie over each other. */
export function shownOn(
  roads: Roads,
  ways: readonly Way[],
  places: readonly Place[],
  changes: readonly Change[] = [],
): {
  readonly laned: readonly Laned[];
  readonly ringed: readonly Ringed[];
  readonly slipped: readonly Slipped[];
} {
  const laned = [...lanedOn(roads, ways, changes)];
  const ringed = ringedOn(roads, ways, places).map((ring) => {
    let { from, to } = ring;
    laned.forEach((piece, i) => {
      if (piece.way !== ring.way || piece.to <= from || piece.from >= to) return;
      const [first, last] = [piece.changes[0], piece.changes.at(-1)];
      if (last !== undefined && last.to <= ring.ring.from) {
        from = Math.max(from, last.to);
        laned[i] = { ...piece, to: from };
      } else if (first !== undefined && first.from >= ring.ring.to) {
        to = Math.min(to, first.from);
        laned[i] = { ...piece, from: to };
      }
    });
    return { ...ring, from, to };
  });
  const all = apart([...laned, ...ringed, ...slippedOn(roads, ways, places)]);
  return {
    laned: all.filter((piece): piece is Laned => !isRinged(piece) && !isSlipped(piece)),
    ringed: all.filter(isRinged),
    slipped: all.filter(isSlipped),
  };
}

/** What a piece is about, and has to show. */
function aboutIn(piece: Shown): { readonly from: number; readonly to: number } {
  if (isRinged(piece)) return piece.ring;
  if (isSlipped(piece)) return piece.within;
  return { from: piece.changes[0]?.from ?? piece.from, to: piece.changes.at(-1)?.to ?? piece.to };
}

/** The pieces in the order of the drive. Where two lie over each other, they share what lies between the two things that they are about. */
function apart(pieces: readonly Shown[]): readonly Shown[] {
  const all = [...pieces].sort((one, other) =>
    one.way === other.way ? one.from - other.from : one.way - other.way,
  );
  all.forEach((piece, i) => {
    const before = all[i - 1];
    if (before?.way !== piece.way || before.to <= piece.from) return;
    const middle = (aboutIn(before).to + aboutIn(piece).from) / 2;
    all[i - 1] = { ...before, to: Math.min(before.to, middle) };
    all[i] = { ...piece, from: Math.max(piece.from, middle) };
  });
  return all;
}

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
    // A roundabout ends the road, also one with as many lanes.
    const there = step === undefined || roads.roadOf(step).ring ? undefined : roads.lanesOf(step);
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

/** How far to the right of the line of its road the car drives on a piece with changes of lanes. */
export function rightOn({ lanes, changes }: Laned, along: number): number {
  const lane = (number: number) => -middleOf(lanes, number);
  const change = changes.filter(({ from }) => from <= along).at(-1);
  if (change === undefined) return lane(changes[0]?.left ?? 1);
  const { left, took, from, to } = change;
  return lane(left) + glide((along - from) / (to - from)) * (lane(took) - lane(left));
}

/** What the phone knows of the lanes around the changes of them. */
const knownAmong = ({ from, to, changes }: Laned): readonly Known[] =>
  changes.flatMap((change, i) => [
    ...(i === 0 ? [{ lane: change.left, from, to: change.from }] : []),
    { lane: change.took, from: change.to, to: changes[i + 1]?.from ?? to, goes: change },
  ]);

/** Where the car drives beside the line of its roads on a whole way. */
export const calmIn = (roads: Roads, way: Way, pieces: readonly Shown[] = []): Calm =>
  calmOn(
    roads,
    way,
    pieces.flatMap((piece) => {
      if (isRinged(piece)) return knownAround(roads, way, piece);
      return isSlipped(piece) ? knownAtSlip(roads, way, piece) : knownAmong(piece);
    }),
  );

/** How far to the right of the line of its way the car drives in a roundabout and at a slip road. Elsewhere it is as on any road. */
const insideOf = (piece: Shown, along: number): number | undefined => {
  if (isRinged(piece)) return rightIn(piece, along);
  return isSlipped(piece) ? rightAtSlip(piece, along) : undefined;
};

/** Every time that the car goes over to another lane, for a driver always shows that (3 kap. 65 § trafikförordningen). */
export const movesOn = (calms: readonly Calm[]): readonly Signal[] =>
  calms.flatMap(({ shifts }, way) =>
    shifts
      .filter(({ isChange }) => isChange)
      .map(({ from, to, by }) => ({ way, from, to, side: by > 0 ? 'right' : 'left' })),
  );

/** A part of the way as the map draws it: in the middle of its roads, but in the lane of the car where one sees the lanes. */
export function inLanes(
  roads: Roads,
  way: Way,
  pieces: readonly Shown[],
  calm: Calm,
  from: number,
  to: number,
): readonly Spot[] {
  const spots: Spot[] = [];
  let at = from;
  for (const piece of pieces) {
    const [begins, ends] = [Math.max(piece.from, at), Math.min(piece.to, to)];
    if (ends <= begins) continue;
    if (begins > at) spots.push(...spotsOf(roads, way, at, begins));
    for (const along of [...cornersOn(piece, begins, ends), ends]) {
      spots.push(beside(roads, way, piece, calm, along));
    }
    at = ends;
  }
  return at < to || spots.length === 0 ? [...spots, ...spotsOf(roads, way, at, to)] : spots;
}

/** Where a piece of the way has its corners, from one place to another, without the last one. */
function cornersOn(piece: Shown, from: number, to: number): readonly number[] {
  const all: number[] = [];
  let along = from;
  while (along < to) {
    all.push(along);
    const isAround = isRinged(piece) && along >= piece.ring.from - each && along < piece.ring.to;
    along += isAround ? eachAround : each;
  }
  return all;
}

/** How much the line on the map lies in the lane of the car, from 0 in the middle of the road to 1. */
const softly = (piece: Shown, along: number): number =>
  isRinged(piece)
    ? softlyAround(piece, along)
    : glide(Math.min(along - piece.from, piece.to - along) / shows.softly);
/** Where the line of the road is at a place on a piece. */
const spotIn = (roads: Roads, way: Way, piece: Shown, along: number): Spot =>
  isRinged(piece) ? spotThrough(roads, way, piece, along) : pointOn(roads, way, along);

/** Where the car drives at a place on a piece, seen from above. */
function beside(roads: Roads, way: Way, piece: Shown, calm: Calm, along: number): Spot {
  const right = insideOf(piece, along) ?? softly(piece, along) * calm.at(along);
  const [here, before, after] = [
    spotIn(roads, way, piece, along),
    spotIn(roads, way, piece, along - 2),
    spotIn(roads, way, piece, along + 2),
  ];
  const [x, y] = [after.x - before.x, after.y - before.y];
  const long = Math.max(Math.hypot(x, y), 1e-6);
  return { x: here.x + (y / long) * right, y: here.y - (x / long) * right };
}

/** A film makes every bend softer, and so a circle smaller. So far outside of it the car has to drive to be on it all the same, in metres. */
function growsBy(radius: number, { reach, times }: Softness): number {
  const count = 2 * reach + 1;
  const stays = Math.sin(count / (2 * radius)) / (count * Math.sin(1 / (2 * radius)));
  return radius * (1 - stays ** times);
}

/**
 * A way with every corner of its roads, and how far to the right of the middle the car drives there. Through a roundabout
 * it needs to know how soft the film makes its bends.
 */
export function wayIn(
  roads: Roads,
  way: Way,
  pieces: readonly Shown[] = [],
  soft: Softness = { reach: 0, times: 0 },
  calm = calmIn(roads, way, pieces),
): FilmWay {
  const [first, last] = [way.moments[0]?.along ?? 0, way.moments.at(-1)?.along ?? 0];
  const isOn = (along: number) => along > first && along < last;
  const corners = [
    first,
    ...way.starts.filter(isOn),
    ...pieces.flatMap((piece) => cornersOn(piece, piece.from, piece.to)).filter(isOn),
    ...calm.shifts.flatMap(({ from, to }) => [...every(each, from, to), to]).filter(isOn),
    last,
  ].sort((one, other) => one - other);
  const line: Spot[] = [];
  const aside: number[] = [];
  for (const along of new Set(corners)) {
    const piece = pieces.find(({ from, to }) => along >= from && along <= to);
    const inside = piece === undefined ? undefined : insideOf(piece, along);
    line.push(piece === undefined ? pointOn(roads, way, along) : spotIn(roads, way, piece, along));
    const grows = piece !== undefined && isRinged(piece) ? growsBy(piece.round.radius, soft) : 0;
    aside.push(inside === undefined ? calm.at(along) : inside + grows);
  }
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

/** One place after the other from one to another, so many metres apart. */
const every = (by: number, from: number, to: number): readonly number[] =>
  Array.from({ length: Math.max(Math.ceil((to - from) / by), 0) }, (_, i) => from + i * by);
