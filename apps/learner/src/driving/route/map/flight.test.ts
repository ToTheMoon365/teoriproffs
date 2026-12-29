// How the map gets from what one sees to something else (EP-024).
import { describe, expect, test } from '@jest/globals';

import { must } from '../../../test/must';

import { Flight, type Look } from './flight';

const whole: Look = { x: 0.5, y: 0.25, zoom: 12, bearing: 0, pitch: 0, top: 60, bottom: 40 };
const car: Look = { ...whole, x: 0.50004, zoom: 16.5, bearing: 350, pitch: 60, bottom: 300 };
/** How many dp a place moves in the picture from one step to the next. */
const steps = 240;
const looks = (from: Look, goal: Look) => {
  const flight = new Flight(from, goal, 1000, 2000);
  return Array.from({ length: steps + 1 }, (_, i) => flight.look(goal, 1000 + (2000 * i) / steps));
};

describe('TC-APP-441 a flight over the map', () => {
  test('begins at what one sees and ends at the goal, the short way round', () => {
    const all = looks(whole, car);
    expect(all[0]).toEqual({ ...whole, bearing: 360 });
    expect(all.at(-1)).toEqual(car);
    for (const { bearing } of all) expect(bearing).toBeGreaterThanOrEqual(350);
  });

  test('comes down over one place, which stays where it is in the picture', () => {
    // Nothing is left of the way to the goal when one is as near as there.
    const all = looks(whole, car);
    const away = all.map(({ x, zoom }) => ((car.x - x) * 512 * 2 ** zoom) / 2);
    expect(Math.max(...away)).toBeLessThan(must(away[0]) * 1.6 + 1);
  });

  test('goes up on a long way, so that one sees where one flies', () => {
    const far: Look = { ...car, x: 0.501, y: 0.2507 };
    const all = looks(car, far);
    const lowest = Math.min(...all.map(({ zoom }) => zoom));
    expect(lowest).toBeLessThan(car.zoom - 1);
    expect(all.at(-1)).toEqual(far);
    // Beside each other there is nothing to go up for.
    const near = looks(car, { ...car, x: car.x + 1e-6 });
    expect(Math.min(...near.map(({ zoom }) => zoom))).toBeCloseTo(car.zoom, 5);
  });

  test('follows a finger without a time of its own, until it is there', () => {
    const flight = new Flight(whole, car, 0);
    expect(flight.look(car, 0)).toEqual({ ...whole, bearing: 360 });
    expect(flight.isOver(300)).toBe(false);
    expect(flight.isOver(1500)).toBe(true);
    expect(flight.look(car, 1500).zoom).toBeCloseTo(car.zoom, 2);
  });
});
