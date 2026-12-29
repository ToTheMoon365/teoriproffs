import { expect, test } from '@jest/globals';

import { noAnswers } from '../record/answers';

import { follow, judged } from './round';
import { codeOf, keyOf, signsOn } from './signsOn';

const round = judged(follow(undefined), noAnswers);
const signs = signsOn(round);

test('TC-APP-433 The signs of the example stand in the order of their groups, with how often or how far', () => {
  expect(signs.map(keyOf)).toEqual([
    'giveWay',
    'walkers',
    'mainRoad',
    'limit-30',
    'limit-50',
    'limit-70',
    'limit-80',
    'ring',
    'town',
    'townEnds',
    'busStop',
    'exit',
  ]);
  for (const { times, metres } of signs)
    expect((times === undefined) === (metres !== undefined)).toBe(true);
});

test('TC-APP-433 A roundabout has the sign of giving way too', () => {
  const timesOf = (code: string) => signs.find((sign) => codeOf(sign) === code)?.times;
  const crossings = round.places.filter(
    (place) => place.kind === 'crossroads' && place.rule === 'giveWay',
  );
  expect(timesOf('b1')).toBe((timesOf('d3') ?? 0) + crossings.length);
});

test('TC-APP-433 All that they drove is under a limit that the map knows', () => {
  const far = signs.reduce((sum, { name, metres = 0 }) => sum + (name === 'limit' ? metres : 0), 0);
  expect(far).toBeGreaterThan(0.9 * round.length);
  expect(far).toBeLessThanOrEqual(round.length + signs.length);
});
