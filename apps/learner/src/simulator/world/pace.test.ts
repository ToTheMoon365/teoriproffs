// How sharp the picture is on phones of different kinds (SWR-APP-374).
import { describe, expect, test } from '@jest/globals';

import { drivePace, Pace, type Sharpness } from './pace';

/** A phone: its screen, and how long it takes to draw a picture, in milliseconds. */
interface Phone {
  readonly points: number;
  /** How long the screen takes between two pictures. */
  readonly beat: number;
  /** What a picture takes whatever its points are, and what it takes with one point for each dp. */
  readonly always: number;
  readonly perPoint: number;
}

const fast: Phone = { points: 3, beat: 8.33, always: 2, perPoint: 0.6 };
const middle: Phone = { points: 3, beat: 8.33, always: 2, perPoint: 1.4 };
const slow: Phone = { points: 2.6, beat: 16.67, always: 6, perPoint: 9 };

/** Draws for so many seconds, and gives the sharpness at the end and how often it changed. */
function draws(
  pace: Pace,
  phone: Phone,
  seconds: number,
  { moving = true, late = () => 0 }: { moving?: boolean; late?: (at: number) => number } = {},
): { ratio: number; changes: number } {
  let changes = 0;
  for (let at = 0; at < seconds * 1000;) {
    const takes = phone.always + phone.perPoint * pace.ratio ** 2 + late(at);
    // A picture comes when the screen is ready for it.
    const gap = Math.max(1, Math.ceil(takes / phone.beat - 0.001)) * phone.beat;
    if (pace.next(gap, moving)) changes += 1;
    at += gap;
  }
  return { ratio: pace.ratio, changes };
}

const pace = (phone: Phone, kept?: Sharpness) => new Pace(phone.points, kept);

describe('the sharpness of a scene that moves', () => {
  test('a fast phone gets all the points of its screen', () => {
    expect(draws(pace(fast), fast, 6).ratio).toBe(3);
  });

  test('a phone that keeps its pace with two points stays there, and seldom tries more', () => {
    const drawn = draws(pace(middle), middle, 60);
    expect(drawn.ratio).toBe(2);
    expect(drawn.changes).toBeLessThan(12);
  });

  test('a slow phone comes to its own sharpness within three seconds, and keeps 48 pictures a second', () => {
    const own = pace(slow);
    const { ratio } = draws(own, slow, 3);
    expect(ratio).toBeLessThan(1.2);
    expect(slow.always + slow.perPoint * ratio ** 2).toBeLessThan(20.8);
  });

  test('a phone that cannot keep up at all gets the fewest points', () => {
    const hopeless: Phone = { points: 2, beat: 16.67, always: 150, perPoint: 60 };
    expect(draws(pace(hopeless), hopeless, 8).ratio).toBe(1);
  });

  test('a sheet that opens takes nothing from the sharpness', () => {
    const own = pace(fast, { moves: 3, rests: 3 });
    const { ratio, changes } = draws(own, fast, 3, { late: (at) => (at < 300 ? 25 : 0) });
    expect([ratio, changes]).toEqual([3, 0]);
  });

  test('when something else takes the time the picture keeps its points', () => {
    const busy: Phone = { points: 3, beat: 8.33, always: 21, perPoint: 0.1 };
    expect(draws(pace(busy), busy, 20).ratio).toBeGreaterThanOrEqual(1.65);
  });

  test('the points come back when a hot phone has cooled down', () => {
    const own = pace(middle);
    expect(draws(own, { ...middle, perPoint: 5 }, 6).ratio).toBe(1.65);
    expect(draws(own, middle, 25).ratio).toBe(2);
  });
});

test('a drive says how many pictures a second it had, and the time within which 95 % of them came', () => {
  // 95 pictures at the pace of the screen, and five that came late.
  const gaps = Array.from({ length: 100 }, (_, index) => (index % 20 === 7 ? 25 : 8));
  expect(drivePace(gaps, 3)).toEqual({ pictures: 100_000 / 885, within: 8, sharpness: 3 });
  expect(drivePace([...gaps, 25], 3)?.within).toBe(25);
  // A still picture has no pace.
  expect(drivePace([16], 3)).toBeNull();
});

test('a scene that rests has the points of the screen, and the phone remembers both', () => {
  const own = pace(middle);
  draws(own, middle, 3);
  expect(draws(own, middle, 3, { moving: false }).ratio).toBe(3);
  expect(own.kept).toEqual({ moves: 2, rests: 3 });
  expect(pace(middle, { moves: 1.35, rests: 2.5 }).kept).toEqual({ moves: 1.35, rests: 2.5 });
});
