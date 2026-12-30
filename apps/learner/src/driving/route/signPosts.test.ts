import { expect, test } from '@jest/globals';

import { must } from '../../test/must';
import { noAnswers } from '../record/answers';

import { follow, judged } from './round';
import { signPostsOf } from './signPosts';
import { stopsIn, stopsOf } from './stops';

const round = judged(follow(undefined), noAnswers);
const stops = stopsOf(round);
const postsOf = (...signs: typeof round.signs) => signPostsOf({ ...round, signs }, stops);

test('TC-APP-477 A sign that stands by itself has its post where the drive went past it', () => {
  const [first, second, ...others] = postsOf(
    { code: 'a19', way: 0, along: 400, at: 60, seen: 2508 },
    { code: 'c31-50', way: 0, along: 900, at: 120 },
  );
  expect(others).toEqual([]);
  expect(first).toMatchObject({ picture: 'sign-a19', way: 0, along: 400 });
  expect(second).toMatchObject({ picture: 'limit-50', way: 0, along: 900 });
  // The film drives past it, and a finger on it finds the sign and no place.
  for (const { id, calm, tells } of [must(first), must(second)]) {
    expect([calm, tells]).toEqual([false, false]);
    expect(stops.some((stop) => stop.id === id)).toBe(false);
  }
});

test('TC-APP-477 A sign does not stand there twice where a place has it already', () => {
  const zebra = must(stops.find(({ picture }) => picture === 'walkers'));
  const { way, along } = zebra;
  const sign = { code: 'b3', way, at: 0 };
  expect(postsOf({ ...sign, along: along - 40 })).toEqual([]);
  const far = stops
    .filter((stop) => stop.picture === 'walkers' && stop.way === way)
    .every((stop) => Math.abs(stop.along - (along - 400)) > 160);
  if (far) expect(postsOf({ ...sign, along: along - 400 })).toHaveLength(1);
});

test('TC-APP-477 The end of a motorway has one sign, the first that tells of it', () => {
  // This road has two: one with 200 m under it, and one where the motorway ends.
  const e2 = { code: 'e2', way: 0, seen: 2508 };
  const early = { ...e2, along: 1000, at: 180, ahead: 239 };
  const own = { ...e2, along: 1239, at: 200 };
  const end = { kind: 'motorwayEnds', way: 0, from: 1239, to: 1239, at: 200 } as const;
  const seenOn = (...signs: typeof round.signs) => {
    const one = {
      ...{ ...round, signs, notices: [] },
      places: [{ ...end, x: 0, y: 0, name: 'E 4' }],
    };
    const its = stopsOf(one);
    // By itself, among the motorways, it has the same sign.
    expect(stopsIn(its, 'great').map(({ picture }) => picture)).toEqual(
      its.map(({ picture }) => picture),
    );
    expect(signPostsOf(one, its)).toEqual([]);
    return its.map(({ picture, along, second }) => [picture, along, second]);
  };
  expect(seenOn(early, own)).toEqual([['endsIn-200', 1000, 180]]);
  // Most motorways have only the one where they end.
  expect(seenOn(own)).toEqual([['motorwayEnds', 1239, 200]]);
});
