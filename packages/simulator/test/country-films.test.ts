// What the films of the introductions to the country road show: everything in
// them happens as the rules say and as fast as on a real road (SWR-APP-509,
// SWR-APP-510, SWR-APP-511, SWR-APP-518).
import { describe, expect, it } from 'vitest';

import {
  countryEvents,
  introductions,
  introductionTo,
  isAboutCountryRoad,
  RoadFilm,
  type RoadIntroduction,
  type RoadShot,
} from '../src/index.ts';
import { railsPlaces, railways, sharpBend, sideRoads, village } from '../src/road/country-road.ts';
import { must } from './must.ts';

/** So far apart are the places in a film that a test looks at, in seconds. */
const each = 1 / 20;

/** What a film shows: its steps, the learner's car in it, and the one that it is about. */
function look(introduction: RoadIntroduction) {
  const film = new RoadFilm(introduction);
  const { drive } = film;
  const { movers, road } = drive;
  const who = drive.about[0] === undefined ? -1 : movers.indexOf(drive.about[0]);
  const step = (id: string) => must(film.steps.find((one) => one.id === id));
  const you = (seconds: number) => must(drive.shotAt(seconds).moments[0]);
  const { front, rear } = must(movers[0]).size;
  return {
    film,
    step,
    shot: (seconds: number): RoadShot => drive.shotAt(seconds),
    kmh: (seconds: number) => you(seconds).speed * 3.6,
    aside: (seconds: number) => you(seconds).aside ?? 0,
    nose: (seconds: number) => you(seconds).at + front,
    /** The times from the start of a step to the end of another one. */
    from: (first: string, last = first) => {
      const [begins, ends] = [step(first).from, step(last).to];
      return Array.from(
        { length: Math.floor((ends - begins) / each) },
        (_, index) => begins + index * each,
      );
    },
    them: (seconds: number) => must(drive.shotAt(seconds).moments[who]),
    /** How far ahead their tail is of the learner's car, in metres. */
    ahead: (seconds: number) =>
      must(drive.shotAt(seconds).moments[who]).at -
      must(movers[who]).size.rear -
      you(seconds).at -
      front,
    /** How far behind the learner's car their nose is. */
    behind: (seconds: number) =>
      you(seconds).at -
      rear -
      must(drive.shotAt(seconds).moments[who]).at -
      must(movers[who]).size.front,
    /** How far ahead the next one is who comes towards the learner in the other lane. */
    towards: (seconds: number) =>
      Math.min(
        ...drive
          .shotAt(seconds)
          .moments.flatMap(({ at }, index) =>
            must(movers[index]).lane.towards === true
              ? [road.line.length - at - you(seconds).at]
              : [],
          )
          .filter((metres) => metres > -rear),
      ),
  };
}

describe('which drives on the country road have a film', () => {
  it('TC-APP-395 has one for everything that can happen there', () => {
    const shows = Object.fromEntries(countryEvents.map((event) => [event, introductionTo(event)]));
    expect(shows).toEqual({
      ahead: 'keepDistance',
      closeBehind: 'keepDistance',
      bend: 'slowForBend',
      village: 'intoVillage',
      barriers: 'stopForTrain',
      queueAtRails: 'stopForTrain',
      openRails: 'lookForTrain',
      deer: 'brakeForDeer',
      tractor: 'passTractor',
      cyclist: 'passCyclist',
      slowCar: 'passCar',
      wholeLine: 'passCar',
      shortGap: 'passCar',
      passedFirst: 'passCar',
      turnsLeft: 'passCar',
      overtaken: 'letPast',
      leftFree: 'turnOffLeft',
      leftClose: 'turnOffLeft',
      leftMeets: 'turnOffLeft',
      leftQueue: 'driveOnWithQueue',
      leftHidden: 'turnOffLeft',
      leftPassed: 'turnOffLeft',
      outOfVillage: 'intoVillage',
      redLight: 'stopForTrain',
      barriersRise: 'stopForTrain',
      walker: 'passCyclist',
      queueBehind: 'passTractor',
    });
    expect(new Set(Object.values(shows))).toEqual(
      new Set(introductions.filter(isAboutCountryRoad)),
    );
  });
});

describe('the films without an arrow', () => {
  it('TC-APP-396 keeps three seconds to the one ahead, and slows down softly when it turns off', () => {
    const { step, shot, kmh, ahead, from } = look('keepDistance');
    for (const seconds of from('gap')) {
      expect(ahead(seconds) / (kmh(seconds) / 3.6)).toBeGreaterThan(3);
    }
    const signalAt = (seconds: number) => must(shot(seconds).moments[1]).signal;
    expect(signalAt(step('gap').to - each)).toBe('straight');
    expect(signalAt(step('far').from + each)).toBe('right');
    const pulls = from('gap', 'slow').map((seconds) => must(shot(seconds).moments[0]).pull);
    expect(Math.min(...pulls)).toBeGreaterThan(-3);
    expect(kmh(step('drive').to)).toBeGreaterThan(kmh(step('drive').from) + 5);
  });

  it('TC-APP-396 has the speed of the sharp bend before it, and does not brake in it', () => {
    const { step, shot, kmh, from, nose } = look('slowForBend');
    expect(nose(step('look').from)).toBeLessThan(sharpBend.from);
    const comes = must(from('look').find((seconds) => nose(seconds) > sharpBend.from));
    expect(kmh(comes)).toBeLessThan(sharpBend.advises + 1.5);
    for (const seconds of from('through')) {
      expect(must(shot(seconds).moments[0]).pull).toBeGreaterThan(-0.6);
      expect(kmh(seconds)).toBeLessThan(sharpBend.advises + 1.5);
    }
    expect(kmh(step('out').to)).toBeGreaterThan(kmh(step('out').from) + 12);
  });

  it('TC-APP-396 has the speed of the village at its sign', () => {
    const { step, kmh, from, nose } = look('intoVillage');
    expect(Math.abs(nose(step('watch').from) - village.from)).toBeLessThan(4);
    for (const seconds of from('slow', 'hold')) {
      if (nose(seconds) > village.from) expect(kmh(seconds)).toBeLessThan(50);
    }
    expect(kmh(step('sign').from)).toBeGreaterThan(70);
  });

  it('TC-APP-396 stands at the line until the train is gone, the barriers are up and the lights are dark', () => {
    const { step, shot, kmh, nose, from } = look('stopForTrain');
    const { at } = railways.barriers;
    expect(shot(step('lights').from + each).rails?.red).toBe(true);
    const trainThere = from('train').filter((seconds) => {
      const train = shot(seconds).rails?.train;
      return train !== undefined && train >= 0;
    });
    expect(trainThere.length * each).toBeGreaterThan(1);
    for (const seconds of from('lights', 'clear')) {
      expect(nose(seconds)).toBeLessThan(at - railsPlaces.line);
    }
    for (const seconds of from('over')) {
      const { red, down } = must(shot(seconds).rails);
      expect([red, down < 0.05]).toEqual([false, true]);
    }
    expect(kmh(step('clear').from + 0.5)).toBeLessThan(0.5);
    expect(nose(step('over').to)).toBeGreaterThan(at + railsPlaces.safe);
  });

  it('TC-APP-396 comes slowly to the rails without lights, and does not stop on them', () => {
    const { step, kmh, nose, from } = look('lookForTrain');
    const { at } = railways.open;
    // One has looked to both sides before the line.
    expect(nose(step('look').to)).toBeLessThan(at - railsPlaces.line + 3);
    expect(kmh(step('look').to)).toBeLessThan(42);
    const onRails = from('over').filter(
      (seconds) => Math.abs(nose(seconds) - at) < railsPlaces.safe,
    );
    expect(onRails.length).toBeGreaterThan(0);
    for (const seconds of onRails) expect(kmh(seconds)).toBeGreaterThan(30);
  });

  it('TC-APP-396 brakes at once for a deer, stays in its lane and waits for the next one', () => {
    const { step, shot, kmh, aside, from } = look('brakeForDeer');
    const runs = (seconds: number) =>
      (shot(seconds).animals ?? []).filter(({ speed }) => speed > 0).length;
    expect(runs(step('brake').from - each)).toBe(0);
    expect(runs(step('brake').from + each)).toBe(1);
    expect(must(shot(step('brake').from + 0.6).moments[0]).pull).toBeLessThan(-3);
    expect(runs(step('more').from + 0.6)).toBe(2);
    expect(kmh(step('more').from)).toBeLessThan(25);
    for (const seconds of from('sign', 'drive')) expect(Math.abs(aside(seconds))).toBeLessThan(0.3);
  });
});

describe('the films of driving past somebody', () => {
  it.each(['passTractor', 'passCyclist', 'passCar'] as const)(
    'TC-APP-397 waits in %s until nobody comes, and looks round before both arrows',
    (introduction) => {
      const { step, aside, towards, ahead, behind, kmh, from } = look(introduction);
      // Somebody comes while the learner waits, and nobody is near when the car is in their lane.
      expect(Math.min(...from('behind').map(towards))).toBeLessThan(200);
      const beside = from('pass', 'back').filter((seconds) => aside(seconds) > 0.5);
      expect(beside.length * each).toBeGreaterThan(4);
      for (const seconds of beside) expect(towards(seconds)).toBeGreaterThan(250);
      for (const seconds of from('behind', 'shoulder')) {
        expect(aside(seconds)).toBeLessThan(0.3);
        expect(ahead(seconds) / (kmh(seconds) / 3.6)).toBeGreaterThan(2.3);
      }
      // All of them is behind the car, with a distance, when it shows that it comes back.
      expect(behind(step('back').from)).toBeGreaterThan(20);
      expect(aside(step('back').from)).toBeGreaterThan(3.4);
      expect(aside(step('back').to)).toBeCloseTo(0, 1);
      for (const seconds of from('behind', 'back')) expect(kmh(seconds)).toBeLessThan(81);
    },
  );

  it('TC-APP-397 lets somebody drive past without speeding up, and gets the distance back', () => {
    const { film, step, them, kmh, ahead, from } = look('letPast');
    expect(them(step('mirror').to).signal).toBe('left');
    const speeds = from('keep').map(kmh);
    expect(Math.max(...speeds) - Math.min(...speeds)).toBeLessThan(1);
    // The car is at the right of its lane while they are beside it, and in the middle of it afterwards.
    const besideThem = from('keep').filter((seconds) => Math.abs(ahead(seconds) + 4) < 4);
    expect(besideThem.length).toBeGreaterThan(5);
    for (const seconds of besideThem) expect(film.youAt(seconds).aside).toBeLessThan(-0.35);
    expect(film.youAt(film.seconds).aside).toBeCloseTo(0, 1);
    expect(ahead(step('keep').to)).toBeGreaterThan(-6);
    expect(them(step('gap').from).aside ?? 0).toBeCloseTo(0, 1);
    expect(ahead(step('gap').to) / (kmh(step('gap').to) / 3.6)).toBeGreaterThan(3);
  });
});

describe('the films of the left turn', () => {
  it('TC-APP-403 waits near the middle of the road until all who come are past, and turns in on the right half of the side road', () => {
    const { film, step, shot, kmh, aside, from } = look('turnOffLeft');
    const { drive } = film;
    const { movers, about, road } = drive;
    const you = (seconds: number) => must(shot(seconds).moments[0]);
    const { from: corner, across, way } = must(must(movers[0]).turnsOff);
    const [into] = must(across);
    // It has looked round and shows where it goes in good time, and brakes softly for those behind.
    expect(you(step('look').to - each).signal).toBe('straight');
    expect(you(step('signal').from + each).signal).toBe('left');
    expect(corner - you(step('signal').from).at).toBeGreaterThan(130);
    const pulls = from('look', 'wait').map((seconds) => you(seconds).pull);
    expect(Math.min(...pulls)).toBeGreaterThan(-2.2);
    const stands = from('wait', 'turn').filter((seconds) => kmh(seconds) < 1);
    expect(stands.length * each).toBeGreaterThan(4);
    for (const seconds of stands) {
      expect(aside(seconds)).toBeGreaterThan(0.5);
      expect(you(seconds).at).toBeLessThan(corner);
    }
    // The eyes are back on the road before it goes, and the last of them is past before it is in their lane.
    expect(kmh(step('mirror').to)).toBeLessThan(1);
    const crosses = must(from('turn').find((seconds) => you(seconds).at > into));
    expect(about).toHaveLength(3);
    for (const who of about) {
      const { at } = must(shot(crosses).moments[movers.indexOf(who)]);
      expect(road.line.length - at + who.size.rear).toBeLessThan(you(crosses).at);
    }
    // A side road has its middle where it leaves the road, and one keeps to the right of it.
    const { at, signal } = you(step('turn').to);
    expect([signal, aside(step('turn').to)]).toEqual(['straight', expect.closeTo(0, 1)]);
    const [here, there] = [way.at(at), road.line.at(sideRoads.across.at)];
    const ahead =
      (here.x - there.x) * Math.cos(there.angle) + (here.y - there.y) * Math.sin(there.angle);
    expect(ahead).toBeGreaterThan(1);
    expect(ahead).toBeLessThan(sideRoads.across.half);
  });

  it('TC-APP-403 drives on past the side road with a queue behind it, as fast as before and without an arrow', () => {
    const { film, step, shot, kmh, behind, nose, from } = look('driveOnWithQueue');
    const { movers, road } = film.drive;
    for (const seconds of from('mirror', 'later')) {
      expect(must(shot(seconds).moments[0]).signal).toBe('straight');
      expect(kmh(seconds)).toBeGreaterThan(76);
      expect(behind(seconds)).toBeLessThan(22);
    }
    const { at } = sideRoads.across;
    expect(nose(step('later').from)).toBeLessThan(at);
    expect(nose(step('later').to)).toBeGreaterThan(at + 60);
    // They come so close after each other that nobody can turn between two of them: from a
    // standstill it takes four seconds, and one leaves two more.
    const comes = movers.flatMap(({ lane }, index) => {
      if (lane.towards !== true) return [];
      const passes = from('mirror', 'later').find(
        (seconds) => road.line.length - must(shot(seconds).moments[index]).at < at,
      );
      return passes === undefined ? [] : [passes];
    });
    const [first, ...others] = comes.sort((one, other) => one - other);
    expect(others.length).toBeGreaterThan(4);
    others.reduce((before, next) => {
      expect(next - before).toBeLessThan(5);
      return next;
    }, must(first));
  });
});
