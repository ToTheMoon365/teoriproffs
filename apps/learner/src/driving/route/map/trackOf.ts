// Turns a drive that the app has read into what the web part of the map draws
// (EP-024): degrees in place of the metres of the area, and the way for its film.
import {
  laneWide,
  pointOn,
  ringLaneWide,
  signalsOf,
  type Lanes,
  type Roads,
  type Run,
  type Spot,
  type Way,
} from '@teoriproffs/simulator/route';

import { armsOf, type Ringed } from '../../film/rings';
import type { Slipped } from '../../film/slips';
import { calmIn, inLanes, movesOn, shownOn, wayIn } from '../../film/way';
import type { Round } from '../round';

import { smooth } from './strips';
import { wideBends } from './tour';
import type { Degrees, LanePlace, RingRoad, RoadPiece, SlipRoad, Track } from './track';

export function trackOf(
  round: Pick<Round, 'roads' | 'ways' | 'places' | 'parts' | 'notices' | 'trace' | 'changes'>,
  of: string,
  said = '',
): Track {
  const { roads, ways, places, parts, notices, trace, changes } = round;
  const { laned, ringed, slipped } = shownOn(roads, ways, places, changes);
  const shown = ways.map((_, i) =>
    [...laned, ...ringed, ...slipped]
      .filter(({ way }) => way === i)
      .sort((one, other) => one.from - other.from),
  );
  const calms = ways.map((way, i) => calmIn(roads, way, shown[i]));
  const inks = [
    ...parts.flatMap(({ ground, on }) => (on === undefined ? [] : [{ ground, ...on }])),
    ...notices.flatMap(({ kind, way, along, until }) =>
      kind === 'fast' ? [{ ground: 'over' as const, way, from: along, to: until }] : [],
    ),
  ];
  const [zero, one] = [roads.earthOf({ x: 0, y: 0 }), roads.earthOf({ x: 1, y: 1 })];
  return {
    ...{ of, said },
    lines:
      // Outside the maps of the app the phone's own places are all that there is.
      ways.length === 0
        ? [{ ground: 'town' as const, points: trace.map(degreesIn(roads)) }]
        : inks.map(({ ground, way, from, to }) => {
            const [driven, calm] = [ways[way], calms[way]];
            const spots =
              driven === undefined || calm === undefined
                ? []
                : inLanes(roads, driven, shown[way] ?? [], calm, from, to);
            return { ground, points: spots.map(degreesIn(roads)) };
          }),
    ways: ways.map((way, i) => wayIn(roads, way, shown[i], wideBends, calms[i])),
    lanes: laned.map(({ way, from, to, lanes: { count, halves }, changes: all }) => ({
      ...{ way, from, to, count, halves },
      changes: all.map((change) => ({ from: change.from, to: change.to })),
    })),
    rings: ringed.flatMap((ring) => {
      const way = ways[ring.way];
      return way === undefined ? [] : [ringRoadOf(roads, way, ring)];
    }),
    slips: slipped.map((slip) => slipRoadOf(roads, slip)),
    signals: signalsOf(roads, ways, places, movesOn(calms)),
    earth: { at: [zero.east, zero.north], metre: [one.east - zero.east, one.north - zero.north] },
    inks,
  };
}

/** The way of a drive alone, for a map on which nothing drives. */
export const wayAlone = (of: string, lines: Track['lines']): Track => ({
  ...{ of, said: '', lines, ways: [] },
  earth: { at: [0, 0], metre: [0, 0] },
  ...{ lanes: [], rings: [], slips: [], signals: [], inks: [] },
});

/** How wide the way around a roundabout with one lane is, in metres, and so where the map does not say how many it has. */
const oneLaneWide = 6;

/** A roundabout on the way of the car, with every road that meets it. */
export function ringRoadOf(roads: Roads, way: Way, ringed: Ringed): RingRoad {
  const { ring, round, lanes = 0, parts = [], ...on } = ringed;
  const own: RoadPiece[] = [];
  way.steps.forEach((step, i) => {
    const [begins, ends] = [way.starts[i] ?? 0, way.starts[i + 1] ?? 0];
    const [from, to] = [Math.max(begins, on.from), Math.min(ends, on.to)];
    if (to <= from || (begins >= ring.from - 0.01 && ends <= ring.to + 0.01)) return;
    const road = roads.roadOf(step);
    const other = road.oneWay ? undefined : road.lanes[roads.step(step).with ? 1 : 0];
    const piece = sizeOf(roads.lanesOf(step), other, road.oneWay);
    const last = own.at(-1);
    if (last?.to === from && last.wide === piece.wide && last.edge === piece.edge) {
      own[own.length - 1] = { ...last, to };
    } else own.push({ from, to, ...piece });
  });
  return {
    ...on,
    ...{ begins: ring.from, ends: ring.to, lanes, own },
    middle: [rounded(round.middle.x), rounded(round.middle.y)],
    radius: round.radius,
    line: flat(round.line),
    wide: lanes > 1 ? lanes * ringLaneWide : oneLaneWide,
    narrow: runsOf(parts, (count) => count === 1),
    arms: armsOf(roads, way, ringed).map(({ line, comes, leaves, lanes: of, other }) => {
      const { edge, wide, count } = sizeOf(of, other, comes !== leaves);
      // The line goes outwards, and there the right side of a road that only leads in is its left one.
      return {
        ...{ line: flat(line), comes, leaves, wide, count },
        edge: leaves ? edge : wide - edge,
      };
    }),
  };
}

/** From where to where something holds in a row around a roundabout, which goes on at its start. The last run can so end after the end of the row. */
function runsOf<One>(
  row: readonly One[],
  holds: (one: One) => boolean,
): readonly (readonly [from: number, to: number])[] {
  const isAt = (i: number) => holds(row[(i + row.length) % row.length] as One);
  return row.flatMap((_, from) => {
    if (!isAt(from) || isAt(from - 1)) return [];
    let to = from + 1;
    while (isAt(to)) to += 1;
    return [[from, to] as const];
  });
}

/** One sees the great road so far past the place where a slip road meets it, and a slip road is so wide, in metres. */
const slips = { past: 170, wide: ringLaneWide };
/** The lane beside a great road begins or ends as a wedge, and one sees it from place to place, in metres. Where the two roads part it has the width of a slip road bit by bit. */
const beside = { wedge: 45, each: 2, parts: 20 };

/** A slip road with its great road, and with the lane beside it. */
function slipRoadOf(roads: Roads, slipped: Slipped): SlipRoad {
  const { way, slip, lane, meeting } = slipped;
  const { great, parts, apartAt, leftsAt, mapped } = meeting;
  const isOn = slip.kind === 'joins';
  const [from, to] = isOn
    ? [slip.from - slips.past, slipped.to]
    : [slipped.from, slip.from + slips.past];
  // The lane beside it is a road of its own, so the great road has one lane less there.
  const isBeside = (along: number) =>
    mapped !== undefined && (along - slip.from) * (along - mapped.ends) < 0;
  const own: RoadPiece[] = [];
  great.steps.forEach((step, i) => {
    const [begins, ends] = [great.starts[i] ?? 0, great.starts[i + 1] ?? 0];
    const [first, last] = [Math.max(begins, from), Math.min(ends, to)];
    if (last <= first) return;
    const lanes = roads.lanesOf(step);
    const less = lanes !== undefined && isBeside((begins + ends) / 2) ? 1 : 0;
    const piece = sizeOf(
      lanes && { ...lanes, count: lanes.count - less, halves: lanes.halves - 2 * less },
      undefined,
      true,
    );
    const before = own.at(-1);
    if (before?.wide === piece.wide && before.edge === piece.edge) {
      own[own.length - 1] = { ...before, to: last };
    } else own.push({ from: first, to: last, ...piece });
  });

  const stays = mapped?.stays ?? false;
  /** How far to the right of the line of the way the middle of the lane lies. */
  const middleAt = (along: number) => -leftsAt(along)[0] - apartAt(along);
  const places: LanePlace[] = [];
  const [first, last] = isOn
    ? [slipped.from, Math.min(lane.to, slipped.to)]
    : [Math.max(lane.from, slipped.from), slipped.to];
  for (let along = first; along <= last; along += beside.each) {
    /** How far it is in on the lane from the end that is no slip road, and from where the two roads part. */
    const [inside, past] = isOn
      ? [lane.to - along, along - parts]
      : [along - lane.from, parts - along];
    const whole = smooth((past + beside.parts) / (2 * beside.parts));
    const wide = slips.wide + whole * (laneWide - slips.wide);
    const middle = past < 0 ? smooth(1 + past / beside.parts) * middleAt(parts) : middleAt(along);
    const seen = stays ? 1 : smooth(inside / beside.wedge);
    const left = middle - wide / 2;
    places.push([along, rounded(left + wide * seen), rounded(wide * seen), past < 0 ? 0 : 1]);
  }
  const there = own.find((piece) => slip.from >= piece.from && slip.from <= piece.to);
  const goesOn = stays || (isOn ? lane.to > slipped.to : lane.from < slipped.from);
  return {
    ...{ way, from: slipped.from, to: slipped.to, along: slip.from, joins: isOn, goesOn },
    ...{ line: flat(cornersOn(roads, great, from, to)), begins: from, own, lane: places },
    over: lane.over && { from: lane.over.from, to: lane.over.to },
    middle: there === undefined ? 0 : there.edge - there.wide / 2 + laneWide / 2,
  };
}

/** The corners of some steps of the map from one place to another. */
const cornersOn = (roads: Roads, run: Run, from: number, to: number): readonly Spot[] => [
  pointOn(roads, run, from),
  ...run.starts.filter((at) => at > from && at < to).map((at) => pointOn(roads, run, at)),
  pointOn(roads, run, to),
];

/** How wide a road is and where its line lies, by its lanes for each way where the map has them, or else as such a road usually is. */
function sizeOf(
  lanes: Lanes | undefined,
  other: Lanes | undefined,
  oneWay: boolean,
): Pick<RoadPiece, 'edge' | 'wide' | 'count'> {
  if (lanes !== undefined) {
    const count = lanes.count + (oneWay ? 0 : (other?.count ?? 1));
    return { edge: (lanes.halves / 2) * laneWide, wide: count * laneWide, count };
  }
  const wide = oneWay ? ringLaneWide : 2 * laneWide;
  return { edge: wide / 2, wide, count: oneWay ? 1 : 2 };
}

const rounded = (metres: number): number => Math.round(metres * 100) / 100;
const flat = (line: readonly Spot[]): readonly number[] =>
  line.flatMap(({ x, y }) => [rounded(x), rounded(y)]);

/** A place in degrees, to the nearest decimetre. */
export const degreesIn =
  (roads: Roads) =>
  (spot: Spot): Degrees => {
    const { north, east } = roads.earthOf(spot);
    return [Math.round(east * 1e6) / 1e6, Math.round(north * 1e6) / 1e6];
  };
