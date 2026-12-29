import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { must } from '../../test/must';

import type { Sight } from './camera';
import { useGlide, type Turn } from './glide';
import type { Shot } from './take';
import { takeOf } from './takes';

const scene = must(must(takeOf('se-b-lesson-controls')).scenes['drivers-seat']);
const [first] = scene.opens;
const steps: readonly Shot[] = scene.steps;
/** The picture turns every 400 dp. */
const turns: Turn[] = steps.map((shot, i) => ({ shot, at: 400 * (i + 1) }));
const sight: Sight = { width: 393, height: 299, top: 62, foot: 263 };

/** The glides that have begun, which end only when the test says so. */
let ends: (() => void)[] = [];
let lengths: number[] = [];

beforeEach(() => {
  ends = [];
  lengths = [];
  jest.spyOn(Animated, 'timing').mockImplementation((_, { duration }) => {
    lengths.push(duration ?? 500);
    const run: Animated.CompositeAnimation = {
      start: (done) => {
        ends.push(() => {
          done?.({ finished: true });
        });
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

async function reads({ place = 0, still = false } = {}) {
  const scroll = new Animated.Value(place);
  const { result } = await renderHook(() =>
    useGlide({ first, turns, scroll, place, sight, still }),
  );
  return {
    pictures: () => [result.current.from.picture, result.current.to.picture],
    scrollsTo: (at: number) =>
      act(() => {
        scroll.setValue(at);
      }),
    ends: () =>
      act(() => {
        must(ends.pop())();
      }),
  };
}

describe('the glides of a picture (D-242)', () => {
  it('stand still until the words of the next shot come', async () => {
    const page = await reads();
    await page.scrollsTo(399);
    expect(lengths).toEqual([]);
    await page.scrollsTo(400);
    expect(page.pictures()).toEqual([first.picture, must(steps[0]).picture]);
    expect(lengths).toHaveLength(1);
  });

  it('come to their end before the next begins, and then go straight to where one reads', async () => {
    const page = await reads();
    await page.scrollsTo(410);
    await page.scrollsTo(810);
    await page.scrollsTo(1610);
    expect(page.pictures()).toEqual([first.picture, must(steps[0]).picture]);
    expect(lengths).toHaveLength(1);
    await page.ends();
    expect(page.pictures()).toEqual([must(steps[0]).picture, must(steps[3]).picture]);
    await page.ends();
    expect(lengths).toHaveLength(2);
  });

  it('go back as one scrolls back', async () => {
    const page = await reads({ place: 900 });
    expect(page.pictures()).toEqual([must(steps[1]).picture, must(steps[1]).picture]);
    await page.scrollsTo(0);
    expect(page.pictures()).toEqual([must(steps[1]).picture, first.picture]);
  });

  it('take their time, but none for who has asked for less motion', async () => {
    const page = await reads();
    await page.scrollsTo(400);
    expect(must(lengths[0])).toBeGreaterThanOrEqual(480);
    expect(must(lengths[0])).toBeLessThanOrEqual(1400);
    const calm = await reads({ still: true });
    await calm.scrollsTo(400);
    expect(lengths[1]).toBe(0);
  });
});
