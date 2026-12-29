// How the app sums up the turns of the car (EP-024), from a phone that leans in
// its holder, on either kind of phone, and when somebody takes it in the hand.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';

import { must } from '../../test/must';
import { letFeel } from '../../test/phone';

import { feelTurns, parts, sumLasts, type Along, type Feeling, type Row } from './turns';

/** When the places say that the drive began, and since when the phone is on then. */
const [began, isOn] = [new Date(2027, 2, 10, 13).getTime(), 3_600];
/** The phone feels its turns so often, in seconds. */
const often = 0.02;

/** A phone that leans so far back from lying flat, and is turned so far in its holder. */
interface Pose {
  readonly back: number;
  readonly round: number;
}
const leans: Pose = { back: 1.1, round: 0.4 };

/** The way up along the edges of the phone. */
const upOf = ({ back, round }: Pose): Along => ({
  x: Math.sin(back) * Math.sin(round),
  y: Math.sin(back) * Math.cos(round),
  z: Math.cos(back),
});
const times = ({ x, y, z }: Along, by: number): Along => ({ x: x * by, y: y * by, z: z * by });

let rows: Row[];
let feeling: Feeling;

beforeEach(() => {
  rows = [];
  feeling = feelTurns((row) => {
    rows.push(row);
  });
});
afterEach(() => {
  feeling.end();
  jest.restoreAllMocks();
});

/** A car that turns so fast at a second, with the phone in a pose. A place comes each second, half a second late. */
function drive(
  [from, to]: readonly [number, number],
  speedAt: (at: number) => number,
  { pose = leans, up = -1 }: { readonly pose?: Pose; readonly up?: 1 | -1 } = {},
) {
  for (let i = Math.round(from / often); i <= Math.round(to / often); i += 1) {
    const at = i * often;
    if (i % 10 === 0) letFeel.pull(times(upOf(pose), up), isOn + at);
    letFeel.turn(times(upOf(pose), speedAt(at)), isOn + at);
    if (i % 50 === 25) feeling.heard(began + (at - 0.5) * 1000);
  }
}
/** Every sum of the rows: when it ended, in seconds from the start of the drive, and how far the car turned. */
const sums = () =>
  rows.flatMap(({ ms, felt }) =>
    felt.map((turned, i) => ({
      at: (ms - began + i * sumLasts) / 1000,
      turned: turned / parts,
    })),
  );
const total = () => sums().reduce((sum, { turned }) => sum + turned, 0);

describe('TC-APP-458 the turns of a drive', () => {
  it.each<[string, Pose]>([
    ['lies flat', { back: 0, round: 0 }],
    ['stands upright', { back: Math.PI / 2, round: 0 }],
    ['lies on its side and leans', { back: 1.2, round: Math.PI / 2 }],
    ['hangs upside down', { back: 2.8, round: 2 }],
  ])('are the same when the phone %s', (_, pose) => {
    // A turn to the left of 90 degrees in ten seconds, and one half as long to the right.
    drive([0, 40], (at) => (at > 10 && at < 20 ? 0.157 : at > 25 && at < 30 ? -0.157 : 0), {
      pose,
    });
    feeling.end();
    const until = (end: number) =>
      sums()
        .filter(({ at }) => at < end)
        .reduce((sum, { turned }) => sum + turned, 0);
    expect(until(23)).toBeCloseTo(1.57, 2);
    expect(until(40)).toBeCloseTo(0.785, 2);
  });

  it('go to the same side on Android, where the pull points the other way', () => {
    feeling.end();
    jest.replaceProperty(Platform, 'OS', 'android');
    feeling = feelTurns((row) => {
      rows.push(row);
    });
    drive([0, 20], () => 0.05, { up: 1 });
    feeling.end();
    expect(total()).toBeGreaterThan(0.9);
  });

  it('come five times a second, by the clock of the places', () => {
    drive([0, 60], (at) => (at > 30 ? 0.1 : 0));
    feeling.end();
    const all = sums();
    expect(all.length).toBeGreaterThan(290);
    const turns = must(all.find(({ turned }) => turned > 0.01)).at;
    // The places came half a second late, which the engine finds (turning.ts).
    expect(turns).toBeGreaterThan(29);
    expect(turns).toBeLessThan(30.5);
  });

  it('lose nothing to the rounding, however small they are', () => {
    drive([0, 600], () => 0.0001);
    feeling.end();
    expect(total()).toBeCloseTo(0.06, 3);
  });

  it('leave out the moment when somebody takes the phone', () => {
    drive([0, 20], () => 0);
    // They turn it over on its side, faster than a car turns.
    letFeel.turn({ x: 4, y: 0, z: 1 }, isOn + 20.02);
    drive([20.04, 40], () => 0, { pose: { back: 0.2, round: 2 } });
    feeling.end();
    const gaps = sums().flatMap(({ at }, i, all) => {
      const before = all[i - 1];
      return before === undefined || at - before.at < 0.3 ? [] : [at - before.at];
    });
    expect(gaps).toHaveLength(1);
    expect(must(gaps[0])).toBeGreaterThan(1.5);
    expect(Math.max(...sums().map(({ turned }) => Math.abs(turned)))).toBeLessThan(0.001);
  });

  it('are not kept until a place has told what time it is', () => {
    letFeel.pull({ x: 0, y: 0, z: -1 }, isOn);
    for (let at = 0; at < 3; at += often) letFeel.turn({ x: 0, y: 0, z: 0.1 }, isOn + at);
    feeling.end();
    expect(rows).toEqual([]);
  });
});
