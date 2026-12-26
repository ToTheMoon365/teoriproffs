import { describe, expect, it } from 'vitest';

import { crossingOf, edgesOf, type Point } from '../src/index.ts';

const crossing = crossingOf({ signs: {}, turned: 0 });

/** The straight pieces of a line. */
const piecesOf = (line: readonly Point[]): (readonly [from: Point, to: Point])[] =>
  line.slice(1).map((to, index) => [line[index] ?? to, to]);

describe('The edges of the asphalt', () => {
  it('gives one line for each corner of a crossing, from where one road ends to where the other does', () => {
    const lines = edgesOf(crossing);
    expect(lines).toHaveLength(4);
    for (const line of lines) {
      for (const [x, y] of [...line.slice(0, 1), ...line.slice(-1)]) {
        expect(Math.max(Math.abs(x), Math.abs(y))).toBeCloseTo(46);
      }
    }
  });

  it('follows the edge closely with few points', () => {
    for (const line of edgesOf(crossing)) {
      for (const [[x0, y0], [x, y]] of piecesOf(line)) {
        for (const part of [0, 0.25, 0.5, 0.75, 1]) {
          const off = crossing.road(x0 + (x - x0) * part, y0 + (y - y0) * part);
          expect(Math.abs(off)).toBeLessThan(0.01);
        }
      }
      expect(line.length).toBeLessThan(40);
    }
  });

  it('has the land on the left', () => {
    for (const line of edgesOf(crossing)) {
      for (const [[x0, y0], [x, y]] of piecesOf(line)) {
        const long = Math.hypot(x - x0, y - y0);
        const left: Point = [(x + x0) / 2 - (y - y0) / long, (y + y0) / 2 + (x - x0) / long];
        expect(crossing.road(...left)).toBeGreaterThan(0.5);
      }
    }
  });

  it('closes a ring', () => {
    const round = { road: (x: number, y: number) => Math.hypot(x, y) - 10 };
    const [ring = [], ...others] = edgesOf(round, { reach: 20, square: 0.8 });
    expect(others).toHaveLength(0);
    expect(ring.length).toBeGreaterThan(40);
    expect(ring.at(-1)).toEqual(ring[0]);
    for (const [x, y] of ring) expect(Math.hypot(x, y)).toBeCloseTo(10);
  });
});
