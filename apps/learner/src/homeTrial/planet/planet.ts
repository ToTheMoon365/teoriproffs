// How the planet turns, grows and changes its sky (WP-257), without a picture.
// Its places are counted from the next step, and on past the last one as the car
// drives round.
import { mod, smooth } from '../stage';

import { lap, perPlace, type Growth } from './planetPictures';

/** How many places the planet has: the next step, and the six parts. */
export const placeCount = 7;

/** How far the planet has grown when it looks as in the pictures `half`. */
export const halfAt = 0.55;

/** The two stages that the planet stands between at `level`, or one of them when it stands on it. */
export function stagesAt(level: number): { low: Growth | undefined; high: Growth | undefined } {
  if (level <= 0) return { low: 'white', high: undefined };
  if (level >= 1) return { low: undefined, high: 'green' };
  return level <= halfAt ? { low: 'white', high: 'half' } : { low: 'half', high: 'green' };
}

/** A colour as three numbers from 0 to 1. */
type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];
const sky = (high: string, middle: string, low: string, sun: string) => ({
  high: rgb(high),
  middle: rgb(middle),
  low: rgb(low),
  sun: rgb(sun),
});

/** The sky of each place, in the colour of its part: from the top, and the light of its sun. */
const skies = [
  sky('#a5ccf4', '#d9e9f8', '#fff3df', '#fff0d6'),
  sky('#cbe3a6', '#e6f2cd', '#fdfbe8', '#fff6db'),
  sky('#fcdc83', '#feebb4', '#fff8e3', '#fff4d2'),
  sky('#93d6de', '#c9ecee', '#f3fbf4', '#fff8e8'),
  sky('#bdabeb', '#dfd5f4', '#fbf1ec', '#ffeee2'),
  sky('#f8ab8d', '#fdd2b4', '#fff1d6', '#ffe3c0'),
  sky('#84b3ec', '#bcd7f6', '#eef6fe', '#fff6ea'),
] as const;

/** The sky between two places. `at` counts the places, and goes on past the last. */
export function skyAt(at: number) {
  'worklet';
  const here = Math.floor(at);
  const share = smooth(0.15, 0.85, at - here);
  const from = skies[mod(here, placeCount)] ?? skies[0];
  const to = skies[mod(here + 1, placeCount)] ?? skies[0];
  const between = (a: Rgb, b: Rgb): number[] => [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share,
    a[2] + (b[2] - a[2]) * share,
  ];
  return {
    high: between(from.high, to.high),
    middle: between(from.middle, to.middle),
    low: between(from.low, to.low),
    sun: between(from.sun, to.sun),
  };
}

/** How long the road is from one place to the next, and between two spokes of a wheel that look the same, in metres. */
const road = 12.03;
const spokes = 0.415;

/**
 * The cell of the car's picture. Its wheels roll as far as the road goes by.
 *
 * @param at Where the car is, in places.
 * @param heading 0 as it drives on, 1 as it drives back, and between them, or between 1 and 2, as it turns round.
 */
export function poseOf(at: number, heading: number): number {
  'worklet';
  const roll = Math.floor(mod((Math.abs(at) * road) / spokes, 1) * 8);
  const turnedBy = mod(heading, 2);
  const step = (share: number) => Math.min(10, Math.max(0, Math.floor(share * 12 - 0.5)));
  if (turnedBy === 0) return roll;
  if (turnedBy < 1) return 8 + step(turnedBy);
  return turnedBy === 1 ? 19 + roll : 27 + step(turnedBy - 1);
}

/** The two pictures nearest to where the car is, how far each is turned, and how much of the second shows. */
export function around<Picture>(
  pictures: readonly (Picture | null)[],
  at: number,
): { a: Picture | null; b: Picture | null; turnA: number; turnB: number; share: number } {
  'worklet';
  const f = mod(at * perPlace, lap);
  const i = Math.floor(f);
  let below = 0;
  while (below < lap && pictures[mod(i - below, lap)] === null) below += 1;
  let above = 1;
  while (above < lap && pictures[mod(i + above, lap)] === null) above += 1;
  const a = pictures[mod(i - below, lap)] ?? null;
  const b = pictures[mod(i + above, lap)] ?? null;
  const one = (2 * Math.PI) / lap;
  const toA = f - i + below;
  const toB = above - (f - i);
  return {
    a,
    b,
    turnA: -toA * one,
    turnB: toB * one,
    share: a === null || b === null ? 0 : smooth(0.3, 0.7, toA / (toA + toB)),
  };
}
