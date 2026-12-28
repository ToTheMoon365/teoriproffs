// How fast they drove, next to the limit of each road (EP-024), in slices of
// the drive that are as long as each other, so that a small picture can show a
// long drive without losing how fast the car went at most.
import { stepAt, type Moment, type Way } from './match.ts';
import { isTooFast } from './notices.ts';
import type { Roads } from './pack.ts';

export interface Slice {
  /** The highest speed in it, in km/h, and the limit there where the map says one. */
  readonly speed: number;
  readonly limit: number | undefined;
  /** Whether the car went faster than the limit, by more than a phone may be wrong. */
  readonly over: boolean;
  /** Where that was: which of the ways, and how far from its start, in metres. */
  readonly way: number;
  readonly along: number;
}

/** The drive in so many slices of time. A slice in which the phone was silent, or the car on no road, is empty. */
export function paceOf(
  roads: Roads,
  ways: readonly Way[],
  { from, lasted }: { readonly from: number; readonly lasted: number },
  count: number,
): readonly (Slice | undefined)[] {
  const slices = new Array<Slice | undefined>(count).fill(undefined);
  ways.forEach((way, index) => {
    const top = new Map<number, Moment>();
    for (const moment of way.moments) {
      const slice = Math.min(Math.floor(((moment.at - from) / lasted) * count), count - 1);
      if (moment.speed > (top.get(slice)?.speed ?? -1)) top.set(slice, moment);
    }
    for (const [slice, moment] of top) {
      if (slice < 0) continue;
      slices[slice] = {
        speed: moment.speed * 3.6,
        limit: roads.roadOf(stepAt(way, moment.along)).limit,
        over: isTooFast(roads, way, moment),
        way: index,
        along: moment.along,
      };
    }
  });
  return slices;
}
