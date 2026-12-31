import { describe, expect, it } from '@jest/globals';

import { drawnLessons, shotsOf } from '../../test/drawnLessons';
import { must } from '../../test/must';

import { farBetween, pileOf, poseOf, tall, valueAt, type Sight } from './camera';
import type { Shot } from './take';
import { takeOf } from './takes';

/** A small phone, a common one, and a large one, each with its bar and the picture at its top. */
const phones: readonly Sight[] = [
  { width: 360, height: 227, top: 55, foot: 200 },
  { width: 393, height: 299, top: 62, foot: 263 },
  { width: 430, height: 347, top: 88, foot: 305 },
];

describe('the camera of a lesson (D-242)', () => {
  it.each(drawnLessons)('has what a shot of $name is about in sight on every phone', ({ take }) => {
    const shots = shotsOf(take);
    for (const sight of phones)
      for (const { sees, picture } of shots) {
        const { x, y, zoom } = poseOf(sees, sight);
        const across = (at: number) => sight.width / 2 + (at - x) * sight.width * zoom;
        const down = (at: number) => sight.height / 2 + (at - y) * sight.width * tall * zoom;
        const seen = { picture, zoom, left: across(sees[0]), right: across(sees[2]) };
        expect(seen.left).toBeGreaterThanOrEqual(-0.5);
        expect(seen.right).toBeLessThanOrEqual(sight.width + 0.5);
        expect(zoom).toBeGreaterThanOrEqual(1);
        expect(across(0)).toBeLessThanOrEqual(0.001);
        expect(across(1)).toBeGreaterThanOrEqual(sight.width - 0.001);
        // Only a car as wide as the picture may be a little higher than its room.
        if (zoom > 1) {
          expect(down(sees[1])).toBeGreaterThanOrEqual(sight.top - 0.5);
          expect(down(sees[3])).toBeLessThanOrEqual(sight.foot + 0.5);
        }
      }
  });

  it('goes far when it comes much closer, and stands still between two shots of the same thing', () => {
    const sight = must(phones[1]);
    const shots = shotsOf(must(takeOf('se-b-lesson-controls')));
    const near = must(shots[0]);
    const seat = shots.filter(({ set }) => set === 'seat');
    const head = must(seat.find(({ picture }) => picture === 'head'));
    expect(farBetween(near, near, sight)).toBe(0);
    expect(farBetween(must(seat[0]), head, sight)).toBeGreaterThan(0.3);
    // In a new place the camera stands from the beginning.
    expect(farBetween(must(shots.find(({ set }) => set !== head.set)), head, sight)).toBe(0);
  });
});

describe.each(drawnLessons)('the pictures of $name, one after the other (D-242)', ({ take }) => {
  const sight = must(phones[1]);
  /** Each scene with all its shots, in the order that one reads them. */
  const scenes = Object.entries(take.scenes).map(([scene, shots]) => {
    const all = shotsOf({ ...take, scenes: { [scene]: shots } });
    return { scene, all, pile: pileOf(take, all, sight) };
  });

  /** What one sees at a point, the nearest first, and how much there is of each. */
  const seenAt = (pile: ReturnType<typeof pileOf>, point: number) =>
    pile
      .flatMap(({ set, on, cards }) =>
        cards.map((card) => ({
          set,
          picture: must(card.pictures.at(-1)),
          much: Math.min(valueAt(on, point), valueAt(card.on, point)),
        })),
      )
      .reverse()
      .filter(({ much }) => much > 0);
  const nameOf = ({ set, picture }: Shot) => ({ set, picture });

  it.each(scenes)('are just the one of its shot at each point of $scene', ({ all, pile }) => {
    all.forEach((shot, i) => {
      const [whole, ...waiting] = seenAt(pile, i).sort((a, b) => b.much - a.much);
      expect(whole).toEqual({ ...nameOf(shot), much: 1 });
      // The next one is there already, for the phone and not for the eye.
      for (const { much } of waiting) expect(much).toBeLessThan(0.01);
      expect(waiting.length).toBeLessThanOrEqual(1);
    });
  });

  it.each(scenes)(
    'come over the one before, which is whole till then, in $scene',
    ({ all, pile }) => {
      all.forEach((shot, i) => {
        for (const share of [0.1, 0.5, 0.9]) {
          const [over, under] = seenAt(pile, i + share);
          const next = all[i + 1];
          if (next === undefined || (next.set === shot.set && next.picture === shot.picture))
            continue;
          // One that waits may lie over both.
          const [comes, below] =
            must(over).much < 0.01 ? seenAt(pile, i + share).slice(1) : [over, under];
          expect(must(comes)).toMatchObject(nameOf(next));
          expect(must(comes).much).toBeCloseTo(share, 1);
          expect(must(below)).toEqual({ ...nameOf(shot), much: 1 });
        }
      });
    },
  );

  it.each(scenes)(
    'are seen from where the camera stands for each shot of $scene',
    ({ all, pile }) => {
      all.forEach((shot, i) => {
        const { x, y, zoom } = poseOf(shot.sees, sight);
        const { camera } = must(
          pile.find((stay) => stay.set === shot.set && valueAt(stay.on, i) === 1),
        );
        expect(valueAt(camera.zoom, i)).toBeCloseTo(zoom, 6);
        expect(valueAt(camera.x, i)).toBeCloseTo((0.5 - x) * sight.width * zoom, 6);
        expect(valueAt(camera.y, i)).toBeCloseTo((0.5 - y) * sight.width * tall * zoom, 6);
      });
    },
  );

  it.each(scenes)(
    'go on tracks of $scene that only grow, and have keys of their own',
    ({ pile }) => {
      const keys = pile.flatMap(({ key, cards }) => [key, ...cards.map((card) => card.key)]);
      expect(new Set(keys).size).toBe(keys.length);
      for (const { on, cards } of pile)
        for (const { at } of [on, ...cards.map((card) => card.on)])
          for (let i = 1; i < at.length; i += 1)
            expect(must(at[i])).toBeGreaterThan(must(at[i - 1]));
    },
  );
});
