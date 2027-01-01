import { describe, expect, it } from '@jest/globals';

import { pointOn } from '../home/road';

import { placeAt, roadEnd, roadPath, turnOn, wayCurve, wayMeasures } from './wayRoad';

/** The drawing on a page 393 dp wide. */
const curve = wayCurve(393, wayMeasures.height, 1);
const flag = 393 - wayMeasures.flagFromEnd;

describe("the learner's road (C60, SWR-APP-304)", () => {
  it('goes along the foot of the drawing and rises to the end side', () => {
    expect(curve).toEqual([
      [-24, 112],
      [146, 120],
      [258, 64],
      [417, 56],
    ]);
    expect(roadPath(curve)).toBe('M-24 112C146 120 258 64 417 56');
    const [x, y] = pointOn(curve, placeAt(curve, 200));
    expect(x).toBeCloseTo(200, 3);
    expect(y).toBeGreaterThan(80);
    expect(turnOn(curve, placeAt(curve, 200))).toBeLessThan(0);
  });

  it('has the flag and the foot of the barrier within the drawing', () => {
    const flagY = pointOn(curve, placeAt(curve, flag))[1];
    const barrierY = pointOn(curve, placeAt(curve, wayMeasures.barrier))[1];
    expect(flagY).toBeGreaterThan(58);
    expect(barrierY + wayMeasures.road / 2 + 16).toBeLessThan(wayMeasures.height);
  });

  it('ends before the flag when the access does, and never on the barrier or at the flag', () => {
    const endX = (share: number) => pointOn(curve, roadEnd(curve, share, 58, flag))[0];
    expect(roadEnd(curve, 1, 58, flag)).toBe(1);
    // A month of the 47 days to Elin's test.
    expect(endX(31 / 47)).toBeCloseTo(232, 0);
    expect(endX(0.01)).toBeGreaterThan(wayMeasures.barrier + 40);
    expect(endX(0.99)).toBeLessThan(flag - 40);
  });
});
