// The signs that share a post on the map of a drive (EP-024).
import { describe, expect, test } from '@jest/globals';

import { must } from '../../../test/must';
import type { Picture } from '../signs';

import { leadOf, platesOf, stacksOf } from './stack';
import type { TrackStop } from './track';

const stop = (picture: Picture, along: number, more: Partial<TrackStop> = {}): TrackStop => ({
  ...{ id: along, picture, rank: 1000, practise: false, tells: false, calm: false },
  ...{ way: 0, along, at: [0, 0] },
  ...more,
});
const postsOf = (...stops: readonly TrackStop[]) =>
  stacksOf(stops).map((stack) => stack.map(({ picture }) => picture));

describe('TC-APP-477 the signs of one post', () => {
  test('are those that stand together, in the order of a real post', () => {
    expect(postsOf(stop('mainRoad', 100), stop('limit-60', 102))).toEqual([
      ['limit-60', 'mainRoad'],
    ]);
    expect(postsOf(stop('mainRoad', 100), stop('sign-a19', 101), stop('limit-70', 110))).toEqual([
      ['sign-a19', 'limit-70', 'mainRoad'],
    ]);
    expect(postsOf(stop('endsIn-200', 100), stop('limit-60', 100))).toEqual([
      ['limit-60', 'endsIn-200'],
    ]);
    // What is no sign, such as the lights, is under them.
    expect(postsOf(stop('signals', 100), stop('mainRoad', 90))).toEqual([['mainRoad', 'signals']]);
  });

  test('are no more than three, and not those further on along the way or on another one', () => {
    // Four have two posts, with those together that stand nearest to each other.
    const four = [stop('hump', 100), stop('walkers', 120), stop('mainRoad', 121)];
    expect(postsOf(...four, stop('limit-60', 123))).toEqual([
      ['hump'],
      ['limit-60', 'walkers', 'mainRoad'],
    ]);
    expect(postsOf(stop('mainRoad', 100), stop('limit-60', 140))).toHaveLength(2);
    expect(postsOf(stop('mainRoad', 100), stop('limit-60', 100, { way: 1 }))).toHaveLength(2);
  });

  test('do not take in the sign on an island, nor what there is to practise', () => {
    expect(postsOf(stop('ring', 100), stop('limit-60', 104))).toHaveLength(2);
    expect(postsOf(stop('limit-50', 100, { practise: true }), stop('mainRoad', 104))).toEqual([
      ['limit-50'],
      ['mainRoad'],
    ]);
  });

  test('stand where the one that tells most does', () => {
    const [stack] = stacksOf([stop('limit-60', 90), stop('walkers', 100, { rank: 3 })]);
    expect(leadOf(must(stack)).along).toBe(100);
  });

  test('lie one above another, and one alone is as large as before', () => {
    expect(platesOf(['limit-60'], 46)).toMatchObject({
      wide: 46,
      high: 46,
      each: [{ middle: 23 }],
    });
    const { wide, high, each } = platesOf(['limit-60', 'mainRoad'], 46);
    const [limit, main] = [must(each[0]), must(each[1])];
    expect(limit.high + main.high).toBeLessThan(high);
    expect(main.middle - limit.middle).toBeGreaterThan((limit.high + main.high) / 2);
    expect(main.middle + main.high / 2).toBeCloseTo(high);
    expect(wide).toBe(Math.max(limit.wide, main.wide));
    // The sign of a main road is the smaller of the two, as on the road.
    expect(main.wide).toBeLessThan(limit.wide);
  });
});
