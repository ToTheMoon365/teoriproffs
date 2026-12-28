// The introductions: what each step rests on, and the film in which somebody
// drives it by the rules (SWR-APP-457, SWR-APP-458, SWR-APP-468, SWR-APP-472).
import { describe, expect, it } from 'vitest';

import {
  asksIn,
  beginsAt,
  CrossingFilm,
  introductions,
  introductionTo,
  isAboutCountryRoad,
  isInCrossing,
  isInRing,
  learnersRoad,
  motorwayEvents,
  poseOf,
  provisionOfRemark,
  provisionsOfStep,
  provisionsOnRoad,
  RingFilm,
  RoadFilm,
  stepsOf,
  type Introduction,
} from '../src/index.ts';
import { must } from './must.ts';

/** Those in crossings have tests of their own (crossing-films.test.ts), and so has what those on the country road show (country-films.test.ts). */
const driven = introductions.filter((one) => !isInCrossing(one));
const onRoad = driven.filter((one) => !isInRing(one));
const onMotorway = onRoad.filter((one) => !isAboutCountryRoad(one));
/** So far apart are the places in a film that a test looks at, in seconds. */
const each = 1 / 30;

const filmOf = (introduction: (typeof driven)[number]): RoadFilm | RingFilm =>
  isInRing(introduction) ? new RingFilm(introduction) : new RoadFilm(introduction);

/** The places in a film, from its start to its end. */
const timesOf = ({ steps, seconds }: RoadFilm | RingFilm): readonly number[] => {
  const { from } = must(steps[0]);
  return Array.from(
    { length: Math.floor((seconds - from) / each) },
    (_, index) => from + index * each,
  );
};
/** Where the learner's car is in it. */
const youAt = (film: RoadFilm | RingFilm, seconds: number) =>
  film instanceof RoadFilm ? film.youAt(seconds) : must(film.drive.shotAt(seconds).moments[0]);
/** What it is about: a step of it, and how far the car is to the left of the right lane, and how fast it goes, in km/h. */
function lookInto(film: RoadFilm | RingFilm) {
  return {
    step: (id: string) => must(film.steps.find((one) => one.id === id)),
    asideAt: (seconds: number) => youAt(film, seconds).aside ?? 0,
    speedAt: (seconds: number) => youAt(film, seconds).speed * 3.6,
    /** How far the nose of somebody is ahead of the tail of the learner's car, in metres. */
    aheadAt: (id: string, seconds: number) => {
      const { movers } = film.drive;
      const who = movers.findIndex((one) => one.id === id);
      const { at } = must(film.drive.shotAt(seconds).moments[who]);
      return (
        at + must(movers[who]).size.front - (youAt(film, seconds).at - must(movers[0]).size.rear)
      );
    },
  };
}

describe('which situations have one', () => {
  it('TC-APP-358 has one for every drive on a motorway, by what the teacher asks for', () => {
    const shows = new Map(motorwayEvents.map((event) => [asksIn(event), introductionTo(event)]));
    expect(Object.fromEntries(shows)).toEqual({
      on: 'joinMotorway',
      off: 'leaveMotorway',
      pass: 'passSlower',
      over: 'changeLanes',
      along: 'letIn',
    });
    expect(new Set(shows.values())).toEqual(new Set(onMotorway));
  });
});

describe.each(driven)('the film of %s', (introduction) => {
  const film = filmOf(introduction);

  it('TC-APP-352 is driven by the rules, so the teacher has nothing to say of it', () => {
    const { drive } = film;
    expect(drive.ended).toBe('out');
    expect(drive.judge().filter(({ grade }) => grade !== 'good')).toEqual([]);
    expect(drive.horns()).toEqual([]);
  });

  it('TC-APP-352 goes from step to step without a gap', () => {
    const { steps, seconds } = film;
    expect(steps.map(({ id }) => id)).toEqual(stepsOf(introduction));
    let last = must(steps[0]).from;
    for (const { from, to } of steps) {
      expect(from).toBe(last);
      // Long enough to see something happen, and none longer than it takes to drive past a lorry.
      expect(to - from).toBeGreaterThan(1.5);
      expect(to - from).toBeLessThan(13.5);
      last = to;
    }
    expect(last).toBe(seconds);
    expect(seconds).toBeLessThanOrEqual(film.drive.seconds);
  });

  it('TC-APP-358 glides: the foot moves softly, so that nothing in the picture shakes', () => {
    const pulls = timesOf(film).map((seconds) => youAt(film, seconds).pull);
    const tenth = Math.round(0.1 / each);
    // For red lights the foot is a little quicker, and for a deer it has to be.
    const most = introduction === 'brakeForDeer' ? 1.4 : isAboutCountryRoad(introduction) ? 1 : 0.8;
    pulls.slice(tenth).forEach((pull, index) => {
      expect(Math.abs(pull - must(pulls[index]))).toBeLessThan(most);
    });
  });

  it('TC-APP-352 rests each step on a provision that a release with the drives has', () => {
    // The content check asks for each of them (checks.ts in the content schema). The one of those who
    // walk over a road belongs to the moment about them, which every release of the book has.
    const inRelease = [
      ...Object.values(provisionOfRemark),
      ...motorwayEvents.flatMap(provisionsOnRoad),
      ...provisionsOfStep('driveInRing', 'walks'),
    ].map(({ name, section }) => `${name} ${section}`);
    for (const step of stepsOf(introduction)) {
      const provisions = provisionsOfStep(introduction, step);
      expect(provisions.length).toBeGreaterThan(0);
      // Those of the country road and of the crossings for those who walk are also about signs, and the
      // preview has all of them (TC-APP-364).
      if (isAboutCountryRoad(introduction) || introduction === 'letWalkInRing') continue;
      for (const { name, section } of provisions) {
        expect(inRelease).toContain(`${name} ${section}`);
      }
    }
  });
});

/** In these there is nothing to light up on the road: the lights and the train, the deer, and the queue say it. */
const without: readonly Introduction[] = ['stopForTrain', 'brakeForDeer', 'driveOnWithQueue'];

describe.each(onRoad)('the road in the film of %s', (introduction) => {
  const film = new RoadFilm(introduction);

  it('TC-APP-352 begins where the app draws the lines of the road', () => {
    expect(
      Math.abs(youAt(film, must(film.steps[0]).from).at - beginsAt(introduction)),
    ).toBeLessThan(1);
  });

  it('TC-APP-352 follows the way that the car takes', () => {
    for (const seconds of timesOf(film)) {
      const { at, aside = 0 } = youAt(film, seconds);
      // Round a corner it is that of the car, and on the road it is the line of the road.
      const { x, y, angle } = must(film.drive.movers[0]).way.at(at);
      const there = film.course.at(at);
      const [ahead, left] = [there.x - x, there.y - y];
      expect(
        Math.hypot(ahead + Math.sin(angle) * aside, left - Math.cos(angle) * aside),
      ).toBeLessThan(0.1);
    }
  });

  it('TC-APP-358 shows something on the road, and leaves nobody in it but who comes in', () => {
    expect(film.rooms.length > 0).toBe(!without.includes(introduction));
    const { movers, about } = film.drive;
    for (const room of film.rooms) {
      // Where one brakes the light lies still, and whoever follows drives over it too.
      if (room.at(room.from + 1).from === room.at(room.from).from) continue;
      for (const seconds of timesOf(film)) {
        if (seconds < room.from || seconds > room.until) continue;
        const { from, to } = room.at(seconds);
        expect(to).toBeGreaterThan(from);
        film.drive.shotAt(seconds).moments.forEach(({ at, aside = 0 }, index) => {
          const mover = must(movers[index]);
          if (index === 0 || mover === about[0] || mover.lane.towards === true) return;
          const inIt = at > from + 1 && at < to - 1 && Math.abs(aside - room.aside(at)) < 1.5;
          expect(inIt).toBe(false);
        });
      }
    }
  });
});

describe('the film of the slip road', () => {
  const film = new RoadFilm('joinMotorway');
  /** How far to the left of the middle of the right lane the car is, which is 0 on the motorway and less on the slip road. */
  const { step, asideAt, speedAt } = lookInto(film);

  it('TC-APP-352 has the gap beside the car from the first step, and the car in it at the end', () => {
    const { rear, front } = must(film.drive.movers[0]).size;
    for (const seconds of timesOf(film)) {
      const { from, to } = must(film.rooms[0]).at(seconds);
      const { at } = youAt(film, seconds);
      expect(at - rear - from).toBeGreaterThan(20);
      // The last car before the gap drives by just when the film begins.
      expect(to - at - front).toBeGreaterThan(seconds < 1.5 ? -8 : 15);
    }
    expect(asideAt(film.seconds)).toBeCloseTo(0, 1);
  });

  it('TC-APP-352 speeds up before the arrow, and has the speed of the others when it comes over', () => {
    // It comes from the crossing where the slip road begins.
    expect(speedAt(0)).toBeCloseTo(40, 0);
    expect(speedAt(step('speed').to)).toBeGreaterThan(speedAt(step('speed').from) + 10);
    const theirs = must(film.drive.shotAt(step('gap').from).moments[1]).speed * 3.6;
    expect(theirs - speedAt(step('speed').to)).toBeLessThan(8);
    expect(theirs - speedAt(step('gap').to)).toBeLessThan(3);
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
    // In good time for the others.
    expect(step('gap').from - step('signal').from).toBeGreaterThan(3);
  });
});

describe('what the other films show', () => {
  it('TC-APP-358 leaves the motorway with its speed left, and brakes in the lane of the exit', () => {
    const { step, asideAt, speedAt } = lookInto(new RoadFilm('leaveMotorway'));
    expect(asideAt(step('over').from)).toBeCloseTo(0, 1);
    expect(speedAt(step('over').from + 2)).toBeGreaterThan(105);
    expect(asideAt(step('over').to)).toBeLessThan(-3);
    expect(speedAt(step('brake').from)).toBeGreaterThan(95);
    expect(speedAt(step('brake').to)).toBeLessThan(62);
  });

  it('TC-APP-358 drives past the lorry in its step, and comes back when all of it is behind', () => {
    const film = new RoadFilm('passSlower');
    const { step, asideAt, aheadAt } = lookInto(film);
    const { id } = must(film.drive.about[0]);
    expect(aheadAt(id, step('look').from)).toBeGreaterThan(90);
    expect(asideAt(step('shoulder').to)).toBeLessThan(0.3);
    expect(asideAt(step('mirror').from)).toBeGreaterThan(3.4);
    // Its nose is behind the tail of the car, with a distance, before the car comes back.
    expect(aheadAt(id, step('back').from)).toBeLessThan(-14);
    expect(asideAt(step('back').to)).toBeCloseTo(0, 1);
  });

  it('TC-APP-358 lets the fast one go by before the car changes lanes', () => {
    const film = new RoadFilm('changeLanes');
    const { step, asideAt, aheadAt } = lookInto(film);
    const { id } = must(film.drive.about[0]);
    expect(aheadAt(id, step('look').from)).toBeLessThan(-20);
    // Its tail is past the nose of the car.
    expect(aheadAt(id, step('wait').to)).toBeGreaterThan(4.5);
    expect(asideAt(step('shoulder').to)).toBeLessThan(0.3);
    expect(asideAt(step('over').to)).toBeGreaterThan(3.4);
  });

  it('TC-APP-358 makes room for who comes on the slip road, and gets its distance back', () => {
    const film = new RoadFilm('letIn');
    const { step, speedAt, aheadAt } = lookInto(film);
    const who = must(film.drive.about[0]);
    const whoIsAt = (seconds: number) =>
      must(film.drive.shotAt(seconds).moments[film.drive.movers.indexOf(who)]).aside ?? 0;
    expect(speedAt(step('look').from)).toBeGreaterThan(speedAt(step('room').to) + 8);
    expect(whoIsAt(step('comes').from)).toBeLessThan(-3.4);
    expect(whoIsAt(step('distance').from)).toBeCloseTo(0, 0);
    // The foot is off the gas from the step on that says so, and the distance grows from then on.
    expect(speedAt(step('room').from)).toBeGreaterThan(105);
    expect(speedAt(step('room').from + 2)).toBeLessThan(speedAt(step('room').from) - 5);
    for (const [first, last] of [
      ['room', 'comes'],
      ['comes', 'distance'],
    ] as const) {
      expect(aheadAt(who.id, step(last).to)).toBeGreaterThan(aheadAt(who.id, step(first).to) + 5);
    }
  });

  it('TC-APP-358 waits at the roundabout, and shows to the right after the exit before its own', () => {
    const film = new RingFilm('driveInRing');
    const { step, speedAt } = lookInto(film);
    const least = Math.min(...timesOf(film).map(speedAt));
    expect(least).toBeLessThan(1);
    const stands = must(timesOf(film).find((seconds) => speedAt(seconds) < 1));
    expect(stands).toBeGreaterThan(step('wait').from);
    expect(stands).toBeLessThan(step('wait').to);
    for (const seconds of timesOf(film)) {
      const { signal } = youAt(film, seconds);
      if (seconds < step('out').from - each) expect(signal).toBe('straight');
      if (seconds > step('out').from + each && seconds < step('out').from + 2) {
        expect(signal).toBe('right');
      }
    }
  });
});

describe('the film about those who walk at a roundabout', () => {
  const film = new RingFilm('letWalkInRing');
  const { step, speedAt } = lookInto(film);
  const { ring, walkers } = film.drive;
  /** How far the middle of a lane is from the middle of its road, in metres. */
  const lane = 2;
  /** When the car stands still before a crossing, on the way in or on the way out, in seconds of the film. */
  const standsAt = (way: 'in' | 'out'): readonly number[] =>
    timesOf(film).filter(
      (seconds) => speedAt(seconds) < 1 && (way === 'in') === seconds < step('out').from,
    );

  it('TC-APP-402 stops for those who walk over the road in, and again for who walks over the road out', () => {
    for (const [way, road] of [
      ['in', learnersRoad],
      ['out', 'west'],
    ] as const) {
      const stands = standsAt(way);
      expect(stands.length * each).toBeGreaterThan(1.5);
      const over = walkers.flatMap((walker, index) =>
        walker.over?.road === road && walker.over.from === 1 ? [index] : [],
      );
      expect(over.length).toBeGreaterThan(0);
      // Each of them comes over the lane of the car while it stands there.
      for (const index of over) {
        // One keeps to the right both on the way in from the south and on the way out to the west.
        const [x, y] = ring.on(road, ring.walked.out, way === 'in' ? lane : -lane);
        const off = stands.map((seconds) => {
          const at = must(film.drive.shotAt(seconds).walkers[index]);
          return Math.hypot(at.x - x, at.y - y);
        });
        expect(Math.min(...off)).toBeLessThan(1.2);
      }
    }
    // They come from the right on the way in, and from the left on the way out.
    expect(new Set(walkers.map(({ over }) => over?.road))).toEqual(new Set([learnersRoad, 'west']));
  });

  it('TC-APP-402 stands before each crossing and not on it', () => {
    const [you] = film.drive.movers;
    const { crossing } = ring;
    for (const comes of ['in', 'out'] as const) {
      for (const seconds of standsAt(comes)) {
        const { moments, way } = film.drive.shotAt(seconds);
        const { x, y, angle } = poseOf({ ...must(you), way }, must(moments[0]).at, moments[0]);
        const nose = Math.hypot(
          x + Math.cos(angle) * must(you).size.front,
          y + Math.sin(angle) * must(you).size.front,
        );
        // On the way in the nose is farther out than the crossing, and on the way out nearer.
        if (comes === 'in') expect(nose).toBeGreaterThan(crossing.to);
        else expect(nose).toBeLessThan(crossing.from);
      }
    }
  });
});

describe('the looks before an arrow (D-225)', () => {
  /** The steps in which one looks round, each with the one in which the arrow comes on. */
  const looks: Readonly<Partial<Record<Introduction, readonly (readonly [string, string])[]>>> = {
    joinMotorway: [['shoulder', 'signal']],
    leaveMotorway: [['shoulder', 'signal']],
    passSlower: [
      ['shoulder', 'pass'],
      ['mirror', 'back'],
    ],
    changeLanes: [['shoulder', 'over']],
    passTractor: [
      ['shoulder', 'pass'],
      ['mirror', 'back'],
    ],
    passCyclist: [
      ['shoulder', 'pass'],
      ['mirror', 'back'],
    ],
    passCar: [
      ['shoulder', 'pass'],
      ['mirror', 'back'],
    ],
    turnOffLeft: [['look', 'signal']],
    driveInRing: [['enter', 'out']],
    letWalkInRing: [['enter', 'out']],
    turnLeft: [['shoulder', 'place']],
    turnRight: [['mirrors', 'behind']],
  };

  it.each(introductions)('TC-APP-365 shows each arrow in %s when the looks are over', (one) => {
    const film = isInCrossing(one) ? new CrossingFilm(one) : filmOf(one);
    const arrows: number[] = [];
    let last = 'straight';
    for (let seconds = must(film.steps[0]).from; seconds < film.seconds; seconds += each) {
      const { signal } = must(film.drive.shotAt(seconds).moments[0]);
      if (signal !== last && signal !== 'straight') arrows.push(seconds);
      last = signal;
    }
    const steps = looks[one] ?? [];
    expect(arrows).toHaveLength(steps.length);
    steps.forEach(([before, after], index) => {
      const [looked, shows] = [before, after].map((id) =>
        must(film.steps.find((step) => step.id === id)),
      );
      expect(must(looked).to).toBe(must(shows).from);
      // Never before, and so soon after that the words and the lamps come together.
      expect(must(arrows[index])).toBeGreaterThan(must(shows).from - each);
      expect(must(arrows[index])).toBeLessThan(must(shows).from + 0.2);
    });
  });
});
