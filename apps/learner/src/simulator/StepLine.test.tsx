// The line of steps by itself (SWR-APP-459), with a value that behaves as it
// does on a phone: what the app sets reaches the thread that draws a moment
// later, so whoever asks at once gets the value from before.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';

import { LanguageProvider } from '../i18n/LanguageProvider';
import { setDeviceLanguage } from '../test/device';

import { StepLine } from './StepLine';

const value = { drawn: 0, set: [] as unknown[] };

/** Lets what the app has set reach the thread that draws. */
function arrive() {
  const last = value.set.at(-1);
  if (typeof last === 'number') value.drawn = last;
  value.set.length = 0;
}

beforeEach(() => {
  setDeviceLanguage('sv');
  Object.assign(value, { drawn: 0, set: [] });
  const held = {
    get: () => value.drawn,
    set: (next: unknown) => {
      value.set.push(next);
    },
  };
  jest.spyOn(Reanimated, 'useSharedValue').mockReturnValue(held as never);
});

afterEach(() => {
  jest.restoreAllMocks();
});

/** For how long the part that shows is told to fill, in milliseconds, each time. */
function asked() {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  return () => timing.mock.calls.map(([, settings]) => settings?.duration);
}

const line = { count: 3, step: 0, over: false, lasts: 4, plays: true, jumps: 0, still: false };
const shows = (changes: Partial<typeof line> = {}) => (
  <LanguageProvider>
    <StepLine {...line} {...changes} />
  </LanguageProvider>
);

describe('the line of steps (SWR-APP-459)', () => {
  it('TC-APP-347 fills each part for as long as its step lasts, also after a part that is full', async () => {
    const fills = asked();
    const { rerender } = await render(shows());
    expect(fills()).toEqual([4000]);
    arrive();
    expect(value.drawn).toBe(1);

    // The value is still full when the next step comes.
    await rerender(shows({ step: 1, lasts: 6 }));
    expect(value.set[0]).toBe(0);
    expect(fills()).toEqual([4000, 6000]);

    // The learner goes back to the first one, and it begins again.
    arrive();
    await rerender(shows({ jumps: 1 }));
    expect(fills()).toEqual([4000, 6000, 4000]);
  });

  it('TC-APP-349 stops with the time, and goes on from where it was', async () => {
    const fills = asked();
    const { rerender } = await render(shows());
    await act(() => {
      value.set.length = 0;
      value.drawn = 0.25;
    });
    await rerender(shows({ plays: false }));
    expect(value.set).toEqual([]);
    await rerender(shows());
    expect(fills()).toEqual([4000, 3000]);
    expect(value.set).not.toContain(0);
  });
});
