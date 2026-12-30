// The asphalt that the map shows from near by (EP-024): a road with its lanes
// where the car changed lanes, and a whole roundabout with the roads that lead to
// it. Each is a strip along a line, with its two edges and the broken lines
// between its lanes. Where two strips meet, neither has a line over the other.
import { laneWide, type Spot } from '@teoriproffs/simulator/route';

import type { Track as Way } from '../../../simulator/world/round/track';

import type { LaneRoad, RingRoad } from './track';

/** One corner on each side of a strip. */
export interface Corner {
  /** Where the line is there, and which way its right side lies. */
  readonly x: number;
  readonly y: number;
  readonly right: Spot;
  /** How far along the strip it is, how far to the right of the line its right edge is, and how wide it is, in metres. */
  readonly along: number;
  readonly edge: number;
  readonly wide: number;
  /** How much one sees of it, from 0 to 1. */
  readonly much: number;
}

export interface Strip {
  readonly corners: readonly Corner[];
  /** How many lanes lie beside each other. */
  readonly count: number;
  /** The broken line between two lanes: so much paint, and so much from one piece of it to the next, in metres. */
  readonly dashes: readonly [paint: number, all: number];
  /** Whether one sees the line at the right edge and at the left one, at each corner. */
  readonly lines: readonly (readonly [right: number, left: number])[];
}

/** In metres: how often a strip has a corner, over how much of a road its ends fade, over how much it gets wider, and how far two strips lie over each other before a line ends. */
const metres = { each: 2, road: 70, ring: 45, arm: 26, widens: 14, over: 0.35 };
/** As the lines of a country road and those of a street are: three metres of paint every twelve, and one every four. */
const dashes = { road: [3, 12], street: [1, 4] } as const;
/** The line of a road that leads to a roundabout begins so far before it meets it, on the roundabout itself, and is as soft as the way of the car. */
const arms = { on: 12, reach: 4, times: 3 };

/** A road on which the car changed lanes. */
export function stripOfLanes({ way: of, from, to, count, halves }: LaneRoad, way: Way): Strip {
  const [begins, ends] = [way.on(of, from), way.on(of, to)];
  const corners = alongs(begins, ends).map((along) =>
    cornerOn(way, along, {
      ...{ edge: (halves / 2) * laneWide, wide: count * laneWide },
      much: smooth(Math.min(along - begins, ends - along) / metres.road),
    }),
  );
  return { corners, count, dashes: dashes.road, lines: corners.map(() => [1, 1]) };
}

/** A roundabout: the roads that lead there, the one that the car took in pieces, and the way around, which is the last one. */
export function stripsOfRing(ring: RingRoad, way: Way): readonly Strip[] {
  const strips = [
    ...ring.arms.map((arm) => stripOfArm(arm, ring)),
    ...ownRoad(ring, way),
    aroundOf(ring),
  ];
  return strips.map((strip) => ({
    ...strip,
    lines: strip.corners.map(({ x, y, right, edge, wide }) => {
      const isFree = (by: number) =>
        strips.some(
          (other) => other !== strip && covers(other, { x: x + right.x * by, y: y + right.y * by }),
        )
          ? 0
          : 1;
      return [isFree(edge), isFree(edge - wide)];
    }),
  }));
}

type Drawn = Omit<Strip, 'lines'>;

/** The road that the car came on and left on, with as many lanes as it has in each piece. */
function ownRoad({ way: of, from, to, own }: RingRoad, way: Way): readonly Drawn[] {
  const [begins, ends] = [way.on(of, from), way.on(of, to)];
  return own.map((piece, i) => {
    const [starts, stops] = [way.on(of, piece.from), way.on(of, piece.to)];
    const [before, after] = [own[i - 1], own[i + 1]].map((one) =>
      // The way around lies between the last piece on the way in and the first one on the way out.
      one !== undefined && (one.to === piece.from || one.from === piece.to) ? one : undefined,
    );
    return {
      ...{ count: piece.count, dashes: dashes.street },
      corners: alongs(starts, stops).map((along) => {
        // Where the road gets more lanes, it gets wider bit by bit, and so where it gets fewer.
        const narrow =
          before !== undefined && before.wide < piece.wide
            ? { other: before, part: (along - starts) / metres.widens }
            : after !== undefined && after.wide < piece.wide
              ? { other: after, part: (stops - along) / metres.widens }
              : { other: piece, part: 1 };
        const part = smooth(narrow.part);
        const size = (one: number, other: number) => other + part * (one - other);
        return cornerOn(way, along, {
          edge: size(piece.edge, narrow.other.edge),
          wide: size(piece.wide, narrow.other.wide),
          much: smooth(Math.min(along - begins, ends - along) / metres.ring),
        });
      }),
    };
  });
}

/** The way around, as wide as its lanes. */
function aroundOf({ line, lanes, wide }: RingRoad): Drawn {
  const spots = spotsIn(line);
  const around = spots.filter((_, i) => i % metres.each === 0 || i === spots.length - 1);
  const count = Math.max(around.length - 1, 1);
  return {
    ...{ count: Math.max(lanes, 1), dashes: dashes.street },
    corners: around.map(({ x, y }, i) => {
      // The last corner is the first one.
      const [before, after] = [around[(i - 1 + count) % count], around[(i + 1) % count]];
      const right = rightOf(before ?? { x, y }, after ?? { x, y });
      return { x, y, right, along: i * metres.each, edge: wide / 2, wide, much: 1 };
    }),
  };
}

/** Another road that meets it. Where one drives only out or only in, it bends off from the way around. */
function stripOfArm(
  { line, comes, leaves, edge, wide, count }: RingRoad['arms'][number],
  ring: RingRoad,
): Drawn {
  const spots = spotsIn(line);
  const around = spotsIn(ring.line).slice(0, -1);
  const [first] = spots;
  const bends: Spot[] = [];
  if (first !== undefined && comes !== leaves) {
    const at = around.reduce(
      (best, { x, y }, i) =>
        Math.hypot(x - first.x, y - first.y) < best.away
          ? { i, away: Math.hypot(x - first.x, y - first.y) }
          : best,
      { i: 0, away: Infinity },
    ).i;
    for (let k = arms.on; k > 0; k -= 1) {
      const spot = around[(at + (leaves ? -k : k) + around.length) % around.length];
      if (spot !== undefined) bends.push(spot);
    }
  }
  const soft = softened(metreByMetre([...bends, ...spots]));
  const last = soft.length - 1;
  const shown = soft.filter((_, i) => i % metres.each === 0);
  return {
    ...{ count, dashes: dashes.street },
    corners: shown.map(({ x, y }, i) => {
      const [before, after] = [shown[i - 1] ?? { x, y }, shown[i + 1] ?? { x, y }];
      const along = i * metres.each;
      return {
        ...{ x, y, along, edge, wide, right: rightOf(before, after) },
        much: smooth((last - along) / metres.arm),
      };
    }),
  };
}

/** Whether a place lies on the asphalt of a strip, well inside of its edges. */
function covers({ corners }: Drawn, { x, y }: Spot): boolean {
  return corners.some(({ x: cx, y: cy, right, edge, wide, much }) => {
    if (much < 0.5) return false;
    const aside = (x - cx) * right.x + (y - cy) * right.y;
    const ahead = (y - cy) * right.x - (x - cx) * right.y;
    return (
      Math.abs(ahead) <= metres.each / 2 + 0.1 &&
      aside < edge - metres.over &&
      aside > edge - wide + metres.over
    );
  });
}

function cornerOn(way: Way, along: number, size: Pick<Corner, 'edge' | 'wide' | 'much'>): Corner {
  const { x, y } = way.beside(along, 0);
  const aside = way.beside(along, 1);
  return { x, y, along, right: { x: aside.x - x, y: aside.y - y }, ...size };
}

function alongs(from: number, to: number): readonly number[] {
  const steps = Math.max(Math.ceil((to - from) / metres.each), 1);
  return Array.from({ length: steps + 1 }, (_, i) => Math.min(from + i * metres.each, to));
}

const spotsIn = (line: readonly number[]): readonly Spot[] =>
  Array.from({ length: Math.floor(line.length / 2) }, (_, i) => ({
    x: line[2 * i] ?? 0,
    y: line[2 * i + 1] ?? 0,
  }));

/** Which way the right side of a line lies between two places on it. */
function rightOf(before: Spot, after: Spot): Spot {
  const [x, y] = [after.x - before.x, after.y - before.y];
  const long = Math.max(Math.hypot(x, y), 1e-6);
  return { x: y / long, y: -x / long };
}

function metreByMetre(line: readonly Spot[]): readonly Spot[] {
  const spots: Spot[] = [];
  let left = 0;
  line.slice(1).forEach((to, i) => {
    const from = line[i] ?? to;
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    for (; left < long; left += 1) {
      const part = left / long;
      spots.push({ x: from.x + part * (to.x - from.x), y: from.y + part * (to.y - from.y) });
    }
    left -= long;
  });
  return spots;
}

/** The mean of the places around each one, a few times. The two ends stay where they are. */
function softened(line: readonly Spot[]): readonly Spot[] {
  let soft = line;
  for (let time = 0; time < arms.times; time += 1) {
    const all = soft;
    soft = all.map((_, i) => {
      const reach = Math.min(arms.reach, i, all.length - 1 - i);
      const near = all.slice(i - reach, i + reach + 1);
      const sum = near.reduce((one, { x, y }) => ({ x: one.x + x, y: one.y + y }), { x: 0, y: 0 });
      return { x: sum.x / near.length, y: sum.y / near.length };
    });
  }
  return soft;
}

/** Softly from 0 to 1. */
export function smooth(part: number): number {
  const held = Math.min(Math.max(part, 0), 1);
  return held * held * (3 - 2 * held);
}
