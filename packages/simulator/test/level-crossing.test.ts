import { describe, expect, it } from 'vitest';

import { railsPlaces, railways, train, type Railway } from '../src/index.ts';
import { LevelCrossing, type TrainComes } from '../src/road/level-crossing.ts';

const step = 1 / 60;
const plan = { begins: 100, comes: 12 };

/** Lets a train come from when the learner is near enough, and gives what one sees each tenth of a second. */
function plays(railway: Railway, comes: TrainComes = plan) {
  const crossing = new LevelCrossing(railway, comes);
  const seen: { at: number; isClosed: boolean; now: LevelCrossing['now'] }[] = [];
  for (let at = 0; at < 60; at += step) {
    crossing.step(step, crossing.line - 40);
    seen.push({ at, isClosed: crossing.isClosed, now: crossing.now });
  }
  return { crossing, seen };
}
const isThere = ({ now }: { now: LevelCrossing['now'] }): boolean =>
  now.train !== undefined && now.train > -5 && now.train - train.long < 5;

describe('TC-APP-375 the railway (2 kap. 7 §)', () => {
  it('waits until the learner comes near', () => {
    const crossing = new LevelCrossing(railways.barriers, plan);
    for (let count = 0; count < 600; count += 1) crossing.step(step, crossing.line - 101);
    expect(crossing.isClosed).toBe(false);
    expect(crossing.now).toEqual({
      at: railways.barriers.at,
      red: false,
      down: 0,
      train: undefined,
    });
    crossing.step(step, crossing.line - 99);
    crossing.step(step, crossing.line - 99);
    expect(crossing.now.red).toBe(true);
  });

  it('blinks red before the barriers fall, and until they are up again', () => {
    const { seen } = plays(railways.barriers);
    const first = (is: (one: (typeof seen)[number]) => boolean): number => seen.find(is)?.at ?? NaN;
    const last = (is: (one: (typeof seen)[number]) => boolean): number =>
      seen.filter(is).at(-1)?.at ?? NaN;
    const red = [first(({ now }) => now.red), last(({ now }) => now.red)] as const;
    const falls = first(({ now }) => now.down > 0);
    const down = first(({ now }) => now.down === 1);
    const passes = [first(isThere), last(isThere)] as const;
    const rises = seen.find(({ at, now }) => at > passes[1] && now.down < 1)?.at ?? NaN;
    const up = seen.find(({ at, now }) => at > passes[1] && now.down === 0)?.at ?? NaN;
    // The lights, the barriers, the train, the barriers again, and the lights last.
    const order = [red[0], falls, down, passes[0], passes[1], rises, up, red[1]];
    expect(order).toEqual([...order].sort((one, other) => one - other));
    // One stops for the lights, also before the barriers fall and while they rise.
    for (const { isClosed, now } of seen) expect(isClosed).toBe(now.red);
  });

  it('blinks red without barriers too, long before a train is to be seen and until it has gone', () => {
    const { crossing, seen } = plays(
      { ...railways.open, lights: true },
      { begins: 100, since: 2, comes: 22 },
    );
    expect([crossing.hasLights, plays(railways.open).crossing.hasLights]).toEqual([true, false]);
    const red = seen.filter(({ now }) => now.red).map(({ at }) => at);
    const passes = seen.filter(isThere).map(({ at }) => at);
    // It had blinked for two seconds when the drive began.
    expect(red[0]).toBeCloseTo(0, 1);
    expect(Math.min(...passes)).toBeCloseTo(20, 0);
    const over = Math.max(...red) - Math.max(...passes);
    expect(over).toBeGreaterThan(0);
    expect(over).toBeLessThan(3);
    for (const { isClosed, now } of seen) {
      expect(now).toMatchObject({ lights: true, down: 0 });
      expect(isClosed).toBe(now.red);
    }
  });

  it('is closed without lights from when a train is near until it has gone', () => {
    const { seen } = plays(railways.open);
    expect(seen.every(({ now }) => !now.red && now.down === 0)).toBe(true);
    const closed = seen.filter(({ isClosed }) => isClosed).map(({ at }) => at);
    const passes = seen.filter(isThere).map(({ at }) => at);
    expect(Math.min(...closed)).toBeLessThan(Math.min(...passes) - 7);
    expect(Math.max(...closed)).toBeGreaterThanOrEqual(Math.max(...passes) - 0.1);
    expect(Math.max(...closed)).toBeLessThan(Math.max(...passes) + 2);
  });

  it('never closes in a drive without a train, and has its line before the signal', () => {
    const crossing = new LevelCrossing(railways.open);
    for (let nose = crossing.line - 200; nose < crossing.line + 50; nose += 1) {
      crossing.step(step, nose);
      expect(crossing.isClosed).toBe(false);
    }
    expect(crossing.line).toBe(railways.open.at - railsPlaces.line);
    expect(crossing.lineTowards).toBe(railways.open.at + railsPlaces.line);
    expect(crossing.comesIn).toBeUndefined();
  });
});
