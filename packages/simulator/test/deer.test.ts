import { describe, expect, it } from 'vitest';

import { Deer, type Comes } from '../src/road/deer.ts';

const step = 1 / 60;
const plan = { at: 2170, from: 1, begins: 95, next: 4.5 } as const;

/** Lets time pass while somebody comes nearer at one speed, down to so near and no nearer. */
function plays(speed: number, stops: number, seconds = 14, others: readonly Comes[] = []) {
  const deer = new Deer(plan);
  let room = plan.begins + 40;
  for (let at = 0; at < seconds; at += step) {
    const goes = room > stops ? speed : 0;
    room -= goes * step;
    deer.step(step, { room, speed: goes }, others);
  }
  return deer;
}

describe('TC-APP-376 deer by the road (3 kap. 14 §)', () => {
  it('stand by the road until somebody comes near, and then the first one runs', () => {
    const deer = new Deer(plan);
    for (let at = 0; at < 5; at += step) deer.step(step, { room: 200, speed: 20 }, []);
    expect(deer.began).toBeUndefined();
    expect(deer.stops).toBeUndefined();
    expect(deer.now).toHaveLength(2);
    expect(deer.now.every(({ speed }) => speed === 0)).toBe(true);
    deer.step(step, { room: 90, speed: 20 }, []);
    expect(deer.began).toBeDefined();
    expect(deer.stops).toBeLessThan(plan.at);
  });

  it('come one after the other when the car could stop for the second one', () => {
    const deer = plays(20, 30);
    expect((deer.followed ?? NaN) - (deer.began ?? NaN)).toBeCloseTo(plan.next, 1);
  });

  it('never run before a car that is too fast or too near to stop', () => {
    // It holds 80 km/h, and is just before them when the second one is due.
    const deer = plays(22.2, -4, 7);
    expect(deer.began).toBeDefined();
    expect(deer.isDue).toBe(true);
    expect(deer.followed).toBeUndefined();
    // Nor before somebody who comes towards the learner.
    const met = plays(20, 30, 14, [{ room: 12, speed: 20 }]);
    expect(met.began).toBeUndefined();
  });

  it('leave the road free again when they are over', () => {
    const deer = plays(20, 30, 20);
    expect(deer.followed).toBeDefined();
    expect(deer.stops).toBeUndefined();
    expect(deer.stopsTowards).toBeUndefined();
  });
});
