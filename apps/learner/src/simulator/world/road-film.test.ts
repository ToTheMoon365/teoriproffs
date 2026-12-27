// The film of an introduction in the scene: its clock, which goes as slowly as
// one reads and jumps to a step, what the picture shows in each step, and the
// camera, for which the whole film is one soft take (SWR-APP-462, SWR-APP-465,
// SWR-APP-469, SWR-APP-471).
import { describe, expect, it, jest } from '@jest/globals';
import { motorway, stepsOf, type IntroductionStep } from '@teoriproffs/simulator';
import { Quaternion } from 'three';

import { shotsOf } from '../introduction';
import type { RideOrders, RideState } from '../ride';

import { Camera } from './camera';
import type { DriveParts } from './drive';
import { Film, type FilmOrders } from './film';
import { RoadFilmAct } from './road-film';
import type { DriveOrders, StageProps } from './stage';

const steps = stepsOf('joinMotorway');
const place = { kind: 'motorway' } as const;
/** For how long the app lets each step last, in seconds. */
const lasts = [4, 6, 4, 10.2, 7];
/** A picture on a phone, in seconds. */
const picture = 1 / 60;

const words = {
  you: '',
  names: {},
  first: { rightHand: '', leftTurn: '', giveWay: '', stop: '', roundabout: '' },
  youWait: '',
  waits: '',
};

const shows: FilmOrders = {
  shows: 'joinMotorway',
  lasts,
  jumps: 0,
  step: 0,
  plays: true,
  marks: { gap: 'Luckan', mirror: 'Backspegeln', side: 'Sidospegeln', blind: 'Döda vinkeln' },
};
const orders = {
  run: -1,
  task: { place, event: 'on' },
  seed: 1,
  help: 1,
  pressed: false,
  brakes: false,
  taps: [],
  list: false,
  film: shows,
} as const satisfies RideOrders;

/** The clock of a film, with what the test tells it. */
function clock() {
  const told: RideState[] = [];
  const film = new Film(orders, (state) => told.push(state));
  let now: RideOrders & { readonly film: FilmOrders } = orders;
  return {
    film,
    told,
    says: (more: Partial<FilmOrders>, list = false) => {
      now = { ...now, list, film: { ...now.film, ...more } };
      film.follow(now);
    },
    goOn: (seconds: number, each?: () => void) => {
      for (let left = seconds; left > 1e-9; left -= picture) {
        film.advance(Math.min(left, picture));
        each?.();
      }
    },
  };
}

describe('the clock of a film', () => {
  it('TC-APP-353 gives each step the time that the app asks for, one after the other', () => {
    const { film, told, goOn } = clock();
    expect(film.lasts).toEqual(lasts);
    goOn(picture);
    steps.forEach((_, index) => {
      expect(film.step).toBe(index);
      expect(film.into).toBeLessThan(2 * picture);
      goOn(lasts[index] ?? 0);
    });
    expect(film.over).toBe(true);
    expect(told.map((state) => [state.film?.step, state.film?.over])).toEqual([
      ...steps.map((_, index) => [index, false]),
      [steps.length - 1, true],
    ]);
  });

  it('TC-APP-353 goes no step faster than one drives it', () => {
    const film = new Film({ ...orders, film: { ...shows, lasts: [0, 0, 0, 0, 0] } }, jest.fn());
    film.film.steps.forEach(({ from, to }, index) => {
      expect(film.lasts[index]).toBeCloseTo(to - from, 6);
    });
  });

  it('TC-APP-353 never goes back in its drive, and never jerks', () => {
    const { film, goOn } = clock();
    const goes = lasts.reduce((sum, one) => sum + one, 0);
    let [last, pace] = [film.at, undefined as number | undefined];
    goOn(goes, () => {
      const now = (film.at - last) / picture;
      expect(now).toBeGreaterThanOrEqual(-1e-9);
      // Not much faster than one drives, and no pace that changes at once.
      expect(now).toBeLessThan(1.4);
      if (pace !== undefined) expect(Math.abs(now - pace)).toBeLessThan(0.05);
      [last, pace] = [film.at, now];
    });
    expect(film.at).toBeCloseTo(film.film.seconds, 2);
  });

  it('TC-APP-353 stands still while the time is stopped, and jumps to a step', () => {
    const { film, says, goOn } = clock();
    goOn(1);
    says({ plays: false });
    const stood = film.at;
    goOn(2);
    expect(film.at).toBe(stood);

    says({ plays: true, jumps: 1, step: 3 });
    expect(film).toMatchObject({ step: 3, into: 0 });
    expect(film.at).toBeCloseTo(film.film.steps[3]?.from ?? 0, 6);
    // What the app has said before moves nothing.
    goOn(1);
    says({ jumps: 1, step: 3 });
    expect(film.into).toBeCloseTo(1, 1);
    // After the last step is the end, from where it begins once more.
    says({ jumps: 2, step: steps.length });
    expect(film.over).toBe(true);
    says({ jumps: 3, step: 0 });
    expect(film).toMatchObject({ step: 0, into: 0, over: false, moves: true });
  });

  it('TC-APP-353 is one still picture of each step in the list', () => {
    const { film, says, goOn } = clock();
    steps.forEach((_, index) => {
      says({ jumps: index, step: index }, true);
      const { at } = film;
      goOn(2);
      expect(film).toMatchObject({ step: index, moves: false, at });
    });
  });
});

/** The film in the scene. */
function scene() {
  let told: DriveOrders = { ...orders, sounds: false };
  let props: StageProps = {
    scene: { place, light: 'day', weather: 'dry', roadUsers: [] },
    light: 'day',
    weather: 'dry',
    view: 'above',
    phase: 'ask',
    order: [],
    run: 0,
    covered: 0,
    floor: 0,
    bar: { side: 'right', wide: 60, from: 0, to: 0 },
    words,
    holds: false,
    still: false,
    sleeps: false,
    drive: told,
  };
  const parts = { sound: { horn: jest.fn(), tick: jest.fn() }, tell: jest.fn(), onEnd: jest.fn() };
  const act = new RoadFilmAct(props, told, parts as unknown as DriveParts);
  let jumps = 0;
  return {
    act,
    to: (step: IntroductionStep, more: Partial<StageProps> = {}) => {
      jumps += 1;
      told = { ...told, film: { ...shows, jumps, step: steps.indexOf(step) } };
      props = { ...props, ...more, drive: told };
      act.follow(props);
    },
    goOn: (seconds: number, each?: (into: number) => void) => {
      for (let into = 0; into < seconds; into += picture) {
        act.play(picture);
        each?.(into);
      }
    },
  };
}

describe('what the film shows', () => {
  it('TC-APP-354 looks in the mirror first, then in the one on the side, and then over the shoulder', () => {
    const { act, to, goOn } = scene();
    to('shoulder', { view: 'seat' });
    const looks: { turns: number; seconds: number }[] = [];
    goOn((lasts[3] ?? 0) - picture, () => {
      const turns = act.glance();
      const last = looks.at(-1);
      if (last?.turns === turns) last.seconds += picture;
      else looks.push({ turns, seconds: 0 });
    });
    const [mirror, side, shoulder, road, ...more] = looks;
    expect(more).toEqual([]);
    // Straight ahead the mirror hangs over the road. The one on the side is to the left, and the blind spot is beyond it.
    expect([mirror?.turns, road?.turns]).toEqual([0, 0]);
    expect(side?.turns).toBeGreaterThan(0.6);
    expect(shoulder?.turns).toBeGreaterThan((side?.turns ?? 0) + 0.3);
    // Each look is long enough to see something.
    for (const look of [mirror, side, shoulder]) expect(look?.seconds).toBeGreaterThan(1.4);
    // The car comes over when the eyes are on the road again.
    expect(road?.seconds).toBeGreaterThan(0.6);
  });

  it('TC-APP-354 turns the head in no other step', () => {
    const { act, to, goOn } = scene();
    for (const step of steps.filter((one) => one !== 'shoulder')) {
      to(step, { view: 'seat' });
      goOn(3.9, () => {
        expect(act.glance()).toBe(0);
      });
    }
  });

  it('TC-APP-354 names the gap in the first step, and tells of nobody who comes from behind', () => {
    const { act, to, goOn } = scene();
    goOn(1);
    expect(act.labels()).toMatchObject([{ look: 'say', text: 'Luckan' }]);
    expect(act.comes).toEqual([]);
    for (const step of steps.slice(1)) {
      to(step);
      goOn(0.5);
      expect(act.labels()).toEqual([]);
      expect(act.comes).toEqual([]);
    }
  });

  it('TC-APP-354 begins with more of the road, and comes near to the car', () => {
    const { act, to, goOn } = scene();
    goOn(0.1);
    const wide = act.part.reach;
    to('gap');
    goOn(0.1);
    expect(wide).toBeGreaterThan(act.part.reach * 1.3);
  });

  it('TC-APP-354 shows the road that the car takes, also over to the other lane', () => {
    const { act } = scene();
    const { at, aside = 0 } = act.now[0] ?? { at: 0 };
    const you = motorway().line.at(at, aside);
    const way = act.course.at(at);
    expect(Math.hypot(way.x - you.x, way.y - you.y)).toBeLessThan(0.1);
  });
});

/** The most that the picture turns in a second in a whole film, in degrees, and the most that this changes in a second. */
function turnsOfFilm(): { readonly speed: number; readonly change: number } {
  const { act } = scene();
  const camera = new Camera();
  camera.calm = true;
  const last = new Quaternion();
  const most = { speed: 0, change: 0 };
  let [before, step, known] = [0, -1, 0];
  const goes = lasts.reduce((sum, one) => sum + one, 0);
  for (let time = 0; time < goes; time += picture) {
    act.play(picture);
    const now = lasts.findIndex(
      (_, index) => time < lasts.slice(0, index + 1).reduce((sum, one) => sum + one, 0) - picture,
    );
    const id = steps[now] ?? 'gap';
    if (now !== step) camera.look(shotsOf.joinMotorway[id].view, step < 0);
    step = now;
    camera.shows = act.part;
    camera.swing = act.swing;
    const { at, aside = 0 } = act.now[0] ?? { at: 0 };
    const melts = camera.crosses;
    camera.step(picture, { ...motorway().line.at(at, aside), steer: 0 }, act.glance(), [393, 852]);
    const speed = (last.angleTo(camera.lens.quaternion) * 180) / Math.PI / picture;
    last.copy(camera.lens.quaternion);
    // A speed needs two pictures of the same side of the body of the car, and how it changes needs three.
    known = time === 0 || melts ? 0 : known + 1;
    if (known > 0) most.speed = Math.max(most.speed, speed);
    if (known > 1) most.change = Math.max(most.change, Math.abs(speed - before) / picture);
    before = speed;
  }
  return most;
}

describe('the camera of a film', () => {
  it('TC-APP-357 turns the picture softly from the first step to the last', () => {
    const { speed, change } = turnsOfFilm();
    // It does turn, and nobody gets dizzy.
    expect(speed).toBeGreaterThan(20);
    expect(speed).toBeLessThan(60);
    expect(change).toBeLessThan(120);
  });
});
