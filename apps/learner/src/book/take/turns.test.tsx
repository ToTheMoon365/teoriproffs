import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { must } from '../../test/must';

import type { Sight } from './camera';
import type { Shot } from './take';
import { takeOf } from './takes';
import { shotAt, useGlideTo, useTurns, type Turn } from './turns';

const scene = must(must(takeOf('se-b-lesson-controls')).scenes['drivers-seat']);
const [first] = scene.opens;
const steps: readonly Shot[] = scene.steps;
/** The picture turns every 400 dp. */
const turns: Turn[] = steps.map((shot, i) => ({ shot, at: 400 * (i + 1) }));
const sight: Sight = { width: 393, height: 299, top: 62, foot: 263 };

/** Where each way goes to that has begun, and how stiff the spring is that pulls it. */
let ways: { to: number; stiffness: number }[] = [];

beforeEach(() => {
  ways = [];
  jest.spyOn(Animated, 'spring').mockImplementation((_, { toValue, stiffness }) => {
    const run: Animated.CompositeAnimation = {
      start: () => {
        ways.push({ to: Number(toValue), stiffness: stiffness ?? 0 });
      },
      stop: () => undefined,
      reset: () => undefined,
    };
    return run;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the shot that the reader has come to (D-242)', () => {
  it('is the last one whose words have come up to the picture', () => {
    expect([0, 399, 400, 799, 800, 9000].map((scroll) => shotAt(turns, scroll, 0))).toEqual([
      0,
      0,
      1,
      1,
      2,
      steps.length,
    ]);
  });

  it('stays for a finger that trembles, and goes back with one that scrolls back', () => {
    expect(shotAt(turns, 398, 1)).toBe(1);
    expect(shotAt(turns, 380, 1)).toBe(0);
    expect(shotAt(turns, 0, 4)).toBe(0);
  });
});

describe('the turns of a picture (D-242)', () => {
  async function reads({ still = false } = {}) {
    const scroll = new Animated.Value(0);
    let drawn = 0;
    const { result } = await renderHook(() => {
      drawn += 1;
      return useTurns([undefined, { first, turns }], { scroll, sight, still });
    });
    return {
      point: () => valueNow(must(result.current[1])),
      drawn: () => drawn,
      scrollsTo: (at: number) =>
        act(() => {
          scroll.setValue(at);
        }),
    };
  }

  it('begin as the words come, and nothing is drawn anew for them', async () => {
    const page = await reads();
    await page.scrollsTo(399);
    expect(ways).toEqual([]);
    const before = page.drawn();
    await page.scrollsTo(400);
    expect(ways.map(({ to }) => to)).toEqual([1]);
    expect(page.drawn()).toBe(before);
  });

  it('never wait for the way before, forwards or back', async () => {
    const page = await reads();
    await page.scrollsTo(410);
    await page.scrollsTo(300);
    await page.scrollsTo(410);
    await page.scrollsTo(1610);
    await page.scrollsTo(810);
    expect(ways.map(({ to }) => to)).toEqual([1, 0, 1, 4, 2]);
  });

  it('take a little longer when the camera goes far', async () => {
    const page = await reads();
    await page.scrollsTo(400);
    await page.scrollsTo(1200);
    for (const { stiffness } of ways) {
      expect(stiffness).toBeGreaterThanOrEqual(9 ** 2);
      expect(stiffness).toBeLessThanOrEqual(15 ** 2);
    }
    expect(new Set(ways.map(({ stiffness }) => stiffness)).size).toBeGreaterThan(1);
  });

  it('are there at once for who has asked for less motion', async () => {
    const page = await reads({ still: true });
    await page.scrollsTo(800);
    expect(ways).toEqual([]);
    expect(page.point()).toBe(2);
  });
});

describe('the way of a page that shows one shot at a time', () => {
  const other = must(steps[0]);

  async function shows({ still = false } = {}) {
    const { result, rerender } = await renderHook(
      ({ shot, unseen }: { shot: Shot; unseen: boolean }) =>
        useGlideTo(shot, { sight, still, unseen }),
      { initialProps: { shot: first, unseen: false } },
    );
    return {
      glide: () => result.current,
      turnsTo: (shot: Shot, unseen = false) => rerender({ shot, unseen }),
    };
  }

  it('stands still until the shot changes, and then goes from the one to the other', async () => {
    const page = await shows();
    expect(page.glide()).toMatchObject({ from: first, to: first });
    expect(ways).toEqual([]);

    await page.turnsTo(other);
    expect(page.glide()).toMatchObject({ from: first, to: other });
    expect(valueNow(page.glide().point)).toBe(0);
    expect(ways).toHaveLength(1);
  });

  it('never brings back a picture that was out of sight', async () => {
    const page = await shows();
    await page.turnsTo(other, true);
    expect(valueNow(page.glide().point)).toBe(1);
  });

  it('comes out of the shot that the page opens with', async () => {
    const { result } = await renderHook(() =>
      useGlideTo(other, { first, sight, still: false, unseen: false }),
    );
    expect(result.current).toMatchObject({ from: first, to: other });
    expect(ways).toHaveLength(1);
  });

  it('changes at once for who has asked for less motion', async () => {
    const page = await shows({ still: true });
    await page.turnsTo(other);
    expect(ways).toEqual([]);
    expect(valueNow(page.glide().point)).toBe(1);
  });
});

/** What an animated value is now, which only its way to the drawing tells. */
function valueNow(value: Animated.Value): unknown {
  return JSON.parse(JSON.stringify(value));
}
