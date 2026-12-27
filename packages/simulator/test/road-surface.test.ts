import { describe, expect, it } from 'vitest';

import { motorway, offRoad, stretchesOf } from '../src/index.ts';
import { must } from './must.ts';

const road = motorway();
const stretches = stretchesOf(road);

describe('TC-APP-335 the ground of the motorway in strips (SWR-APP-453)', () => {
  it('covers the whole road, one stretch after the other', () => {
    let from = 0;
    for (const strips of stretches) {
      for (const strip of strips) expect(strip.from).toBe(from);
      const { to } = must(strips[0]);
      expect(to).toBeGreaterThan(from);
      from = to;
    }
    expect(from).toBe(road.line.length);
  });

  it('has land between two strips, and no two of them over each other', () => {
    for (const strips of stretches) {
      const { from, to } = must(strips[0]);
      for (let s = from + 0.01; s < to; s += Math.min(3, (to - from) / 4)) {
        for (const [index, strip] of strips.entries()) {
          expect(strip.left(s)).toBeGreaterThan(strip.right(s));
          const beside = strips[index + 1];
          if (beside !== undefined) expect(beside.right(s)).toBeGreaterThan(strip.left(s));
        }
      }
    }
  });

  it('is where the engine has asphalt, and nowhere else', () => {
    for (let s = 5; s < road.line.length; s += 13.7) {
      const strips = must(stretches.find((all) => s >= must(all[0]).from && s <= must(all[0]).to));
      for (let d = -60; d <= 40; d += 0.85) {
        const isOn = strips.some(({ right, left }) => d > right(s) && d < left(s));
        expect(isOn).toBe(offRoad(road, s, d) < 0);
      }
    }
  });
});
