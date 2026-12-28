// The deer that run over the country road (SWR-APP-540).
import { describe, expect, it } from '@jest/globals';

import { largeFrom } from './deer-size';

describe('the deer of the scene', () => {
  it('TC-APP-428 are larger than real ones, and larger still from high above', () => {
    const [mother = 0, young = 0] = largeFrom(0);
    expect(mother).toBeCloseTo(1.8);
    expect(young).toBeLessThan(mother);
    // The eyes of whoever drives, and the picture behind the car.
    expect(largeFrom(1.2)).toEqual(largeFrom(0));
    expect(largeFrom(60)[0]).toBeCloseTo(2.34);
    const heights = [0, 10, 20, 30, 40, 60].map((high) => largeFrom(high)[0] ?? 0);
    expect(heights).toEqual([...heights].sort((one, other) => one - other));
  });
});
