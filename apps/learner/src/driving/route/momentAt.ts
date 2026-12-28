// Where they were at a second of the drive, and how fast they drove there
// (EP-024). While the phone was silent it is the moment nearest to that.
import { stepAt, type Ground } from '@teoriproffs/simulator/route';

import type { Round } from './round';

export interface MomentAt {
  /** In km/h, and the limit where the map says one. */
  readonly speed: number;
  readonly limit: number | undefined;
  /** The name of the street, and what kind of road it is. */
  readonly name: string;
  readonly ground: Ground | undefined;
}

export function momentAt(
  { ways, roads, parts }: Pick<Round, 'ways' | 'roads' | 'parts'>,
  second: number,
): MomentAt | undefined {
  let best: { readonly way: number; readonly moment: number; readonly away: number } | undefined;
  ways.forEach(({ moments }, way) => {
    let [low, high] = [0, moments.length - 1];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if ((moments[middle]?.at ?? 0) <= second) low = middle;
      else high = middle;
    }
    for (const moment of [low, high]) {
      const away = Math.abs((moments[moment]?.at ?? Infinity) - second);
      if (away < (best?.away ?? Infinity)) best = { way, moment, away };
    }
  });
  const way = best && ways[best.way];
  const moment = best && way?.moments[best.moment];
  if (way === undefined || moment === undefined) return undefined;
  const { limit, name } = roads.roadOf(stepAt(way, moment.along));
  const part = parts.find(({ at, lasted }) => second >= at && second < at + lasted);
  return { speed: moment.speed * 3.6, limit, name, ground: part?.ground };
}
