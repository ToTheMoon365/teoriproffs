// The asphalt that the map shows from near by (EP-024): a road with its lanes
// where the car changed lanes, a whole roundabout with the roads that lead to it,
// and a slip road with its great road. Each is a strip along a line, with its two
// edges and the broken lines between its lanes. Where two strips meet, neither
// has a line over the other.
import { laneWide, type Spot } from '@teoriproffs/simulator/route';

import type { Track as Way } from '../../../simulator/world/round/track';

import type { LaneRoad, RingRoad, RoadPiece, SlipRoad } from './track';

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
  /** How many lanes that is. Where one of them begins or ends, it is only a part of one. */
  readonly lanes: number;
  /** How much one sees of it, from 0 to 1. */
  readonly much: number;
}

export interface Strip {
  readonly corners: readonly Corner[];
  /** The edge from which its lanes are measured: the one that goes straight on where a lane begins or ends at the other one. */
  readonly from: 'right' | 'left';
  /** The broken line between two lanes: so much paint, and so much from one piece of it to the next, in metres. */
  readonly dashes: readonly [paint: number, all: number];
  /** Whether one sees the line at the right edge and at the left one, at each corner: 1 for a whole one, 0 for none, and -1 for a broken one that one may drive over. */
  readonly lines: readonly (readonly [right: number, left: number])[];
}

/** In metres: how often a strip has a corner, over how much of a road its ends fade, how far two strips lie over each other before a line ends, and how far beside a great road the lane of a slip road begins. */
const metres = { each: 2, road: 70, ring: 45, arm: 26, over: 0.35, beside: 0.6 };
/** Over so many metres a street gets a lane more or one less, and a great road as over the wedge of the lane beside it. Over so many a road moves to the side where its line does, and a roundabout loses its outer lane where that leads out. */
const widens = { street: 14, road: 45, aside: 12, ring: 12 };
/** As the lines of a country road and those of a street are: three metres of paint every twelve, and one every four. Beside the lane of a slip road they are as long as the room between them. */
const dashes = { road: [3, 12], street: [1, 4], slip: [3, 6] } as const;
/** The line of a road that leads to a roundabout begins so far before it meets it, on the roundabout itself, and is as soft as the way of the car. */
const arms = { on: 12, reach: 4, times: 3 };

/** A road on which the car changed lanes. */
export function stripOfLanes({ way: of, from, to, count, halves }: LaneRoad, way: Way): Strip {
  const [begins, ends] = [way.on(of, from), way.on(of, to)];
  const corners = alongs(begins, ends).map((along) =>
    cornerOn(way, along, {
      ...{ edge: (halves / 2) * laneWide, wide: count * laneWide, lanes: count },
      much: smooth(Math.min(along - begins, ends - along) / metres.road),
    }),
  );
  return { corners, from: 'right', dashes: dashes.road, lines: corners.map(() => [1, 1]) };
}

/** A roundabout: the roads that lead there, the one that the car took in pieces, and the way around, which is the last one. */
export function stripsOfRing(ring: RingRoad, way: Way): readonly Strip[] {
  const { way: of, from, to, own } = ring;
  return lined([
    ...ring.arms.map((arm) => stripOfArm(arm, ring)),
    // The road that the car came on and left on.
    ...stripsOfRoad(own, {
      ...{ from: way.on(of, from), to: way.on(of, to), fades: metres.ring },
      ...{ on: (along) => way.on(of, along), line: way },
      ...{ widens: widens.street, dashes: dashes.street },
    }),
    aroundOf(ring),
  ]);
}

/** A slip road: the great road with its lanes, and the slip road with the lane beside it, which is the last one. */
export function stripsOfSlip(slip: SlipRoad, way: Way): readonly Strip[] {
  const { way: of, from, to, joins, own, begins, lane, goesOn } = slip;
  const line = lineThrough(slip.line);
  const great = stripsOfRoad(own, {
    ...{ from: 0, to: line.long, fades: metres.road, on: (along) => along - begins },
    ...{ line, widens: widens.road, dashes: dashes.road },
  });
  const corners = lane.map(([along, edge, wide]) => {
    // The slip road goes softly over into the street of the map, and so does the lane where it goes on.
    const [slips, goes] = joins ? [along - from, to - along] : [to - along, along - from];
    const much = Math.min(smooth(slips / metres.ring), goesOn ? smooth(goes / metres.road) : 1);
    return cornerOn(way, way.on(of, along), { edge, wide, lanes: 1, much });
  });
  const strips = lined([...great, { corners, from: 'left', dashes: dashes.slip }], metres.beside);
  return strips.map((strip, i) =>
    i < strips.length - 1
      ? strip
      : {
          ...strip,
          lines: strip.lines.map(([right, left], k) => [right, lane[k]?.[3] === 1 ? -1 : left]),
        },
  );
}

type Drawn = Omit<Strip, 'lines'>;

/** The strips with a line at each edge that no other one covers there, or so many metres outside of it. */
const lined = (strips: readonly Drawn[], outside = 0): readonly Strip[] =>
  strips.map((strip) => ({
    ...strip,
    lines: strip.corners.map(({ x, y, right, edge, wide }) => {
      const isFree = (by: number) =>
        strips.some(
          (other) => other !== strip && covers(other, { x: x + right.x * by, y: y + right.y * by }),
        )
          ? 0
          : 1;
      return [isFree(edge + outside), isFree(edge - wide - outside)];
    }),
  }));

/** A line that a road has in its middle, as the way of the car has it. */
type Line = Pick<Way, 'beside'>;

/** A road in pieces with as many lanes as each of them has. */
function stripsOfRoad(
  own: readonly RoadPiece[],
  road: {
    /** From where to where on the line one sees it, and over how much of that its ends fade, in metres. */
    readonly from: number;
    readonly to: number;
    readonly fades: number;
    /** Where on the line a place of a piece is. */
    readonly on: (along: number) => number;
    readonly line: Line;
    /** Over how many metres it gets a lane more, or one less. */
    readonly widens: number;
    readonly dashes: Strip['dashes'];
  },
): readonly Drawn[] {
  return own.flatMap((piece, i) => {
    const [starts, stops] = [road.on(piece.from), road.on(piece.to)];
    const [before, after] = [own[i - 1], own[i + 1]].map((one) =>
      // The way around lies between the last piece on the way in and the first one on the way out.
      one !== undefined && (one.to === piece.from || one.from === piece.to)
        ? jointOf(piece, one, road.widens)
        : undefined,
    );
    /** The road from one place to another, at one of whose ends it meets another piece. */
    const stripTo = (from: number, to: number, joint?: Joint): Drawn => {
      const { edge, wide, over } = joint ?? { ...piece, over: 1 };
      const long = Math.min(over, to - from);
      const lane = piece.wide / piece.count;
      const goesOn = { right: edge === piece.edge, left: edge - wide === piece.edge - piece.wide };
      return {
        ...{ from: goesOn.left ? 'left' : 'right', dashes: road.dashes },
        corners: alongs(from, to).map((along) => {
          const part = smooth((joint === after ? to - along : along - from) / long);
          const size = (one: number, other: number) => other + part * (one - other);
          const now = size(piece.wide, wide);
          return cornerOn(road.line, along, {
            ...{ edge: size(piece.edge, edge), wide: now },
            lanes: goesOn.right || goesOn.left ? now / lane : piece.count,
            much: smooth(Math.min(along - road.from, road.to - along) / road.fades),
          });
        }),
      };
    };
    if (before === undefined || after === undefined)
      return [stripTo(starts, stops, before ?? after)];
    const middle = (starts + stops) / 2;
    return [stripTo(starts, middle, before), stripTo(middle, stops, after)];
  });
}

/** How a piece of road meets the next one: where its right edge is there and how wide it is, and over how many metres it becomes so. */
type Joint = Pick<RoadPiece, 'edge' | 'wide'> & { readonly over: number };

/** The wider piece becomes as narrow as the other one. Two as wide as each other, whose lines lie at another place of them, share the way to the side. */
function jointOf(piece: RoadPiece, { edge, wide }: RoadPiece, over: number): Joint | undefined {
  if (wide < piece.wide) return { edge, wide, over };
  if (wide > piece.wide || edge === piece.edge) return undefined;
  return { edge: (edge + piece.edge) / 2, wide, over: widens.aside };
}

/** The way around, as wide as its lanes. Its inner edge stays where the outer lane ends or begins. */
function aroundOf({ line, lanes, wide, narrow }: RingRoad): Drawn {
  const spots = spotsIn(line);
  const all = Math.max(spots.length - 1, 1);
  const around = spots.filter((_, i) => i % metres.each === 0 || i === spots.length - 1);
  const count = Math.max(around.length - 1, 1);
  const most = Math.max(lanes, 1);
  const lane = wide / most;
  /** How much of the outer lane there is. It ends after the road where it leads out, and begins again before the next one that leads in. */
  const outerAt = (along: number) =>
    narrow.reduce((least, [from, to]) => {
      const past = [along, along + all].find((at) => at >= from && at <= to);
      return past === undefined
        ? least
        : Math.min(
            least,
            Math.max(
              1 - smooth((past - from) / widens.ring),
              1 - smooth((to - past) / widens.ring),
            ),
          );
    }, 1);
  return {
    ...{ from: 'left', dashes: dashes.street },
    corners: around.map(({ x, y }, i) => {
      // The last corner is the first one.
      const [before, after] = [around[(i - 1 + count) % count], around[(i + 1) % count]];
      const right = rightOf(before ?? { x, y }, after ?? { x, y });
      const gone = 1 - outerAt(Math.min(i * metres.each, all));
      return {
        ...{ x, y, right, along: i * metres.each, lanes: most - gone, much: 1 },
        ...{ edge: wide / 2 - gone * lane, wide: wide - gone * lane },
      };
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
    ...{ from: 'right', dashes: dashes.street },
    corners: shown.map(({ x, y }, i) => {
      const [before, after] = [shown[i - 1] ?? { x, y }, shown[i + 1] ?? { x, y }];
      const along = i * metres.each;
      return {
        ...{ x, y, along, edge, wide, lanes: count, right: rightOf(before, after) },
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

/** A line of the map metre by metre, as soft as the way of the car. */
function lineThrough(line: readonly number[]): Line & { readonly long: number } {
  const spots = softened(metreByMetre(spotsIn(line)));
  const last = Math.max(spots.length - 1, 0);
  const spot = (at: number): Spot => {
    const here = Math.min(Math.max(at, 0), last);
    const i = Math.min(Math.floor(here), Math.max(last - 1, 0));
    const [one, other] = [spots[i] ?? { x: 0, y: 0 }, spots[i + 1] ?? spots[i] ?? { x: 0, y: 0 }];
    return { x: one.x + (here - i) * (other.x - one.x), y: one.y + (here - i) * (other.y - one.y) };
  };
  return {
    long: last,
    beside: (at, right) => {
      const { x, y } = spot(at);
      const aside = rightOf(spot(at - 2), spot(at + 2));
      return { x: x + aside.x * right, y: y + aside.y * right };
    },
  };
}

function cornerOn(
  way: Line,
  along: number,
  size: Pick<Corner, 'edge' | 'wide' | 'lanes' | 'much'>,
): Corner {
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
