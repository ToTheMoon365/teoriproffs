// Turns a drive that the app has read into what the web part of the map draws
// (EP-024): degrees in place of the metres of the area, and the way for its film.
import type { Roads, Spot } from '@teoriproffs/simulator/route';

import { wayIn } from '../../film/scene';
import { spotsOf } from '../drawing';
import type { Round } from '../round';

import type { Degrees, Track } from './track';

export function trackOf(
  round: Pick<Round, 'roads' | 'ways' | 'parts' | 'notices' | 'trace'>,
  of: string,
): Track {
  const { roads, ways, parts, notices, trace } = round;
  const inks = [
    ...parts.flatMap(({ ground, on }) => (on === undefined ? [] : [{ ground, ...on }])),
    ...notices.flatMap(({ kind, way, along, until }) =>
      kind === 'fast' ? [{ ground: 'over' as const, way, from: along, to: until }] : [],
    ),
  ];
  const [zero, one] = [roads.earthOf({ x: 0, y: 0 }), roads.earthOf({ x: 1, y: 1 })];
  return {
    of,
    lines:
      // Outside the maps of the app the phone's own places are all that there is.
      ways.length === 0
        ? [{ ground: 'town' as const, points: trace.map(degreesIn(roads)) }]
        : inks.map(({ ground, way, from, to }) => {
            const driven = ways[way];
            const spots = driven === undefined ? [] : spotsOf(roads, driven, from, to);
            return { ground, points: spots.map(degreesIn(roads)) };
          }),
    ways: ways.map((way) => wayIn(roads, way)),
    earth: { at: [zero.east, zero.north], metre: [one.east - zero.east, one.north - zero.north] },
    inks,
  };
}

/** A place in degrees, to the nearest decimetre. */
export const degreesIn =
  (roads: Roads) =>
  (spot: Spot): Degrees => {
    const { north, east } = roads.earthOf(spot);
    return [Math.round(east * 1e6) / 1e6, Math.round(north * 1e6) / 1e6];
  };
