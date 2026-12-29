// How fast they drove, next to the limit of each road (EP-024), in slices of
// the drive that are as long as each other, so that a small picture can show a
// long drive without losing how fast the car went at most.
import { stepAt, type Moment, type Way } from './match.ts';
import { timesTooFast } from './notices.ts';
import type { Roads } from './pack.ts';

export interface Slice {
  /** The highest speed in it, in km/h, and the limit there where the map says one. */
  readonly speed: number;
  readonly limit: number | undefined;
  /** Whether the car went faster than the limit there for so long that it counts. */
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
    const times = timesTooFast(roads, way).map((time) => [time[0]!.at, time.at(-1)!.at] as const);
    for (const moment of way.moments) {
      const slice = Math.min(Math.floor(((moment.at - from) / lasted) * count), count - 1);
      if (moment.speed > (top.get(slice)?.speed ?? -1)) top.set(slice, moment);
    }
    for (const [slice, moment] of top) {
      if (slice < 0) continue;
      slices[slice] = {
        speed: moment.speed * 3.6,
        limit: roads.roadOf(stepAt(way, moment.along)).limit,
        over: times.some(([begins, ends]) => moment.at >= begins && moment.at <= ends),
        way: index,
        along: moment.along,
      };
    }
  });
  return slices;
}
