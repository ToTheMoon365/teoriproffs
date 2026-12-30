// Turns a drive that the app has read into what the web part of the map draws
// (EP-024): degrees in place of the metres of the area, and the way for its film.
import {
  laneWide,
  ringLaneWide,
  signalsOf,
  type Lanes,
  type Roads,
  type Spot,
  type Way,
} from '@teoriproffs/simulator/route';

import { armsOf, type Ringed } from '../../film/rings';
import { calmIn, inLanes, movesOn, shownOn, wayIn } from '../../film/way';
import type { Round } from '../round';

import { wideBends } from './tour';
import type { Degrees, RingRoad, RoadPiece, Track } from './track';

export function trackOf(
  round: Pick<Round, 'roads' | 'ways' | 'places' | 'parts' | 'notices' | 'trace' | 'changes'>,
  of: string,
  said = '',
): Track {
  const { roads, ways, places, parts, notices, trace, changes } = round;
  const { laned, ringed } = shownOn(roads, ways, places, changes);
  const shown = ways.map((_, i) =>
    [...laned, ...ringed]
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
    signals: signalsOf(roads, ways, places, movesOn(calms)),
    earth: { at: [zero.east, zero.north], metre: [one.east - zero.east, one.north - zero.north] },
    inks,
  };
}

/** How wide the way around a roundabout with one lane is, in metres, and so where the map does not say how many it has. */
const oneLaneWide = 6;

/** A roundabout on the way of the car, with every road that meets it. */
export function ringRoadOf(roads: Roads, way: Way, ringed: Ringed): RingRoad {
  const { ring, round, lanes = 0, ...on } = ringed;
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
