// The introductions: what each step rests on, and the film in which somebody
// drives it by the rules (SWR-APP-457, SWR-APP-458, SWR-APP-468).
import { describe, expect, it } from 'vitest';

import {
  introductionTo,
  motorwayEvents,
  provisionsOfStep,
  provisionsOnRoad,
  RoadFilm,
  stepsOf,
  type Introduction,
} from '../src/index.ts';
import { must } from './must.ts';

const introductions: readonly Introduction[] = ['joinMotorway'];
/** So far apart are the places in a film that a test looks at, in seconds. */
const each = 1 / 30;

/** The places in a film, from its start to its end. */
const timesOf = (film: RoadFilm): readonly number[] =>
  Array.from({ length: Math.floor(film.seconds / each) }, (_, index) => index * each);
/** Where the learner's car is in it. */
const youAt = (film: RoadFilm, seconds: number) => must(film.drive.shotAt(seconds).moments[0]);

describe('which situations have one', () => {
  it('TC-APP-346 has one for every drive on to the motorway, and for no other', () => {
    const having = motorwayEvents.filter((event) => introductionTo(event) !== undefined);
    expect(having).toEqual(['on', 'onInRow', 'onByLorry', 'onShort']);
    expect(new Set(having.map(introductionTo))).toEqual(new Set(['joinMotorway']));
  });
});

describe.each(introductions)('the film of %s', (introduction) => {
  const film = new RoadFilm(introduction);

  it('TC-APP-352 is driven by the rules, so the teacher has nothing to say of it', () => {
    const { drive } = film;
    expect(drive.ended).toBe('out');
    expect(drive.judge().filter(({ grade }) => grade !== 'good')).toEqual([]);
    expect(drive.horns()).toEqual([]);
  });

  it('TC-APP-352 goes from step to step without a gap', () => {
    const { steps, seconds } = film;
    expect(steps.map(({ id }) => id)).toEqual(stepsOf(introduction));
    let last = 0;
    for (const { from, to } of steps) {
      expect(from).toBe(last);
      // Long enough to see something happen, and never so long that nothing does.
      expect(to - from).toBeGreaterThan(1.5);
      expect(to - from).toBeLessThan(9);
      last = to;
    }
    expect(last).toBe(seconds);
    expect(seconds).toBeLessThanOrEqual(film.drive.seconds);
  });

  it('TC-APP-352 rests each step on a provision that every release with such a drive has', () => {
    // The content check asks for each of them (checks.ts in the content schema).
    const inRelease = provisionsOnRoad('on').map(({ name, section }) => `${name} ${section}`);
    for (const step of stepsOf(introduction)) {
      const provisions = provisionsOfStep(introduction, step);
      expect(provisions.length).toBeGreaterThan(0);
      for (const { name, section } of provisions) {
        expect(inRelease).toContain(`${name} ${section}`);
      }
    }
  });

  it('TC-APP-352 follows the way that the car takes', () => {
    for (const seconds of timesOf(film)) {
      const { at, aside = 0 } = youAt(film, seconds);
      const [there, here] = [film.course.at(at), film.drive.road.line.at(at, aside)];
      expect(Math.hypot(there.x - here.x, there.y - here.y)).toBeLessThan(0.1);
    }
  });
});

describe('the film of the slip road', () => {
  const film = new RoadFilm('joinMotorway');
  const step = (id: string) => must(film.steps.find((one) => one.id === id));
  /** How far to the left of the middle of the right lane the car is, which is 0 on the motorway and less on the slip road. */
  const asideAt = (seconds: number) => youAt(film, seconds).aside ?? 0;
  const speedAt = (seconds: number) => youAt(film, seconds).speed * 3.6;

  it('TC-APP-352 has the gap beside the car from the first step, and the car in it at the end', () => {
    const { rear, front } = must(film.drive.movers[0]).size;
    for (const seconds of timesOf(film)) {
      const { from, to } = film.gapAt(seconds);
      const { at } = youAt(film, seconds);
      expect(at - rear - from).toBeGreaterThan(20);
      expect(to - at - front).toBeGreaterThan(20);
    }
    expect(asideAt(film.seconds)).toBeCloseTo(0, 1);
  });

  it('TC-APP-352 speeds up before the arrow, and has the speed of the others when it comes over', () => {
    expect(speedAt(0)).toBeCloseTo(70, 0);
    expect(speedAt(step('speed').to)).toBeGreaterThan(speedAt(step('speed').from) + 10);
    const behind = must(film.drive.shotAt(step('gap').from).moments.slice(1).at(0));
    expect(Math.abs(behind.speed * 3.6 - speedAt(step('gap').from))).toBeLessThan(15);
  });

  it('TC-APP-352 shows the arrow from its step on, and comes over only in the last one', () => {
    for (const seconds of timesOf(film)) {
      const { signal } = youAt(film, seconds);
      if (seconds < step('signal').from - each) expect(signal).toBe('straight');
      if (seconds > step('signal').from + each && seconds < step('gap').from) {
        expect(signal).toBe('left');
      }
      if (seconds < step('gap').from) expect(asideAt(seconds)).toBeLessThan(-3);
    }
    // So early that there is time to look in the mirrors and over the shoulder.
    expect(step('gap').from - step('signal').from).toBeGreaterThan(5);
  });
});
