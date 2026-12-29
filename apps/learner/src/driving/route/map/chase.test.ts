// How one sees the car while a finger moves it over the picture of the speed (EP-024).
import { describe, expect, test } from '@jest/globals';

import { must } from '../../../test/must';

import { Chase } from './chase';
import type { Look } from './flight';
import { shortest } from './tour';

const whole: Look = { x: 0.5, y: 0.25, zoom: 12, bearing: 0, pitch: 0, top: 60, bottom: 40 };
/** What the film shows at a place so far along a straight way to the east. */
const film = (x: number): Look => ({ ...whole, x, zoom: 16.5, bearing: 350, pitch: 60, top: 210 });
/** How many metres a dp is at zoom 0, and how much of the earth a metre is. */
const metres = 41_800;
const metre = 1 / (metres * 512);
const rate = 60;

/** The finger moves the car so many metres a second for a while, and what one sees meanwhile. */
function follows(chase: Chase, from: number, speed: number, lasts: number) {
  return Array.from({ length: Math.round(lasts * rate) }, (_, i) => {
    const goal = film(from + ((i + 1) / rate) * speed * metre);
    return { goal, seen: chase.look(goal, speed, metres, 1 / rate) };
  });
}
/** How many dp of the ground go by in a second in the middle of the picture. */
const flows = (all: ReturnType<typeof follows>) =>
  all.slice(1).map(({ seen }, i) => {
    const before = must(all[i]).seen;
    return Math.abs(seen.x - before.x) * 512 * 2 ** seen.zoom * rate;
  });

describe('TC-APP-440 the map under a finger on the speed', () => {
  test('shows the whole drive while the finger hurries, and the ground never rushes by', () => {
    const chase = new Chase(whole, { part: 1, bearing: 350 });
    const all = follows(chase, 0.5 - 3000 * metre, 4000, 1.5);
    const late = all.slice(30);
    expect(must(late.at(-1)).seen.zoom).toBeLessThan(13.5);
    expect(Math.max(...flows(late))).toBeLessThan(900);
    // The car is still in the picture, though the middle of the map is another.
    for (const { goal, seen } of late) {
      expect(Math.abs(goal.x - seen.x) * 512 * 2 ** seen.zoom).toBeLessThan(330);
    }
  });

  test('comes down to the car as the finger slows down, and ends where the film goes on', () => {
    const chase = new Chase(whole, { part: 0, bearing: 0 });
    follows(chase, 0.5, 4000, 1);
    const all = follows(chase, 0.5 + 4000 * metre, 0, 5);
    const nears = all.map(({ seen }) => seen.zoom);
    expect([...nears].sort((one, other) => one - other)).toEqual(nears);
    const { goal, seen } = must(all.at(-1));
    expect(chase.isAt(goal)).toBe(true);
    expect(seen.zoom).toBeCloseTo(goal.zoom, 2);
    expect(seen.x).toBeCloseTo(goal.x, 8);
    expect(seen.pitch).toBeCloseTo(goal.pitch, 0);
  });

  test('turns the short way, also where the way goes past south, and never leaps', () => {
    const chase = new Chase(whole, { part: 0, bearing: 0 });
    const all = Array.from({ length: 5 * rate }, (_, i) =>
      chase.look({ ...film(0.5), bearing: shortest(170 + i / 6) }, 60, metres, 1 / rate),
    );
    for (const [i, seen] of all.slice(1).entries()) {
      const before = must(all[i]);
      expect(Math.abs(seen.zoom - before.zoom)).toBeLessThan(0.1);
      expect(seen.bearing).toBeGreaterThanOrEqual(before.bearing);
      expect(seen.bearing - before.bearing).toBeLessThan(5);
    }
  });
});
