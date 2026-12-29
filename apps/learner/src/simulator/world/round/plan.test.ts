// The film of a round in one take (EP-024): the way of its car and its camera
// from the first picture to the last, without drawing any of them.
import { describe, expect, test } from '@jest/globals';

import { filmSceneOf } from '../../../driving/film/scene';
import { noAnswers } from '../../../driving/record/answers';
import { follow, judged } from '../../../driving/route/round';

import { Film } from './plan';

const lens = { across: 0.24, up: 0.34 };
const round = judged(follow(undefined), noAnswers);
const whole = new Film(filmSceneOf(round), lens);
const [notice] = round.notices;
const place = new Film(filmSceneOf(round, notice), lens);
const pictures = (film: Film) =>
  Array.from({ length: Math.floor(film.long * 30) }, (_, i) => film.at(i / 30));

describe('TC-APP-442 the film of a whole round', () => {
  test('goes from the map to each thing to look at and home, without a gap', () => {
    const { chapters, long } = whole;
    expect(chapters.map(({ stop }) => stop?.number)).toEqual([undefined, 0, 1, undefined]);
    chapters.forEach(({ from, until }, i) => {
      expect(from).toBe(chapters[i - 1]?.until ?? 0);
      expect(until).toBeGreaterThan(from);
    });
    expect(chapters.at(-1)?.until).toBeCloseTo(long, 1);
    // Nobody looks at it for more than a minute.
    expect(long).toBeLessThan(65);
  });

  test('never lets the car go back, and has it at the place while time stands still', () => {
    const cars = pictures(whole).map(({ car }) => car);
    cars.forEach((car, i) => {
      expect(car).toBeGreaterThanOrEqual((cars[i - 1] ?? 0) - 0.01);
    });
    for (const { stop } of whole.chapters) {
      if (stop === undefined) continue;
      expect(whole.at(stop.stands + 1).car).toBeCloseTo(whole.at(stop.stands + 4).car, 3);
    }
    expect(cars.at(-1)).toBeCloseTo(whole.track.long, 0);
  });

  test.each([
    ['whole round', whole],
    ['one place', place],
  ])('moves the camera softly all the way in the film of the %s', (_, film) => {
    const shots = pictures(film).map(({ shot }) => shot);
    for (let i = 2; i < shots.length; i += 1) {
      const [a, b, c] = [shots[i - 2]!, shots[i - 1]!, shots[i]!];
      // How much the way of the camera changes from one picture to the next, against how much one sees.
      const jolt = Math.hypot(c.x - 2 * b.x + a.x, c.y - 2 * b.y + a.y) / b.far;
      expect(jolt).toBeLessThan(0.012);
      // At most 60 degrees a second.
      expect(Math.abs(c.turn - b.turn)).toBeLessThan(0.035);
      expect(Math.abs(Math.log(c.far / b.far))).toBeLessThan(0.1);
    }
  });

  test('counts every place that they met, in the order in which the car passes them', () => {
    expect(whole.met.length).toBeGreaterThan(30);
    whole.met.forEach(({ at }, i) => {
      expect(at).toBeGreaterThanOrEqual(whole.met[i - 1]?.at ?? 0);
      expect(at).toBeLessThanOrEqual(whole.long);
    });
  });
});

describe('TC-APP-442 the film of one place', () => {
  test('is short, has a part for each of its words, and ends where time stands still', () => {
    expect(place.long).toBeLessThan(20);
    expect(place.chapters).toHaveLength(2);
    expect(place.chapters.map(({ words }) => words.length)).toEqual([1, 1]);
    expect(place.met).toEqual([]);
    const { stop } = place.chapters[0]!;
    expect(stop?.goes).toBeUndefined();
    expect(place.at(place.long).car).toBe(place.at(stop!.stands + 0.5).car);
  });

  test('rests only at the place for who wants no motion', () => {
    const { stop } = place.chapters[0]!;
    expect(place.rests).toEqual([{ from: stop!.stands, until: place.long }]);
    expect(whole.rests).toHaveLength(4);
  });
});
