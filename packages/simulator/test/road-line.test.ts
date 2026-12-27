import { describe, expect, it } from 'vitest';

import { between, Line } from '../src/road/line.ts';

describe('TC-APP-335 the line of a road (SWR-APP-441)', () => {
  const line = new Line(600, [
    [0, 0],
    [200, 0],
    [300, 1 / 200],
    [600, 1 / 200],
  ]);

  it('begins in the middle and goes north', () => {
    expect(line.at(0)).toMatchObject({ x: 0, y: 0 });
    expect(line.at(150).x).toBeCloseTo(0, 6);
    expect(line.at(150).y).toBeCloseTo(150, 6);
  });

  it('puts what is to the left of it on the left side, also where it bends', () => {
    expect(line.at(100, 4).x).toBeCloseTo(-4, 6);
    for (const s of [100, 250.4, 400, 599]) {
      const [on, left] = [line.at(s), line.at(s, 3)];
      expect(Math.hypot(left.x - on.x, left.y - on.y)).toBeCloseTo(3, 6);
      const aside = -Math.sin(on.angle) * (left.x - on.x) + Math.cos(on.angle) * (left.y - on.y);
      expect(aside).toBeCloseTo(3, 6);
    }
  });

  it('bends as much as it says', () => {
    const [from, to] = [line.at(400), line.at(500)];
    expect(to.angle - from.angle).toBeCloseTo(100 / 200, 3);
    expect(line.at(450).bend).toBeCloseTo(1 / 200, 6);
  });

  it('goes straight on beyond its ends', () => {
    expect(line.at(-10).y).toBeCloseTo(-10, 6);
    const [end, beyond] = [line.at(600), line.at(620)];
    expect(Math.hypot(beyond.x - end.x, beyond.y - end.y)).toBeCloseTo(20, 6);
    expect(beyond.angle).toBeCloseTo(end.angle, 6);
  });

  it('is the same line for those who come the other way', () => {
    const back = line.back();
    const [there, here] = [back.at(200), line.at(400)];
    expect(back.length).toBe(line.length);
    expect(there.x).toBeCloseTo(here.x, 6);
    expect(there.y).toBeCloseTo(here.y, 6);
    expect(there.angle).toBeCloseTo(here.angle + Math.PI, 6);
    expect(there.bend).toBeCloseTo(-here.bend, 6);
  });

  it('changes evenly between two places', () => {
    const values = [
      [10, 1],
      [20, 3],
    ] as const;
    expect([0, 10, 15, 20, 40].map((at) => between(values, at))).toEqual([1, 1, 2, 3, 3]);
    expect(between([], 5)).toBe(0);
  });
});
