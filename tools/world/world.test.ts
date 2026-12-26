// The parts of the world's tools that need no browser.
import { RightOfWay } from '@teoriproffs/simulator';
import { describe, expect, test } from 'vitest';

import { costOf, partOf, type Picture } from './meter.ts';
import { situations } from './world.ts';

const picture = (at: number, more: Partial<Picture> = {}): Picture => ({
  at,
  drawings: 40,
  triangles: 120_000,
  processor: 2,
  ...more,
});

describe('what a picture costs', () => {
  test('the middle value, and the one that 95 % lie under', () => {
    const values = Array.from({ length: 100 }, (_, index) => 100 - index);
    expect(partOf(values, 0.5)).toBe(51);
    expect(partOf(values, 0.95)).toBe(96);
    expect(partOf([], 0.5)).toBeUndefined();
  });

  test('one row has the pace, the times and the drawings', () => {
    const pictures = [0, 16, 32, 48].map((at) => picture(at, { graphics: at === 48 ? 9 : 5 }));
    expect(costOf(pictures)).toBe(
      ' 63 pictures/s | processor 2.0 / 2.0 / 2.0 ms | graphics 5.0 / 5.0 / 9.0 ms | 40 drawings | 120000 triangles',
    );
  });

  test('a Chrome that cannot time the graphics chip says so', () => {
    expect(costOf([picture(0), picture(16)])).toContain('graphics unknown');
    expect(costOf([])).toContain('no pictures');
  });
});

describe('the situations to look at', () => {
  test('all nine of the test package, each with a right order and a wrong one', () => {
    const all = situations();
    expect(all.map(({ number }) => number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const { scene, right, wrong } of all) {
      expect(right).toHaveLength(3);
      expect(new RightOfWay(scene).mistakeIn(right)).toBeUndefined();
      expect(new RightOfWay(scene).mistakeIn(wrong)).toBeDefined();
    }
  });

  test('only those that are asked for', () => {
    expect(situations([8, 3]).map(({ number }) => number)).toEqual([3, 8]);
  });
});
