import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { must } from '../../test/must';

import { gone, type Sight } from './camera';
import { useGlide, useGlideTo, type Turn } from './glide';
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

describe('the glide of a page that shows one shot at a time', () => {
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
    expect(lengths).toEqual([]);

    await page.turnsTo(other);
    expect(page.glide()).toMatchObject({ from: first, to: other });
    expect(valueNow(page.glide().share)).toBe(0);
    expect(lengths).toHaveLength(1);
  });

  it('never brings back a picture that was out of sight', async () => {
    const page = await shows();
    await page.turnsTo(other, true);
    expect(valueNow(page.glide().share)).toBe(gone);
  });

  it('comes out of the shot that the page opens with', async () => {
    const { result } = await renderHook(() =>
      useGlideTo(other, { first, sight, still: false, unseen: false }),
    );
    expect(result.current).toMatchObject({ from: first, to: other });
    expect(lengths).toHaveLength(1);
  });

  it('changes at once for who has asked for less motion', async () => {
    const page = await shows({ still: true });
    await page.turnsTo(other);
    expect(lengths).toEqual([0]);
  });
});

/** What an animated value is now, which only its way to the drawing tells. */
function valueNow(value: Animated.Value): unknown {
  return JSON.parse(JSON.stringify(value));
}
