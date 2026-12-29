// The lines of the picture of the speed (EP-024): under the speed the colour of
// where they drove, over the limit what was too much, and the limit itself in
// steps, because it changes at a sign. All lengths are in dp.
import type { Ground, Part, Slice } from '@teoriproffs/simulator/route';

import { grounds } from './grounds';

export interface PaceShape {
  readonly under: Readonly<Record<Ground, string>>;
  readonly over: string;
  readonly limits: string;
}

interface Drawn {
  readonly pace: readonly (Slice | undefined)[];
  readonly parts: readonly Part[];
  readonly from: number;
  readonly lasted: number;
}

/** The highest that the picture reaches at least, in km/h, how much air is over it, and how high a car that stands still is, in dp. */
const least = { top: 60, air: 1.08, stands: 3 };

export function paceShape(drawn: Drawn, width: number, high: number): PaceShape {
  const { pace, parts, from, lasted } = drawn;
  const wide = width / pace.length;
  const partAt = pace.map((_, i) => {
    const at = from + ((i + 0.5) / pace.length) * lasted;
    return parts.find((part) => at >= part.at && at < part.at + part.lasted);
  });
  // A car that drives about in a car park is on no road, and has the speed of its whole stay.
  const speeds = pace.map((slice, i) => {
    const part = partAt[i];
    if (slice !== undefined) return slice.speed;
    return part?.on === undefined && part !== undefined
      ? (part.length / part.lasted) * 3.6
      : undefined;
  });
  const top = Math.max(
    least.top,
    ...speeds.map((speed) => speed ?? 0),
    ...pace.map((slice) => slice?.limit ?? 0),
  );
  const y = (kmh: number) => high - (kmh / top / least.air) * high;
  const speedAt = (i: number) => Math.min(y(speeds[i] ?? 0), high - least.stands);
  /** Where the line of the speed is between two slices, or at the end of what the phone heard. */
  const between = (i: number) =>
    speeds[i - 1] === undefined
      ? speedAt(i)
      : speeds[i] === undefined
        ? speedAt(i - 1)
        : (speedAt(i - 1) + speedAt(i)) / 2;

  const under: Record<Ground, string> = { town: '', country: '', motorway: '', yard: '' };
  let [over, limits] = ['', ''];
  let last: number | undefined;
  pace.forEach((slice, i) => {
    const [left, middle, right] = [i * wide, (i + 0.5) * wide, (i + 1) * wide];
    const ground = partAt[i]?.ground;
    if (ground !== undefined && speeds[i] !== undefined) {
      under[ground] += closed([
        [left, high],
        [left, between(i)],
        [middle, speedAt(i)],
        [right, between(i + 1)],
        [right, high],
      ]);
    }
    const limit = slice?.limit;
    if (slice === undefined || limit === undefined) {
      last = undefined;
      return;
    }
    const line = y(limit);
    limits += `${last === undefined ? `M${dp(left)} ${dp(line)}` : last === line ? '' : `V${dp(line)}`}H${dp(right)}`;
    last = line;
    if (slice.over) {
      over += closed([
        [left, line],
        [left, Math.min(between(i), line)],
        [middle, Math.min(speedAt(i), line)],
        [right, Math.min(between(i + 1), line)],
        [right, line],
      ]);
    }
  });
  return { under, over, limits };
}

/** For how long they drove on each kind of ground, in seconds, in the order of the page. */
export function shares(parts: readonly Part[]): readonly (readonly [Ground, number])[] {
  return grounds
    .map(
      (ground) =>
        [
          ground,
          parts
            .filter((part) => part.ground === ground)
            .reduce((sum, { lasted }) => sum + lasted, 0),
        ] as const,
    )
    .filter(([, lasted]) => lasted >= 30);
}

const dp = (value: number) => value.toFixed(1);
const closed = (corners: readonly (readonly [number, number])[]) =>
  `${corners.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${dp(x)} ${dp(y)}`).join('')}Z`;
