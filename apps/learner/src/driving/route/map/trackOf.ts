// Turns a drive that the app has read into what the web part of the map draws
// (EP-024): degrees in place of the metres of the area.
import { pointOn, type Roads, type Spot, type Way } from '@teoriproffs/simulator/route';

import { spotsOf } from '../drawing';
import { metsOf } from '../lessons';
import type { Round } from '../round';

import type { Degrees, Track, TrackWay } from './track';

export function trackOf(
  round: Pick<Round, 'roads' | 'ways' | 'parts' | 'places' | 'notices' | 'trace'>,
  of: string,
): Track {
  const { roads, ways, parts, places, notices, trace } = round;
  const lineOf = (way: number, from: number, to: number) => {
    const driven = ways[way];
    return driven === undefined ? [] : spotsOf(roads, driven, from, to).map(degreesIn(roads));
  };
  const lines = parts.flatMap(({ ground, on }) =>
    on === undefined ? [] : [{ ground, points: lineOf(on.way, on.from, on.to) }],
  );
  return {
    of,
    lines: [
      // Outside the maps of the app the phone's own places are all that there is.
      ...(ways.length === 0
        ? [{ ground: 'town' as const, points: trace.map(degreesIn(roads)) }]
        : lines),
      ...notices.flatMap((notice) =>
        notice.kind === 'fast'
          ? [{ ground: 'over' as const, points: lineOf(notice.way, notice.along, notice.until) }]
          : [],
      ),
    ],
    ways: ways.map((way) => trackWay(roads, way)),
    places: places.flatMap((place, id) => {
      const mets = metsOf(place);
      return mets.length === 0 ? [] : [{ id, mets, at: degreesIn(roads)(place) }];
    }),
  };
}

function trackWay(roads: Roads, way: Way): TrackWay {
  const { moments, steps, starts } = way;
  const [from, to] = [moments[0]?.along ?? 0, moments.at(-1)?.along ?? 0];
  const corners = steps.flatMap((step, i) => {
    const along = starts[i] ?? 0;
    return along > from && along < to ? [[along, roads.spot(roads.step(step).from)] as const] : [];
  });
  const all: readonly (readonly [number, Spot])[] = [
    [from, pointOn(roads, way, from)],
    ...corners,
    [to, pointOn(roads, way, to)],
  ];
  return {
    points: all.map(([, spot]) => degreesIn(roads)(spot)),
    starts: all.map(([along]) => along),
    at: moments.map(({ at }) => at),
    along: moments.map(({ along }) => along),
  };
}

/** A place in degrees, to the nearest decimetre. */
export const degreesIn =
  (roads: Roads) =>
  (spot: Spot): Degrees => {
    const { north, east } = roads.earthOf(spot);
    return [Math.round(east * 1e6) / 1e6, Math.round(north * 1e6) / 1e6];
  };
