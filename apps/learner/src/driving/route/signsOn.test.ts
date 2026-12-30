import { expect, test } from '@jest/globals';

import { noAnswers } from '../record/answers';

import { follow, judged } from './round';
import { pictureOf } from './signs';
import { keyOf, pictureOn, signsOn, type SignOnWay } from './signsOn';

const round = judged(follow(undefined), noAnswers);
const signs = signsOn(round);
const timesOf = (all: readonly SignOnWay[], code: string) =>
  all.find((sign) => sign.code === code)?.times;

test('TC-APP-433 The signs of the example stand in the order of their groups, with how often or how far', () => {
  expect(signs.map(keyOf)).toEqual([
    ...['b1', 'b3', 'b4', 'c31-30', 'c31-50', 'c31-70', 'c31-80'],
    ...['d3', 'e22', 'f7'],
  ]);
  for (const { times, metres } of signs)
    expect((times === undefined) === (metres !== undefined)).toBe(true);
});

test('TC-APP-433 A roundabout has the sign of giving way too', () => {
  const crossings = round.places.filter(
    (place) => place.kind === 'crossroads' && place.rule === 'giveWay',
  );
  expect(timesOf(signs, 'b1')).toBe((timesOf(signs, 'd3') ?? 0) + crossings.length);
});

test('TC-APP-433 All that they drove is under a limit that the map knows', () => {
  const far = signs.reduce((sum, { code, metres = 0 }) => sum + (code === 'c31' ? metres : 0), 0);
  expect(far).toBeGreaterThan(0.9 * round.length);
  expect(far).toBeLessThanOrEqual(round.length + signs.length);
});

test('TC-APP-477 A sign that somebody photographed is there too, once for both of its sides', () => {
  const met = ['a19', 'c25-right', 'c25-left', 'c31-50', 'b4', 'z9'].map((code, i) => ({
    ...{ code, way: 0, along: 100 * i, at: i, seen: 2508 },
  }));
  const all = signsOn({ ...round, signs: [...round.signs, ...met] });
  expect(all.map(keyOf).filter((key) => !signs.map(keyOf).includes(key))).toEqual(['a19', 'c25']);
  expect(timesOf(all, 'a19')).toBe(1);
  expect(timesOf(all, 'c25')).toBe(2);
  for (const sign of all) expect(pictureOf(pictureOn(sign))).toMatch(/^<svg /u);
});
