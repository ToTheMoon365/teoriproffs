// How the page hears a finger on the speed (EP-024).
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';

import { evenly } from './evenly';

describe('TC-APP-440 the words of a finger', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test('come at once, then evenly, and the last one always comes', () => {
    const heard: number[] = [];
    const { says: passes, ends } = evenly(45);
    const says = (value: number) => {
      passes(value, (one) => heard.push(one));
    };
    for (const value of [1, 2, 3]) says(value);
    expect(heard).toEqual([1]);
    // The finger lies still now, and the page still hears where.
    jest.advanceTimersByTime(45);
    expect(heard).toEqual([1, 3]);
    jest.advanceTimersByTime(500);
    says(4);
    says(5);
    ends();
    expect(heard).toEqual([1, 3, 4, 5]);
    // Nothing is said twice, and the next finger does not wait for the one before.
    jest.advanceTimersByTime(500);
    says(6);
    expect(heard).toEqual([1, 3, 4, 5, 6]);
    ends();
    expect(heard).toEqual([1, 3, 4, 5, 6]);
  });
});
