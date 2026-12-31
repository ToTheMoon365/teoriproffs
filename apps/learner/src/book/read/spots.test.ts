import { describe, expect, it } from '@jest/globals';
import type { StoredLesson } from '@teoriproffs/local-store';

import preview from '../../dev/preview-release.json';
import { must } from '../../test/must';
import { takeOf } from '../take/takes';

import { chapterOf } from './chapter';
import { placeOf } from './page';
import { isDark, lineOf, spotOf, stageOf } from './spots';

const lessons = preview.lessons as unknown as StoredLesson[];
const controls = must(lessons.find(({ id }) => id === 'se-b-lesson-controls'));
const { parts } = chapterOf(controls, 'sv');
const take = must(takeOf(controls.id));
const room = { window: 852, stage: stageOf(393, 852, 28) };
const gears = must(parts[3]);
const shots = must(take.scenes['gears-and-brake']);

/** A part that stands at 1000, with its picture at 300 in it and a step every 500 dp after that. */
const places = {
  light: 900,
  'light.part': 100,
  'light.part.head': 0,
  'light.part.lead': 120,
  'light.part.slot': 300,
  ...Object.fromEntries(gears.steps.map((_, i) => [`light.part.s${String(i)}`, 700 + 500 * i])),
  'light.part.s0.rows': 180,
  'light.part.s0.rows.0': 0,
  'light.part.s0.rows.1': 80,
  'light.part.s0.rows.2': 160,
  'light.part.s0.rows.3': 240,
  'light.part.foot': 700 + 500 * gears.steps.length,
};
const spot = (at: Record<string, number>, isCover = false) =>
  spotOf({ id: 'light.part', part: gears, shots, isCover, places: at, room });

describe('the picture of a part on its page (D-242)', () => {
  it('has a place once all that holds it has one', () => {
    expect(placeOf(places, 'light.part.s0.rows.2')).toBe(900 + 100 + 700 + 180 + 160);
    expect(placeOf(places, 'light.part.s9')).toBeUndefined();
    expect(placeOf({}, 'light')).toBeUndefined();
  });

  it('stays at the top from where it comes up until the last of its words have come to it', () => {
    const { stand } = must(spot(places));
    const foot = 1000 + 700 + 500 * gears.steps.length;
    expect(stand.rests).toBe(1300);
    expect(foot - stand.leaves).toBeGreaterThan(room.stage);
    expect(foot - stand.leaves).toBeLessThan(room.stage + 60);
  });

  it('turns to each step as its title comes up to the picture, one after the other', () => {
    const { turns } = must(spot(places));
    expect(turns).toHaveLength(gears.steps.length + 4);
    const reads = lineOf(room) * room.window;
    expect(must(turns.find(({ shot }) => shot.picture === 'manual')).at).toBeCloseTo(
      1000 + 1200 - reads,
      3,
    );
    turns.forEach(({ at }, i) => {
      if (i > 0) expect(at).toBeGreaterThan(must(turns[i - 1]).at);
    });
  });

  it('has its words beside it: each step knows its shots, also those of its rows', () => {
    const { steps, turns } = must(spot(places));
    expect(steps).toHaveLength(gears.steps.length);
    expect(steps[0]).toEqual([1, 5]);
    expect(steps.at(-1)).toEqual([turns.length, turns.length]);
    steps.forEach(([first], i) => {
      if (i > 0) expect(first).toBe(must(steps[i - 1])[1] + 1);
    });
  });

  it('waits for its place, but the cover has its picture at once', () => {
    expect(spot({})).toBeUndefined();
    expect(spot({}, true)).toMatchObject({ stand: { rests: 0 }, first: shots.opens[0], turns: [] });
  });

  it('leaves two thirds of the page to the words, on phones and on tablets', () => {
    for (const [width, height, bar] of [
      [360, 640, 24],
      [393, 852, 28],
      [430, 932, 59],
      [800, 1280, 24],
      [1280, 800, 24],
    ] as const) {
      const stage = stageOf(width, height, bar);
      expect(stage - bar).toBeLessThanOrEqual(Math.ceil((height - bar) / 3));
      const line = lineOf({ window: height, stage }) * height;
      // The words before them have a line left, and nothing but the picture is over them.
      expect(line).toBeGreaterThan(stage + 50);
      expect(line).toBeLessThan(stage + 160);
    }
  });

  it('is in the dark where the lamps are, and nowhere else', () => {
    expect(parts.map((part) => isDark(take, part))).toEqual([false, true, true, false, false]);
  });
});
