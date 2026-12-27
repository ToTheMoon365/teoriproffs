// The way of the road and of the car on S34 (C82, C84), without a page.
import { describe, expect, it } from '@jest/globals';

import { curveBetween, farAt, pictureOfCar, placeOn, wayAlong, type Passed } from './roadOfWorlds';

/** A page with worlds to the left and to the right, and two cards in its middle. */
const passed: readonly Passed[] = [
  { x: 196, comes: 40, goes: 60 },
  { x: 96, comes: 160, goes: 160 },
  { x: 297, comes: 330, goes: 330 },
  { x: 196, comes: 560, goes: 780 },
  { x: 96, comes: 900, goes: 900 },
];
const curves = passed.flatMap((to, index) => {
  const from = passed[index - 1];
  return from === undefined ? [] : [curveBetween(from, to)];
});
const way = wayAlong(curves);
const long = way.at.at(-1) ?? 0;
const steps = Array.from({ length: Math.floor(long / 2) }, (_, index) => index * 2);

describe('TC-APP-360 the road from world to world (SWR-APP-475)', () => {
  it('leaves each row and comes to the next one straight down, and only goes down', () => {
    for (const [from, one, two, to] of curves) {
      expect(one[0]).toBe(from[0]);
      expect(two[0]).toBe(to[0]);
      expect(one[1]).toBeGreaterThan(from[1]);
      expect(two[1]).toBeLessThan(to[1]);
    }
    expect(way.y).toEqual([...way.y].sort((a, b) => a - b));
  });

  it('carries the car without a jump and without a sharp turn', () => {
    for (const far of steps) {
      const [here, next] = [placeOn(way, far), placeOn(way, Math.min(long, far + 2))];
      // Under a card, where nobody sees it, the road goes on from the foot of the card.
      const under = here.y >= 558 && here.y <= 782;
      if (under) continue;
      expect(Math.hypot(next.x - here.x, next.y - here.y)).toBeLessThan(2.1);
      expect(Math.abs(next.turn - here.turn)).toBeLessThan(0.2);
    }
    expect(placeOn(way, -50)).toMatchObject({ x: 196, y: 60 });
    expect(placeOn(way, long + 50)).toMatchObject({ x: 96, y: 900 });
  });

  it('finds how far the car has come when it stands beside a row', () => {
    for (const y of [60, 100, 245, 400, 850, 899]) {
      expect(placeOn(way, farAt(way, y)).y).toBeCloseTo(y, 1);
    }
  });

  it('shows the car from the side that goes the way of the road', () => {
    const count = 37;
    expect(pictureOfCar(0, count)).toEqual([0, 0]);
    expect(pictureOfCar(Math.PI, count)[0]).toBe(count - 1);
    const [down, more] = pictureOfCar(Math.PI / 2, count);
    expect(down).toBe(18);
    expect(more).toBeCloseTo(0, 5);
    for (let turn = 0; turn <= Math.PI; turn += 0.05) {
      const [index, rest] = pictureOfCar(turn, count);
      expect(Number.isInteger(index)).toBe(true);
      // No picture is turned so much that the car leans.
      expect(Math.abs(rest)).toBeLessThan(0.08);
    }
  });
});
