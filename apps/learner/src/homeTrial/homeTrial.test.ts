// What the new Homes say and how their scenes move, without a picture (WP-257).
import { describe, expect, it } from '@jest/globals';

import preview from '../dev/preview-release.json';

import { levelOf } from './facts';
import { carAt } from './mist/road';
import { around, poseOf, skyAt, stagesAt } from './planet/planet';
import { momentQuestions } from './questions';
import { placeStage } from './stage';

describe('the questions of the new Homes', () => {
  it('has one for each moment of car B, short enough for one line of an iPhone 15', () => {
    const moments = preview.moments.map(({ id }) => id);
    expect(moments).toHaveLength(60);
    expect(Object.keys(momentQuestions).sort()).toEqual([...moments].sort());
    for (const question of Object.values(momentQuestions)) {
      expect(question).toMatch(/^[A-ZÅÄÖ].*\?$/u);
      expect(question.length).toBeLessThanOrEqual(19);
    }
  });

  it('never asks the same question for two moments', () => {
    const questions = Object.values(momentQuestions);
    expect(new Set(questions).size).toBe(questions.length);
  });
});

describe('the stage', () => {
  it('stands as it was drawn on an iPhone 15, and covers a Pixel 9 Pro XL', () => {
    expect(placeStage(393, 852)).toMatchObject({ scale: 1, left: 0, top: 0 });
    const large = placeStage(448, 997);
    expect(large.scale).toBeCloseTo(997 / 852);
    expect(large.left).toBeLessThan(0);
    expect(large.top).toBeCloseTo(0);
  });

  it('lets the sky and not the button go on a shorter phone', () => {
    const short = placeStage(375, 667);
    expect(short.left).toBeCloseTo(0);
    expect(short.top).toBeLessThan(0);
    expect(short.top + 852 * short.scale).toBeCloseTo(667);
  });
});

describe('how far the picture has come', () => {
  it('follows what the learner knows, and is whole before every last thing is known', () => {
    expect(levelOf(0, 'own')).toBe(0);
    expect(levelOf(0.45, 'own')).toBeCloseTo(0.5);
    expect(levelOf(0.9, 'own')).toBe(1);
    expect(levelOf(1, 'own')).toBe(1);
  });

  it('shows the first day, halfway and the ready day whatever the learner knows', () => {
    expect(levelOf(0.7, 'first day')).toBe(0);
    expect(levelOf(0.7, 'halfway')).toBe(0.5);
    expect(levelOf(0.1, 'ready')).toBe(1);
  });
});

describe('the car on the road of the mist', () => {
  it('goes from where it rests to behind the hill, further away all the time', () => {
    expect(carAt(0)).toEqual({ box: [137.32, 613.68, 126, 100], cell: 0 });
    expect(carAt(1)).toEqual({ box: [224.43, 588.14, 70.11, 55.64], cell: 15 });
    let width = Infinity;
    for (let gone = 0; gone <= 1; gone += 0.05) {
      const { box, cell } = carAt(gone);
      expect(box[2]).toBeLessThan(width);
      expect(cell).toBeGreaterThanOrEqual(0);
      expect(cell).toBeLessThanOrEqual(15);
      width = box[2];
    }
  });
});

describe('the planet', () => {
  const lap = (...ready: number[]) =>
    Array.from({ length: 28 }, (_, i) => (ready.includes(i) ? i : null));
  const one = (2 * Math.PI) / 28;

  it('shows the picture of a place as it is, when the car stands there', () => {
    const at = around(lap(...Array(28).keys()), 3);
    expect(at).toMatchObject({ a: 12, share: 0 });
    expect(at.turnA).toBeCloseTo(0);
  });

  it('turns the two pictures on each side of the car towards each other', () => {
    const at = around(lap(...Array(28).keys()), 0.125);
    expect(at).toMatchObject({ a: 0, b: 1 });
    expect(at.turnA).toBeCloseTo(-one / 2);
    expect(at.turnB).toBeCloseTo(one / 2);
    expect(at.share).toBeCloseTo(0.5);
  });

  it('goes round from the last picture to the first, and back below it', () => {
    expect(around(lap(...Array(28).keys()), 7 - 0.125)).toMatchObject({ a: 27, b: 0 });
    expect(around(lap(...Array(28).keys()), -0.125)).toMatchObject({ a: 27, b: 0 });
    expect(around(lap(...Array(28).keys()), 14)).toMatchObject({ a: 0, share: 0 });
  });

  it('uses the nearest pictures that are ready, turned as far as they are away', () => {
    const at = around(lap(0, 4), 0.5);
    expect(at).toMatchObject({ a: 0, b: 4 });
    expect(at.turnA).toBeCloseTo(-2 * one);
    expect(at.turnB).toBeCloseTo(2 * one);
    expect(around(lap(), 0.5)).toMatchObject({ a: null, b: null, share: 0 });
  });

  it('stands between two stages of growth, and on one of them at the ends', () => {
    expect(stagesAt(0)).toEqual({ low: 'white', high: undefined });
    expect(stagesAt(0.3)).toEqual({ low: 'white', high: 'half' });
    expect(stagesAt(0.8)).toEqual({ low: 'half', high: 'green' });
    expect(stagesAt(1)).toEqual({ low: undefined, high: 'green' });
  });

  it('has the sky of the place, and one between two of them on the way', () => {
    const blue = skyAt(0);
    const green = skyAt(1);
    const between = skyAt(0.5);
    expect(skyAt(7)).toEqual(blue);
    expect(between.high[0]).toBeCloseTo(((blue.high[0] ?? 0) + (green.high[0] ?? 0)) / 2);
  });

  it('rolls the wheels as the car drives, and turns it round to drive back', () => {
    expect(poseOf(0, 0)).toBe(0);
    const rolling = new Set(Array.from({ length: 60 }, (_, i) => poseOf(i / 400, 0)));
    expect([...rolling].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(poseOf(0, 0.5)).toBeGreaterThanOrEqual(8);
    expect(poseOf(0, 0.5)).toBeLessThanOrEqual(18);
    expect(poseOf(0, 1)).toBe(19);
    expect(poseOf(0, 1.5)).toBeGreaterThanOrEqual(27);
    expect(poseOf(0, 1.99)).toBeLessThanOrEqual(37);
  });
});
