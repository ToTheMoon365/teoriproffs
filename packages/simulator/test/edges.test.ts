import { describe, expect, it } from 'vitest';

import { crossingOf, edgesOf, roundaboutOf, type Point } from '../src/index.ts';
import { must } from './must.ts';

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

  it('goes on straight out where one looks no farther', () => {
    const [near, far] = [edgesOf(crossing), edgesOf(crossing, { beyond: 50 })];
    expect(far.map((line) => line.slice(1, -1))).toEqual(near);
    for (const line of far) {
      for (const [end, before] of [
        [line[0], line[1]],
        [line.at(-1), line.at(-2)],
      ]) {
        const [[x, y], [x0, y0]] = [must(end), must(before)];
        expect(Math.max(Math.abs(x), Math.abs(y))).toBeCloseTo(96);
        // Out there the road is straight, so its edge goes on as it came.
        expect(Math.min(Math.abs(x - x0), Math.abs(y - y0))).toBeLessThan(0.01);
      }
    }
  });

  it('is round where the edge is round, also when one looks in large squares', () => {
    const ring = roundaboutOf({ turned: 0 });
    const lines = edgesOf(ring, { square: 0.8 });
    // The four corners, the middle, and the islands in the four roads.
    expect(lines).toHaveLength(13);
    for (const line of lines) {
      for (const [x, y] of line) expect(Math.abs(ring.road(x, y))).toBeLessThan(0.005);
      const pieces = piecesOf(line);
      pieces.slice(1).forEach(([from, to], index) => {
        const [before] = must(pieces[index]);
        const [ax, ay] = [from[0] - before[0], from[1] - before[1]];
        const [bx, by] = [to[0] - from[0], to[1] - from[1]];
        const turn = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
        // A corner between two long pieces would show in the picture.
        if (Math.min(Math.hypot(ax, ay), Math.hypot(bx, by)) > 0.5) expect(turn).toBeLessThan(0.3);
      });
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
