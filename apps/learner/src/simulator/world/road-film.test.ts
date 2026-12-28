// The film of an introduction in the scene: its clock, which goes as fast as
// one drives and jumps to a step, what the picture shows in each step, and the
// camera, for which the whole film is one soft take (SWR-APP-462, SWR-APP-465,
// SWR-APP-469, SWR-APP-471, SWR-APP-472).
import { describe, expect, it, jest } from '@jest/globals';
import {
  countryEvents,
  CrossingFilm,
  introductions,
  isAboutCountryRoad,
  isInCrossing,
  isInRing,
  motorway,
  motorwayEvents,
  introductionTo,
  poseOf,
  stepsOf,
  type Introduction,
  type IntroductionStep,
  type Moment,
  type RoadDriver,
} from '@teoriproffs/simulator';
import { Quaternion } from 'three';

import { createI18n } from '../../i18n/i18n';
import { partInFilm, projectionAbove } from '../fromAbove';
import { lastsOf, marksOf, shotOf, wordsOf } from '../introduction';
import type { FilmRun, RideState, RideTask } from '../ride';

import type { Act } from './act';
import { Band } from './band';
import { Camera } from './camera';
import { CrossingFilmAct } from './crossing-film';
import { RingAct, type DriveParts } from './drive';
import { Film, type FilmOrders } from './film';
import { FilmShots } from './film-shots';
import { RoadFilmAct } from './road-film';
import type { DriveOrders, StageProps } from './stage';

const { t } = createI18n('sv');
const steps = stepsOf('joinMotorway');
/** For how long the app lets each step last, in seconds. */
const lasts = [4, 6, 12.6, 6, 7.5];
/** A picture on a phone, in seconds. */
const picture = 1 / 60;

const words = {
  you: '',
  names: {},
  first: {
    rightHand: '',
    leftTurn: '',
    giveWay: '',
    stop: '',
    roundabout: '',
    walker: '',
    cyclist: '',
  },
  youWait: '',
  waits: '',
};

const shows: FilmOrders = {
  shows: 'joinMotorway',
  lasts,
  jumps: 0,
  step: 0,
  plays: true,
  marks: marksOf(t),
};
const orders: FilmRun = { run: -1, list: false, film: shows };

/** The clock of a film, with what the test tells it. */
function clock() {
  const told: RideState[] = [];
  const film = new Film(orders, (state) => told.push(state));
  let now = orders;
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

/** What the learner is about to drive, when the scene shows an introduction first. In a crossing they give an order. */
function taskOf(introduction: Introduction): RideTask | undefined {
  if (isInCrossing(introduction)) return undefined;
  const event = motorwayEvents.find((one) => introductionTo(one) === introduction);
  if (event !== undefined) return { place: { kind: 'motorway' }, event };
  const there = countryEvents.find((one) => introductionTo(one) === introduction);
  return there === undefined
    ? { place: { kind: 'roundabout', turned: 0 }, to: 'north', traffic: 'busy' }
    : { place: { kind: 'countryRoad' }, event: there };
}

/** What stages a film: in a crossing and on a long road something lies on the road too. */
const actOf = (introduction: Introduction) => {
  if (isInCrossing(introduction)) return CrossingFilmAct;
  return isInRing(introduction) ? RingAct : RoadFilmAct;
};

/** The film in the scene. */
function scene(introduction: Introduction = 'joinMotorway') {
  const about =
    introduction === 'joinMotorway'
      ? shows
      : {
          ...shows,
          shows: introduction,
          lasts: lastsOf(introduction, wordsOf(t, introduction), 1),
        };
  const all: readonly IntroductionStep[] = stepsOf(introduction);
  const task = taskOf(introduction);
  const place = task?.place ?? { signs: {}, turned: 0 };
  let told: DriveOrders = { ...orders, film: about, sounds: false };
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
  const act = new (actOf(introduction))(props, told, parts as unknown as DriveParts);
  let jumps = 0;
  return {
    act,
    task,
    // A step in which there is much to drive lasts longer than its words.
    lasts: new Film({ ...orders, film: about }, jest.fn()).lasts,
    to: (step: IntroductionStep, more: Partial<StageProps> = {}) => {
      jumps += 1;
      told = { ...orders, film: { ...about, jumps, step: all.indexOf(step) }, sounds: false };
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
    goOn((lasts[2] ?? 0) - picture, () => {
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
    // Far enough back to see through the window behind the pillar of the door.
    expect(shoulder?.turns).toBeGreaterThan(Math.PI / 2 + 0.6);
    // Each look is long enough to see something.
    for (const look of [mirror, side, shoulder]) expect(look?.seconds).toBeGreaterThan(1.4);
    // The arrow comes on when the eyes are on the road again.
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
    if (!(act instanceof RoadFilmAct)) throw new Error('This film is on a long road.');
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

/**
 * The most that the picture turns in a second in a whole film, in degrees, and
 * the most that this changes in a second. The points of a way lie so close that
 * a single picture shows them, so the change is that of three of them.
 */
function turnsOfFilm(introduction: Introduction): {
  readonly speed: number;
  readonly change: number;
} {
  const { act, lasts } = scene(introduction);
  const all = stepsOf(introduction);
  const camera = new Camera();
  camera.calm = true;
  const last = new Quaternion();
  const most = { speed: 0, change: 0 };
  /** How fast it has turned since the last melt. */
  let speeds: number[] = [];
  let step = -1;
  const goes = lasts.reduce((sum, one) => sum + one, 0);
  for (let time = 0; time < goes; time += picture) {
    act.play(picture);
    const now = lasts.findIndex(
      (_, index) => time < lasts.slice(0, index + 1).reduce((sum, one) => sum + one, 0) - picture,
    );
    if (now !== step && now >= 0) {
      const id = all[now];
      if (id !== undefined) camera.look(shotOf(introduction, id).view, step < 0);
      step = now;
    }
    camera.shows = act.part;
    camera.swing = act.swing;
    const [you, moment] = [act.cast[0], act.now[0]];
    if (you === undefined || moment === undefined) throw new Error('Nobody drives in the film.');
    const { way = you.way }: Act = act;
    const car = poseOf({ ...you, way }, moment.at, moment);
    const melts = camera.crosses;
    camera.step(picture, car, act.glance(), [393, 852]);
    const speed = (last.angleTo(camera.lens.quaternion) * 180) / Math.PI / picture;
    last.copy(camera.lens.quaternion);
    // A speed needs two pictures of the same side of the body of the car.
    if (time === 0 || melts) speeds = [];
    else speeds.push(speed);
    most.speed = Math.max(most.speed, speeds.at(-1) ?? 0);
    const before = speeds.at(-4);
    if (before !== undefined) {
      most.change = Math.max(most.change, Math.abs(speed - before) / (3 * picture));
    }
  }
  return most;
}

describe('the looks before an arrow (D-225)', () => {
  it.each(introductions)('TC-APP-365 has them in %s before the arrow comes on', (one) => {
    const about = { ...shows, shows: one, lasts: lastsOf(one, wordsOf(t, one), 1) };
    const film = new Film({ ...orders, film: about }, jest.fn());
    const eyes = new FilmShots(film);
    const whole = film.lasts.reduce((sum, seconds) => sum + seconds, 0);
    /** What the eyes went to since the last arrow, and on which side. */
    let looks: string[] = [];
    let [last, arrows] = ['straight', 0];
    for (let time = 0; time < whole; time += picture) {
      film.advance(picture);
      const { eyes: at, now } = eyes;
      const look = `${String(at)} ${now.side ?? ''}`;
      if (at !== undefined && look !== looks.at(-1)) looks.push(look);
      const signal = film.drive.shotAt(film.at).moments[0]?.signal ?? 'straight';
      if (signal !== last && signal !== 'straight') {
        // The mirror, the one on that side, where neither reaches, and the road again. In a
        // roundabout with one lane nobody can be beside the car, and on a country road that is only
        // whom it has just driven past, whom the mirrors show.
        const comesBack = isAboutCountryRoad(one) && signal === 'right';
        const isAlone = isInRing(one) || comesBack;
        const places = ['mirror', 'side', ...(isAlone ? [] : ['blind'])];
        const all = places.map((place) => `${place} ${signal}`);
        expect(looks.slice(-all.length)).toEqual(all);
        expect(at).toBeUndefined();
        looks = [];
        arrows += 1;
      }
      last = signal;
    }
    const past: readonly Introduction[] = ['passSlower', 'passTractor', 'passCyclist', 'passCar'];
    const goes: readonly Introduction[] = [...past, 'turnOffLeft'];
    const without: readonly Introduction[] = [
      ...introductions.filter((each) => isAboutCountryRoad(each) && !goes.includes(each)),
      'letIn',
      'yieldToRight',
      'giveWay',
      'stopAtLine',
      'letWalk',
    ];
    if (one === 'onMainRoad' || without.includes(one)) expect(arrows).toBe(0);
    else expect(arrows).toBe(past.includes(one) ? 2 : 1);
  });
});

describe('the camera of a film', () => {
  it.each(introductions)('TC-APP-357 turns the picture of %s softly to its end', (introduction) => {
    const { speed, change } = turnsOfFilm(introduction);
    // It does turn, and nobody gets dizzy. In a roundabout the car itself turns too, and on a
    // straight road where nobody looks round there is the least to turn for.
    expect(speed).toBeGreaterThan(10);
    expect(speed).toBeLessThan(90);
    expect(change).toBeLessThan(isInRing(introduction) ? 300 : 190);
  });
});

describe('the pace of a film', () => {
  it.each(introductions)('TC-APP-353 shows %s as fast as one drives', (one) => {
    const film = new Film(
      { ...orders, film: { ...shows, shows: one, lasts: lastsOf(one, wordsOf(t, one), 1) } },
      jest.fn(),
    );
    film.film.steps.forEach(({ from, to }, index) => {
      // Nobody sees that somebody drives a tenth more slowly.
      expect((to - from) / (film.lasts[index] ?? 0)).toBeGreaterThan(0.9);
    });
  });
});

describe('the other films in the scene', () => {
  /** What stands over the scene in the middle of a step, seen as the step is. */
  function namesIn(introduction: Introduction, step: IntroductionStep, seconds = 2) {
    const { act, to, goOn } = scene(introduction);
    to(step, { view: shotOf(introduction, step).view });
    goOn(seconds);
    return act.labels().map(({ text }) => text);
  }

  it('TC-APP-358 names what each film is about', () => {
    expect(namesIn('leaveMotorway', 'look')).toEqual(['Avfart om 500 m']);
    expect(namesIn('leaveMotorway', 'signal')).toEqual(['Avfarten']);
    expect(namesIn('passSlower', 'look')).toEqual(['Kör långsamt']);
    expect(namesIn('passSlower', 'mirror', 1.9)).toEqual(['Backspegeln']);
    expect(namesIn('changeLanes', 'look')).toEqual(['Kommer fort']);
    expect(namesIn('letIn', 'look')).toEqual(['Vill ut på vägen']);
    expect(namesIn('letIn', 'distance')).toEqual(['Avståndet']);
    expect(namesIn('driveInRing', 'wait')).toEqual([]);
  });

  it.each(introductions.filter((one) => taskOf(one) !== undefined && !isInRing(one)))(
    'TC-APP-358 has what the first step of %s is about in the picture of a phone',
    (introduction) => {
      const { act, goOn } = scene(introduction);
      goOn(1);
      const project = projectionAbove(393, 852, 0.18, act.part);
      for (const { of } of act.labels()) {
        const index = act.cast.findIndex(({ id }) => id === of);
        const [who, there] = [act.cast[index], act.now[index]];
        const { x, y } =
          typeof of === 'object' || who === undefined || there === undefined
            ? { x: Number(of[0]), y: Number(of[1]) }
            : poseOf(who, there.at, there);
        const [across, down] = project([x, y, 1.5]);
        // Beside the buttons to the right, under the line of steps and over the sheet.
        expect(across).toBeGreaterThan(20);
        expect(across).toBeLessThan(325);
        expect(down).toBeGreaterThan(60);
        expect(down).toBeLessThan(680);
      }
    },
  );

  it('TC-APP-398 names the sign, the distance, the deer and whom it is about on a country road', () => {
    expect(namesIn('keepDistance', 'gap')).toEqual(['Avståndet']);
    expect(namesIn('keepDistance', 'far')).toEqual(['Svänger av']);
    expect(namesIn('slowForBend', 'sign', 0.8)).toEqual(['Skarp kurva']);
    expect(namesIn('intoVillage', 'sign')).toEqual(['Samhälle']);
    for (const one of ['slowForBend', 'intoVillage', 'lookForTrain'] as const) {
      expect(namesIn(one, 'slow')).toEqual(['Bromsa här']);
    }
    expect(namesIn('stopForTrain', 'sign', 1)).toEqual(['Järnväg med bommar']);
    expect(namesIn('lookForTrain', 'sign')).toEqual(['Järnväg utan bommar']);
    expect(namesIn('brakeForDeer', 'sign', 1)).toEqual(['Djur på vägen']);
    expect(namesIn('brakeForDeer', 'brake', 1.2)).toEqual(['Rådjur']);
    for (const one of ['passTractor', 'passCyclist', 'passCar'] as const) {
      expect(namesIn(one, 'behind')).toEqual(['Kör långsamt']);
      expect(namesIn(one, 'mirror', 1.9)).toEqual(['Backspegeln']);
    }
    expect(namesIn('letPast', 'keep')).toEqual(['Kör om dig']);
    expect(namesIn('letPast', 'gap')).toEqual(['Avståndet']);
  });

  it('TC-APP-404 names where one brakes, those who drive first and the queue in the films of the left turn', () => {
    expect(namesIn('turnOffLeft', 'signal')).toEqual(['Bromsa här']);
    expect(namesIn('turnOffLeft', 'wait').slice(0, 2)).toEqual(['Kör först', 'Kör först']);
    expect(namesIn('turnOffLeft', 'mirror', 3)).toEqual(['Sidospegeln']);
    expect(namesIn('driveOnWithQueue', 'mirror', 1.9)).toEqual(['Backspegeln']);
    expect(namesIn('driveOnWithQueue', 'ahead')).toEqual(['Kö bakom dig']);
    // Whoever has a name there is not told of at the edge of the picture too.
    const { act, to, goOn } = scene('turnOffLeft');
    if (!(act instanceof RoadFilmAct)) throw new Error('This film is not about a long road.');
    to('wait');
    goOn(1, () => {
      expect(act.farAhead).toEqual([]);
    });
  });

  it('TC-APP-404 waits with straight wheels before the left turn, and goes with the car to the side road', () => {
    const { act, to, goOn, lasts } = scene('turnOffLeft');
    if (!(act instanceof RoadFilmAct)) throw new Error('This film is not about a long road.');
    const { turnsOff: { from: corner } = { from: 0 } } = act.cast[0] as RoadDriver;
    const you = (): Moment => {
      const [moment] = act.now;
      if (moment === undefined) throw new Error('Nobody drives in the film.');
      return moment;
    };
    to('mirror');
    goOn(lasts[3] ?? 0, () => {
      if (you().speed > 0.1) return;
      expect(you().at).toBeGreaterThan(corner - 1);
      expect(Math.abs(act.steer() ?? 1)).toBeLessThan(0.01);
    });
    to('turn');
    goOn(2.4);
    // Round the corner the wheels go as the car does.
    expect(you().at).toBeGreaterThan(corner);
    expect(act.steer()).toBeUndefined();
    goOn((lasts[4] ?? 0) - 2.6);
    const { way, size } = { ...(act.cast[0] as RoadDriver), way: act.course };
    const { x, y } = poseOf({ way, size }, you().at, you());
    expect(Math.hypot(x - act.part.middle[0], y - act.part.middle[1])).toBeLessThan(9);
  });

  it('TC-APP-399 has somebody who walks on each side of the village when the eyes go there', () => {
    const { act, to, goOn, lasts: all } = scene('intoVillage');
    to('watch', { view: 'seat' });
    const seen = new Set<string>();
    goOn((all[2] ?? 0) - picture, () => {
      const turns = act.glance();
      if (Math.abs(turns) < 0.35) return;
      const [you, moment] = [act.cast[0], act.now[0]];
      if (you === undefined || moment === undefined) throw new Error('Nobody drives in the film.');
      const car = poseOf({ ...you, way: act.course }, moment.at, moment);
      for (const { x, y } of act.walked) {
        const way = Math.atan2(y - car.y, x - car.x) - car.angle;
        const looks = Math.abs(Math.atan2(Math.sin(way - turns), Math.cos(way - turns))) < 0.3;
        const isNear = Math.hypot(x - car.x, y - car.y) < 45;
        if (looks && isNear) seen.add(turns > 0 ? 'left' : 'right');
      }
    });
    expect([...seen].sort()).toEqual(['left', 'right']);
    // Nobody walks beside the road in the other films.
    expect(scene('slowForBend').act.walkers).toEqual([]);
    expect(scene('brakeForDeer').act.walkers).toEqual([]);
  });

  it('TC-APP-398 looks into the bend, along both edges in the village, and to both sides at the rails', () => {
    /** Which way the head is turned in a step, one after the other, without the road. */
    const waysIn = (introduction: Introduction, step: IntroductionStep): readonly number[] => {
      const { act, to, goOn, lasts: all } = scene(introduction);
      to(step, { view: 'seat' });
      const ways: number[] = [];
      goOn((all[(stepsOf(introduction) as readonly string[]).indexOf(step)] ?? 0) - picture, () => {
        const way = Math.sign(act.glance());
        if (ways.at(-1) !== way) ways.push(way);
      });
      expect(ways.at(-1)).toBe(0);
      return ways.filter((way) => way !== 0);
    };
    expect(waysIn('slowForBend', 'look')).toEqual([1]);
    expect(waysIn('intoVillage', 'watch')).toEqual([1, -1]);
    expect(waysIn('stopForTrain', 'clear')).toEqual([1, -1]);
    expect(waysIn('lookForTrain', 'look')).toEqual([1, -1, 1]);
  });

  it('TC-APP-358 turns the head to the right before the exit, and to the left before the roundabout', () => {
    const turnsIn = (introduction: Introduction, step: IntroductionStep, seconds: number) => {
      const { act, to, goOn } = scene(introduction);
      to(step, { view: 'seat' });
      goOn(seconds);
      return act.glance();
    };
    expect(turnsIn('leaveMotorway', 'shoulder', 6)).toBeLessThan(-1);
    expect(turnsIn('passSlower', 'shoulder', 6)).toBeGreaterThan(1);
    expect(turnsIn('driveInRing', 'enter', 3)).toBeLessThan(-0.8);
    expect(turnsIn('driveInRing', 'wait', 3)).toBeGreaterThan(0.5);
  });

  it('TC-APP-402 names both crossings of a roundabout, and follows who walks there with the eyes', () => {
    expect(namesIn('letWalkInRing', 'sign')).toEqual(['Övergångsställe', 'Övergångsställe']);
    expect(namesIn('letWalkInRing', 'walks')).toEqual(['Går över']);
    /** Where the head is turned in a step, picture by picture, to the left above zero. */
    const headIn = (step: IntroductionStep, seconds: number): readonly number[] => {
      const { act, to, goOn } = scene('letWalkInRing');
      to(step, { view: 'seat' });
      const turned: number[] = [];
      goOn(seconds, () => turned.push(act.glance()));
      return turned;
    };
    // On the way in they walk over the road ahead from the right, and the head follows them to the left. On
    // the way out it turns to the man on the left, and comes back to the road with him.
    expect(Math.max(...headIn('stop', 4))).toBeGreaterThan(0.2);
    const out = headIn('out', 4);
    expect(Math.max(...out)).toBeGreaterThan(0.4);
    expect(Math.abs(out.at(-1) ?? 1)).toBeLessThan(0.3);
    // First to the left where those in the ring come, and then in the mirrors.
    const enters = headIn('enter', 6);
    expect(enters[Math.round(2 / picture)]).toBeGreaterThan(0.6);
    expect(Math.min(...enters)).toBeLessThan(-0.6);
  });

  it('TC-APP-363 names the sign, who drives first, who waits and the cyclist at a crossing', () => {
    expect(namesIn('giveWay', 'sign')).toEqual(['Väjningsplikt']);
    expect(namesIn('stopAtLine', 'sign')).toEqual(['Stopplikt']);
    expect(namesIn('onMainRoad', 'sign')).toEqual(['Huvudled']);
    expect(namesIn('yieldToRight', 'look')).toEqual([]);
    expect(namesIn('yieldToRight', 'wait')).toEqual(['Kör först']);
    expect(namesIn('yieldToRight', 'drive')).toEqual(['Väntar på dig']);
    expect(namesIn('onMainRoad', 'ready')).toEqual(['Väntar på dig', 'Väntar på dig']);
    expect(namesIn('turnLeft', 'look')).toEqual(['Kör först', 'Kör först', 'Kör först']);
    expect(namesIn('turnRight', 'behind')).toEqual(['Cyklisten']);
    expect(namesIn('letWalk', 'sign')).toEqual(['Övergångsställe']);
    expect(namesIn('turnRight', 'mirrors', 2.9)).toEqual(['Backspegeln']);
  });

  it('TC-APP-363 looks to the side from which the others come, and follows them with the eyes', () => {
    /** Which way the head is turned in a step, one after the other. */
    const looksIn = (introduction: Introduction, step: IntroductionStep) => {
      const { act, to, goOn, lasts: all } = scene(introduction);
      to(step, { view: 'seat' });
      const ways: number[] = [];
      let most = 0;
      goOn((all[(stepsOf(introduction) as readonly string[]).indexOf(step)] ?? 0) - picture, () => {
        const turns = act.glance();
        most = Math.max(most, Math.abs(turns));
        if (ways.at(-1) !== Math.sign(turns)) ways.push(Math.sign(turns));
      });
      return { ways, most };
    };
    const right = looksIn('yieldToRight', 'right');
    expect(right.ways.filter((way) => way !== 0)).toEqual([-1]);
    for (const one of ['giveWay', 'stopAtLine'] as const) {
      const { ways, most } = looksIn(one, 'look');
      // To the left, to the right, and to the left once more, and then on the road again.
      expect(ways.filter((way) => way !== 0)).toEqual([1, -1, 1]);
      expect(ways.at(-1)).toBe(0);
      expect(most).toBeLessThan(1);
    }
    // After those who come from the right until they have gone past, and then after who comes from the left.
    const { ways, most } = looksIn('letWalk', 'walks');
    expect(ways.filter((way) => way !== 0)).toEqual([-1, 1, -1]);
    expect(most).toBeLessThan(1);
  });

  it.each(introductions.filter(isInCrossing))(
    'TC-APP-363 lets the way before the car in %s end at its line until it is free',
    (introduction) => {
      const { drive, goes } = new CrossingFilm(introduction);
      const [you] = drive.movers;
      if (you === undefined) throw new Error('Nobody drives in the film.');
      const lay = jest.spyOn(Band.prototype, 'lay');
      const { act, lasts: all, goOn } = scene(introduction);
      const seen: { at: number; past: number; speed: number }[] = [];
      goOn(
        all.reduce((sum, one) => sum + one, 0),
        () => {
          const own = lay.mock.calls.filter(([way]) => way === act.course).at(-1);
          const now = act.now[0];
          if (own === undefined || now === undefined) throw new Error('The way is not there.');
          const [, from, metres] = own;
          // At the line itself nothing is left of it. Who lets others walk over the road stands farther on.
          const past = metres < 0.02 ? 0 : from + metres - drive.waitsAt;
          seen.push({ at: now.at + you.size.front, past, speed: now.speed });
          lay.mockClear();
        },
      );
      lay.mockRestore();
      const before = seen.filter(({ at }) => at < drive.waitsAt);
      const stands = before.findIndex(({ speed }) => speed < 0.05);
      // Whoever waits has a way to the line, and whoever does not has one through the crossing.
      expect(stands > 0).toBe(goes > 0);
      const comes = goes > 0 ? before.slice(0, stands) : before;
      expect(comes.some(({ past }) => past > 0.02)).toBe(goes === 0);
      expect(seen.at(-1)?.at).toBeGreaterThan(drive.waitsAt);
      expect(seen.at(-1)?.past).toBeGreaterThan(10);
    },
  );

  it.each(introductions)('TC-APP-358 begins %s where the lines of the place stand', (one) => {
    const { act, task } = scene(one);
    const [drawn, shown] = [partInFilm(one, task), act.part];
    expect(
      Math.hypot(...drawn.middle.map((at, axis) => at - (shown.middle[axis] ?? 0))),
    ).toBeLessThan(1);
    expect(drawn.reach).toBeCloseTo(shown.reach, 3);
  });
});
