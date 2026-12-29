// How the car turned, as the phone felt it (EP-024). The gyroscope of a phone
// knows every small turn of the car, but it is never quite at zero, and the
// places come a little later than what it feels. Both are the same for a whole
// drive, so the headings of the places tell how much. When the two do not agree
// at all, the phone lay loosely or was in somebody's hand, and says nothing.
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
  /** How much later than what was felt a place may come, in seconds. */
  late: Array.from({ length: 23 }, (_, i) => (i - 6) / 10),
  /** With a longer gap than this, in seconds, nobody knows how the car turned. */
  gap: 1,
} as const;

/** How the car turned over a drive, or nothing when the phone did not lie still in it. */
export function turningOf(fixes: readonly Fix[], felt: readonly Felt[]): Turning | undefined {
  const sum = summed(felt);
  const quick = fixes.filter(
    ({ heading, speed }) => heading !== undefined && (speed ?? 0) > settings.quick,
  );
  let best: { late: number; zero: number; wrong: number } | undefined;
  for (const late of settings.late) {
    const turns = quick.slice(settings.apart).flatMap((there, i) => {
      const here = quick[i]!;
      const lasted = there.at - here.at;
      const [one, other] = [sum(here.at - late), sum(there.at - late)];
      if (lasted > settings.longest || one === undefined || other === undefined) return [];
      const heard = turnBetween(-radians(here.heading!), -radians(there.heading!));
      return [{ apart: other - one - heard, lasted }];
    });
    if (turns.length < settings.least) continue;
    const zero = nth(
      turns.map(({ apart, lasted }) => apart / lasted),
      0.5,
    );
    const wrong = nth(
      turns.map(({ apart, lasted }) => Math.abs(apart - zero * lasted)),
      settings.most,
    );
    if (best === undefined || wrong < best.wrong) best = { late, zero, wrong };
  }
  if (best === undefined || best.wrong > settings.wrong) return undefined;
  const { late, zero } = best;
  return (at) => {
    const turned = sum(at - late);
    return turned === undefined ? undefined : turned - zero * at;
  };
}

/** All that was felt up to a moment. */
function summed(felt: readonly Felt[]): Turning {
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
    if (gap > settings.gap) return undefined;
    return all[low - 1]! + ((at - before.at) / gap) * after.turned;
  };
}

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** The one of a list that a part of them is under. */
export function nth(list: readonly number[], part: number): number {
  return [...list].sort((one, other) => one - other)[Math.floor(part * (list.length - 1))]!;
}
