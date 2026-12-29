// How the car turned, as the phone felt it (EP-024). The gyroscope of a phone
// knows every small turn of the car, but it is never quite at zero, and the
// places come a little later than what it feels. Both are the same for a whole
// drive, so the headings of the places tell how much. When the two do not agree
// at all, the phone lay loosely or was in somebody's hand, and says nothing. Then
// the headings themselves are left, which a good receiver knows well at speed.
import type { Fix } from './match.ts';
import { turnBetween } from './pack.ts';

/** How far the car turned since the one before, in radians, positive to the left. */
export interface Felt {
  /** In seconds from the start of the drive. */
  readonly at: number;
  readonly turned: number;
}

/** How far the car has turned from the start to a moment of the places, or nothing where nobody felt it. */
export type Turning = (at: number) => number | undefined;

const settings = {
  /** Slower than this, in metres a second, a phone does not know its heading well enough. */
  quick: 6,
  /** A turn between two places so many apart is held against what was felt, and not over a longer time, in seconds. */
  apart: 3,
  longest: 8,
  /** From how many turns one can say anything, */
  least: 20,
  /** and how wrong eight of ten may be when the phone lies still in the car, in radians. */
  wrong: 0.044,
  most: 0.8,
  /** In the mean a turn is at the most so wrong, in radians, because somebody may have touched the phone. */
  touched: 0.15,
  /** How much later than what was felt a place may come, in seconds: tried in long steps first, and then around the best of them in short ones. */
  late: { first: -0.6, last: 2.6, long: 0.4, short: 0.1 },
  /** With a longer gap than this, in seconds, nobody knows how the car turned: between two sums, and between two headings. */
  gap: 1,
  silent: 3,
} as const;

/** How the car turned over a drive, or nothing when the phone did not lie still in it. */
export function turningOf(fixes: readonly Fix[], felt: readonly Felt[]): Turning | undefined {
  const turned = summed(felt, settings.gap);
  const quick = fixes.filter(
    ({ heading, speed }) => heading !== undefined && (speed ?? 0) > settings.quick,
  );
  const fit = (late: number): Fit | undefined => {
    const turns = quick.slice(settings.apart).flatMap((there, i) => {
      const here = quick[i]!;
      const lasted = there.at - here.at;
      const [one, other] = [turned(here.at - late), turned(there.at - late)];
      if (lasted > settings.longest || one === undefined || other === undefined) return [];
      const heard = turnBetween(-radians(here.heading!), -radians(there.heading!));
      return [{ apart: other - one - heard, lasted }];
    });
    if (turns.length < settings.least) return undefined;
    const zero = nth(
      turns.map(({ apart, lasted }) => apart / lasted),
      0.5,
    );
    const wrong = turns.map(({ apart, lasted }) => Math.abs(apart - zero * lasted));
    const sum = wrong.reduce((all, one) => all + Math.min(one, settings.touched), 0);
    return { late, zero, mean: sum / wrong.length, most: nth(wrong, settings.most) };
  };
  const { first, last, long, short } = settings.late;
  const about = nearest(between(first, last, long).map(fit));
  if (about === undefined) return undefined;
  const near = between(about.late - long + short, about.late + long - short, short);
  const best = nearest([about, ...near.map(fit)]);
  if (best === undefined || best.most > settings.wrong) return undefined;
  const { late, zero } = best;
  return (at) => {
    const all = turned(at - late);
    return all === undefined ? undefined : all - zero * at;
  };
}

/** How the car turned by the headings of the places alone, second by second. */
export function headingsOf(fixes: readonly Fix[]): Turning {
  const turns: Felt[] = [];
  let before: number | undefined;
  for (const { at, heading, speed } of fixes) {
    if (heading === undefined || (speed ?? 0) <= settings.quick) continue;
    const turned = before === undefined ? 0 : turnBetween(-radians(before), -radians(heading));
    turns.push({ at, turned });
    before = heading;
  }
  return summed(turns, settings.silent);
}

/** What was felt, held against places that came so much later. */
interface Fit {
  readonly late: number;
  /** What the phone says when it does not turn, in radians a second. */
  readonly zero: number;
  /** How wrong a turn is then in the mean, and most of them at the most, in radians. */
  readonly mean: number;
  readonly most: number;
}

/** The one with the least wrong in the mean. That hangs on the few sharp turns of a road that goes nearly straight on, and most turns say little there. */
const nearest = (all: readonly (Fit | undefined)[]): Fit | undefined =>
  all.reduce((best, one) => (one !== undefined && !(best && best.mean <= one.mean) ? one : best));

/** The numbers from the first to the last one, in steps. */
const between = (first: number, last: number, step: number): readonly number[] =>
  Array.from({ length: Math.round((last - first) / step) + 1 }, (_, i) => first + i * step);

/** All the turns up to a moment, or nothing in a gap between two of them that is longer than so many seconds. */
function summed(felt: readonly Felt[], longest: number): Turning {
  const all = new Float64Array(felt.length);
  felt.forEach(({ turned }, i) => {
    all[i] = (all[i - 1] ?? 0) + turned;
  });
  return (at) => {
    let [low, high] = [0, felt.length];
    while (low < high) {
      const half = (low + high) >> 1;
      if (felt[half]!.at < at) low = half + 1;
      else high = half;
    }
    const [before, after] = [felt[low - 1], felt[low]];
    if (before === undefined || after === undefined) return undefined;
    const gap = after.at - before.at;
    if (gap > longest) return undefined;
    return all[low - 1]! + ((at - before.at) / gap) * after.turned;
  };
}

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** The one of a list that a part of them is under. */
export function nth(list: readonly number[], part: number): number {
  return [...list].sort((one, other) => one - other)[Math.floor(part * (list.length - 1))]!;
}
