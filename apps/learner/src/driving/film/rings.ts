// A roundabout on the way of a drive (EP-024), as one sees it from near by: how
// it lies, with its lanes and the roads that lead to it, and in which lane the
// car drives before it, in it and after it. The lane is the one that the phone
// saw, or that the two in the car say, or else the one that most people take.
import {
  pointOn,
  ringLaneWide,
  turnBetween,
  type Lanes,
  type Place,
  type Ring,
  type Roads,
  type Spot,
  type Way,
} from '@teoriproffs/simulator/route';

import { glide, type Known } from './calm';

/** The line around a roundabout, with a place for each metre in the way that one drives. The last place is the first one. */
export interface Round {
  readonly line: readonly Spot[];
  readonly middle: Spot;
  /** How far from its middle the line is, in the mean, in metres. */
  readonly radius: number;
  /** How many lanes the map has from each place of the line to the next one, or 0 where it does not say. */
  readonly lanes: readonly number[];
  /** The corners of the map on it, by their numbers. */
  readonly points: readonly number[];
}

/** One way through a roundabout, on which one sees the lanes. */
export interface Ringed {
  /** Which way it is on, and where it begins and ends there, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly to: number;
  readonly ring: Ring;
  readonly round: Round;
  /** How many lanes there are around it, or nothing where the map does not say. */
  readonly lanes: number | undefined;
  /** Where it has two lanes only on a part of the way around: how many there are from each place of its line to the next one. */
  readonly parts: readonly number[] | undefined;
}

/** How far before a roundabout and after it one sees the lanes, over how much of that the line on the map comes into the lane of the car, and how long the car stays in the lane in which it came out, in metres. */
const shows = { before: 115, after: 85, softly: 34, stays: 50 };
/** Whoever has to leave the outer lane goes over to the inner one on so many metres before it ends. */
const goesIn = 16;
/** The corners of the line of a roundabout are made round over so many metres to each side, so many times. */
const soft = { reach: 3, times: 2 };

/** The roundabouts of a way that the map draws with their form. What lies between two of them belongs to the first one. */
export function ringedOn(
  roads: Roads,
  ways: readonly Way[],
  places: readonly Place[],
): readonly Ringed[] {
  const found: Ringed[] = [];
  for (const ring of places) {
    if (ring.kind !== 'ring' || ring.size === 'small') continue;
    const way = ways[ring.way];
    const step = way?.steps.find((_, i) => (way.starts[i + 1] ?? 0) > ring.from + 0.1);
    if (way === undefined || step === undefined) continue;
    const round = roundOf(roads, step);
    if (round === undefined) continue;
    const last = found.at(-1);
    const least = last?.way === ring.way ? last.ring.to + (ring.from - last.ring.to) / 2 : 0;
    if (last?.way === ring.way && last.to > least) {
      found[found.length - 1] = { ...last, to: Math.max(least, last.ring.to) };
    }
    found.push({
      way: ring.way,
      from: Math.max(ring.from - shows.before, way.moments[0]?.along ?? 0, least),
      to: Math.min(ring.to + shows.after, way.moments.at(-1)?.along ?? Infinity),
      ...{ ring, round, ...lanesOf(ring, round) },
    });
  }
  return found;
}

/** The lanes around a roundabout. What the two in the car say holds for all of it, and the map can have two of them only on a part of it. */
function lanesOf({ size, knownBy }: Ring, { lanes }: Round): Pick<Ringed, 'lanes' | 'parts'> {
  const isMixed = knownBy === 'map' && lanes.some((count) => count > 1) && lanes.includes(1);
  if (isMixed) return { lanes: 2, parts: lanes };
  return {
    lanes: size === 'twoLanes' ? 2 : knownBy === undefined ? undefined : 1,
    parts: undefined,
  };
}

/** The whole roundabout that a step is in, or nothing where the map does not lead around it. */
function roundOf(roads: Roads, step: number): Round | undefined {
  const points = roads.around(step);
  if (points === undefined || points.length < 4) return undefined;
  const corners = points.map((point) => roads.spot(point));
  const middle = middleOfLine(corners);
  const away = ({ x, y }: Spot) => Math.hypot(x - middle.x, y - middle.y);
  const radius = corners.reduce((sum, corner) => sum + away(corner), 0) / corners.length;
  // Metre by metre from corner to corner, and then around the bends of them.
  const pieces = corners.map((corner, i) => {
    const next = corners[(i + 1) % corners.length] ?? corner;
    const count = Math.max(Math.round(Math.hypot(next.x - corner.x, next.y - corner.y)), 1);
    return Array.from({ length: count }, (_, k) => between(corner, next, k / count));
  });
  const lanes = pieces.flatMap((piece, i) => {
    const on = roads.from(points[i] ?? 0).find((one) => roads.roadOf(one).ring);
    return piece.map(() => (on === undefined ? 0 : (roads.laneCount(on) ?? 0)));
  });
  let line = pieces.flat();
  for (let time = 0; time < soft.times; time += 1) {
    const all = line;
    line = all.map((_, i) => {
      const near = Array.from(
        { length: 2 * soft.reach + 1 },
        (__, k) => all[(i + k - soft.reach + all.length) % all.length] ?? middle,
      );
      return middleOfLine(near);
    });
  }
  // The mean of the places on a bend lies inside of it, so the line is made as large as it was.
  const grows = radius / (line.reduce((sum, spot) => sum + away(spot), 0) / line.length);
  const grown = line.map((spot) => between(middle, spot, grows));
  return { line: [...grown, ...grown.slice(0, 1)], middle, radius, lanes, points };
}

const between = (one: Spot, other: Spot, part: number): Spot => ({
  x: one.x + part * (other.x - one.x),
  y: one.y + part * (other.y - one.y),
});
function middleOfLine(line: readonly Spot[]): Spot {
  const sum = line.reduce((all, { x, y }) => ({ x: all.x + x, y: all.y + y }), { x: 0, y: 0 });
  return { x: sum.x / line.length, y: sum.y / line.length };
}

/** The place on the line of a roundabout that is the nearest. */
export function onRound({ line, middle }: Round, spot: Spot): Spot {
  const goal = Math.atan2(spot.y - middle.y, spot.x - middle.x);
  const turn = ({ x, y }: Spot) => turnBetween(goal, Math.atan2(y - middle.y, x - middle.x));
  for (let i = 1; i < line.length; i += 1) {
    const [one, other] = [line[i - 1] ?? spot, line[i] ?? spot];
    const [before, after] = [turn(one), turn(other)];
    // One drives against the clock, so the turn grows along the line.
    if (before <= 0 && after > 0 && after - before < 1) {
      return between(one, other, -before / (after - before));
    }
  }
  return line[0] ?? spot;
}

/** How far to the right of the line of a roundabout the car drives in it, or nothing before it and after it. */
export function rightIn({ ring, lanes, parts }: Ringed, along: number): number | undefined {
  if (along < ring.from || along > ring.to) return undefined;
  // Where it has two lanes only on a part of it, the inner one is the one that leads all the way around.
  if (lanes !== 2 || (ring.took === undefined && parts === undefined)) return 0;
  if (ring.took?.lane !== 'outer') return -ringLaneWide / 2;
  const ends = ring.outerEnds ?? Infinity;
  return ringLaneWide * (1 / 2 - glide((along - ends + goesIn) / goesIn));
}

/** How much the line on the map lies in the lane of the car before a roundabout and after it, from 0 to 1. */
export const softlyAround = ({ from, to, ring }: Ringed, along: number): number =>
  glide((along < ring.from ? along - from : to - along) / shows.softly);

/** In which lanes the car came to a roundabout and left it, as far as one knows. They are counted where the road meets the roundabout, so only as far from there as it has the same lanes. */
export function knownAround(roads: Roads, way: Way, ringed: Ringed): readonly Known[] {
  const { ring } = ringed;
  const { came, went, over } = ring.took ?? {};
  const known: Known[] = [];
  const before = way.starts.findIndex((_, i) => (way.starts[i + 1] ?? Infinity) >= ring.from - 0.1);
  if (came !== undefined) {
    const from = Math.max(sameFrom(roads, way, before, -1), ringed.from);
    if (over !== undefined && over.from > from) {
      known.push({ lane: over.lane, from, to: over.from });
      known.push({ lane: came, from: over.to, to: ring.from, goes: over });
    } else known.push({ lane: came, from, to: ring.from });
  }
  const after = way.starts.findIndex((start) => start >= ring.to - 0.1);
  if (went !== undefined && after >= 0) {
    const from = way.starts[after] ?? ring.to;
    const to = Math.min(sameFrom(roads, way, after, 1), from + shows.stays);
    known.push({ lane: went, from, to });
  }
  return known.filter(({ from, to }) => to > from);
}

/** How far a road has the same lanes as on one of its steps, back or on along the way. */
function sameFrom(roads: Roads, { steps, starts }: Way, first: number, by: -1 | 1): number {
  const lanes = (i: number) => {
    const step = steps[i];
    return step === undefined || roads.roadOf(step).ring ? undefined : roads.lanesOf(step);
  };
  const there = lanes(first);
  let i = first;
  while (
    there !== undefined &&
    lanes(i)?.count === there.count &&
    lanes(i)?.halves === there.halves
  )
    i += by;
  // Back it is where the last of them begins, and on where the first one after them does.
  return starts[by < 0 ? i + 1 : i] ?? starts.at(-1) ?? 0;
}

// ---- The roads that lead there

/** A road that meets a roundabout, from it and outwards. */
export interface Arm {
  readonly line: readonly Spot[];
  /** Whether one may drive on it away from the roundabout and to it. */
  readonly leaves: boolean;
  readonly comes: boolean;
  /** The lanes for whoever drives on it away from the roundabout, or to it where one only may do that, and those of the other way, where the map has more than one. */
  readonly lanes: Lanes | undefined;
  readonly other: Lanes | undefined;
}

/** So far one sees the other roads, in metres. */
const armLong = 46;

/** The other roads that meet a roundabout, without those that the car took. */
export function armsOf(roads: Roads, way: Way, { ring, round }: Ringed): readonly Arm[] {
  // The corners of the road that the car came on and left on, near the roundabout.
  const taken = new Set(
    way.steps.flatMap((step, i) => {
      const [begins, ends] = [way.starts[i] ?? 0, way.starts[i + 1] ?? 0];
      const isNear = ends > ring.from - armLong && begins < ring.to + armLong;
      const { from, to } = roads.step(step);
      return isNear && !roads.roadOf(step).ring ? [from, to] : [];
    }),
  );
  return round.points.flatMap((point) =>
    roads.arms(point).flatMap(({ to, road, out, in: comes }) => {
      if (roads.roads[road]?.ring !== false || taken.has(to)) return [];
      const line = [roads.spot(point), roads.spot(to)];
      let [before, here] = [point, to];
      for (let long = lengthOf(line); long < armLong; long = lengthOf(line)) {
        const on = roads.arms(here).filter((arm) => arm.to !== before);
        const [next] = on;
        if (on.length !== 1 || next === undefined || roads.roads[next.road]?.ring !== false) break;
        [before, here] = [here, next.to];
        line.push(roads.spot(here));
      }
      const lanesFor = (one: number, other: number): Lanes | undefined => {
        const step = roads.from(one).find((on) => roads.step(on).to === other);
        return step === undefined ? undefined : roads.lanesOf(step);
      };
      return [
        {
          ...{ line, leaves: out, comes },
          lanes: out ? lanesFor(point, to) : lanesFor(to, point),
          other: out && comes ? lanesFor(to, point) : undefined,
        },
      ];
    }),
  );
}

const lengthOf = (line: readonly Spot[]): number =>
  line
    .slice(1)
    .reduce(
      (sum, { x, y }, i) => sum + Math.hypot(x - (line[i]?.x ?? x), y - (line[i]?.y ?? y)),
      0,
    );

/** A place on the way through a roundabout, on the round line in it and in the middle of the road before it and after it. */
export function spotThrough(roads: Roads, way: Way, { ring, round }: Ringed, along: number): Spot {
  const spot = pointOn(roads, way, along);
  return along >= ring.from && along <= ring.to ? onRound(round, spot) : spot;
}
