import { describe, expect, it } from 'vitest';

import { Drive, poseOf } from '../src/index.ts';
import { must } from './must.ts';

/** A drive in which nobody is in the way, with the pedal and the arrows in the hand of the test. */
const drive = (to: 'east' | 'north' | 'west' | 'south' = 'north'): Drive =>
  new Drive({ place: { turned: 0 }, to, traffic: 'none' }, { seed: 1, help: 0 });

/** Lets time pass until something holds, for a minute at the most. */
function until(now: Drive, holds: () => boolean): void {
  for (let step = 0; step < 3600 && !holds(); step += 1) now.step(1 / 60);
}

const you = (now: Drive) => must(now.movers[0]);
const angleOf = (now: Drive): number => {
  const { x, y } = poseOf(you(now), you(now).at);
  return Math.atan2(y, x);
};

describe("TC-APP-320 the learner's car (SYS-262)", () => {
  it('pulls away while the pedal is held, and brakes when it is not (SWR-APP-409)', () => {
    const now = drive();
    now.press(true);
    now.step(1);
    const fast = you(now).speed;
    expect(fast).toBeGreaterThan(7.6);
    now.press(false);
    now.step(1);
    expect(you(now).speed).toBeLessThan(fast - 3.5);
    now.step(2);
    expect(you(now).speed).toBe(0);
    const { at } = you(now);
    now.step(5);
    expect(you(now).at).toBe(at);
  });

  it('goes round until it shows to the right, and out by the next road then (SWR-APP-412)', () => {
    const now = drive();
    now.press(true);
    until(now, () => now.toLine < -20);
    // Twice round, past the learner's own road.
    let turned = 0;
    let last = angleOf(now);
    until(now, () => {
      const angle = angleOf(now);
      turned += Math.atan2(Math.sin(angle - last), Math.cos(angle - last));
      last = angle;
      return turned > 4 * Math.PI;
    });
    expect(turned).toBeGreaterThan(4 * Math.PI);
    expect(now.ended).toBeUndefined();
    const before = angleOf(now);
    now.tap('right');
    until(now, () => now.ended !== undefined);
    expect(now.ended).toBe('out');
    // It has driven out by a road less than half a turn further on.
    const { x, y } = poseOf(you(now), you(now).at);
    expect(Math.hypot(x, y)).toBeGreaterThan(25);
    const further = (Math.atan2(y, x) - before + 4 * Math.PI) % (2 * Math.PI);
    expect(further).toBeLessThan(Math.PI);
  });

  it('turns a signal on with a tap and off with another (SWR-APP-410)', () => {
    const now = drive();
    expect(now.signal).toBe('straight');
    now.tap('right');
    expect(now.signal).toBe('right');
    now.tap('left');
    expect(now.signal).toBe('left');
    now.tap('left');
    expect(now.signal).toBe('straight');
  });

  it('puts out the signal when it has said what it should (SWR-APP-411)', () => {
    const now = drive();
    now.press(true);
    now.tap('left');
    until(now, () => now.toLine < 0);
    expect(now.signal).toBe('left');
    until(now, () => now.toLine < -14 || now.signal === 'straight');
    expect(now.signal).toBe('straight');
    now.tap('right');
    let out = false;
    until(now, () => {
      out ||= now.signal === 'straight';
      return now.ended !== undefined;
    });
    expect(now.ended).toBe('out');
    expect(out).toBe(true);
  });

  it('takes no tap when the car is on its way out', () => {
    const now = drive('east');
    now.press(true);
    now.tap('right');
    until(now, () => now.toLine < -13);
    now.tap('right');
    until(now, () => now.ended !== undefined);
    expect(now.took).toBe(1);
  });
});

describe('TC-APP-322 same drive at every pace (SWR-APP-357, SYS-272)', () => {
  /** Somebody forgets the signal once, so that the drive has remarks, and sees so many pictures a second. */
  function at(paces: readonly number[]): Drive {
    const now = new Drive(
      { place: { turned: 0 }, to: 'west', traffic: 'busy' },
      { seed: 14, help: 1 },
    );
    now.letDrive({ forgets: 1 });
    for (let step = 0; now.ended === undefined; step += 1) {
      now.step(1 / must(paces[step % paces.length]));
    }
    return now;
  }

  it('has everyone in the same places at the same time', () => {
    const smooth = at([60]);
    expect(smooth.seconds).toBeGreaterThan(20);
    for (const paces of [[24], [7], [60, 9, 31, 120]]) {
      const other = at(paces);
      expect(other.seconds).toBeCloseTo(smooth.seconds, 9);
      expect(other.judge()).toEqual(smooth.judge());
      for (let time = 0; time <= smooth.seconds; time += 0.7) {
        expect(other.shotAt(time).moments).toEqual(smooth.shotAt(time).moments);
      }
    }
  });

  it('never jumps when an arrow comes on, or when the car passes a road', () => {
    const now = drive('west');
    now.press(true);
    const place = () => poseOf(you(now), you(now).at);
    let last = place();
    const most = { moves: 0, turns: 0 };
    until(now, () => {
      const { at, way } = you(now);
      // The arrow comes on where the car is in the bend.
      if (now.toLine < -20 && now.signal === 'straight' && at > way.length * 0.2) now.tap('right');
      const here = place();
      const turned = here.angle - last.angle;
      most.moves = Math.max(
        most.moves,
        Math.hypot(here.x - last.x, here.y - last.y) - you(now).speed / 60,
      );
      most.turns = Math.max(most.turns, Math.abs(Math.atan2(Math.sin(turned), Math.cos(turned))));
      last = here;
      return now.ended !== undefined;
    });
    expect(now.ended).toBe('out');
    // It drives a tenth of a metre in each step, and turns 0.009 radians in the ring.
    expect(most.moves).toBeLessThan(0.015);
    expect(most.turns).toBeLessThan(0.012);
  });

  it('shows everyone between the last two steps, also at the end', () => {
    const now = at([60]);
    const going = new Drive(
      { place: { turned: 0 }, to: 'west', traffic: 'busy' },
      { seed: 14, help: 1 },
    );
    going.press(true);
    going.step(1 / 60);
    const before = must(going.now().moments[0]).at;
    going.step(0.4 / 60);
    const between = must(going.now().moments[0]).at;
    going.step(0.6 / 60);
    const after = must(going.now().moments[0]).at;
    expect(between - before).toBeCloseTo((after - before) * 0.4, 9);
    // When the drive is over, the picture stands where it was, which is hardly a step from the end.
    const ends = now.shotAt(now.seconds).moments;
    now.now().moments.forEach(({ at: place, speed }, who) => {
      const end = must(ends[who]);
      expect(place).toBeLessThanOrEqual(end.at);
      expect(end.at - place).toBeLessThan(Math.max(speed, end.speed) / 60 + 1e-6);
    });
    const stands = now.now();
    now.step(1);
    expect(now.now().moments.map((one) => one.at - 0)).toEqual(ends.map(({ at: place }) => place));
    expect(stands.moments).toHaveLength(ends.length);
  });
});
