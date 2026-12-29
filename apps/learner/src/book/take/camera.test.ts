import { describe, expect, it } from '@jest/globals';

import { must } from '../../test/must';

import { layersOf, lengthOf, poseBetween, poseOf, soft, tall, valueAt, type Sight } from './camera';
import type { Shot } from './take';
import { takeOf } from './takes';

const take = must(takeOf('se-b-lesson-controls'));
const shots = Object.values(take.scenes).flatMap(({ opens, steps }) => [
  ...opens,
  ...steps.flatMap(({ rows, ...shot }) => [shot, ...(rows ?? [])]),
]);
/** A small phone, a common one, and a large one, each with its bar and the picture at its top. */
const phones: readonly Sight[] = [
  { width: 360, height: 227, top: 55, foot: 200 },
  { width: 393, height: 299, top: 62, foot: 263 },
  { width: 430, height: 347, top: 88, foot: 305 },
];

describe('the camera of a lesson (D-242)', () => {
  it('has what a shot is about in sight on every phone, and never sees past the place', () => {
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

  it('goes from one pose to the other without a step', () => {
    const from = { x: 0.3, y: 0.4, zoom: 2.5 };
    const to = { x: 0.7, y: 0.5, zoom: 4 };
    expect(poseBetween(from, to, 0)).toEqual(from);
    const there = poseBetween(from, to, 1);
    expect(there.x).toBeCloseTo(to.x, 6);
    expect(there.y).toBeCloseTo(to.y, 6);
    expect(there.zoom).toBeCloseTo(to.zoom, 6);
    let last = from;
    for (let step = 1; step <= 100; step += 1) {
      const now = poseBetween(from, to, step / 100);
      expect(Math.abs(now.x - last.x) * now.zoom).toBeLessThan(0.04);
      expect(Math.abs(now.zoom / last.zoom - 1)).toBeLessThan(0.03);
      last = now;
    }
  });

  it('goes towards one point of the picture when it comes closer, as a real camera does', () => {
    const [from, to] = [
      { x: 0.5, y: 0.5, zoom: 1 },
      { x: 0.7, y: 0.4, zoom: 4 },
    ];
    // The point that both have at the same place of the window.
    const point = (0.7 * 4 - 0.5) / (4 - 1);
    for (const share of [0.2, 0.5, 0.8]) {
      const { x, zoom } = poseBetween(from, to, share);
      expect((point - x) * zoom).toBeCloseTo(point - 0.5, 6);
    }
  });

  it('takes longer for a longer way, and is never in a hurry', () => {
    const sight = must(phones[1]);
    const lengths = shots.flatMap((from) =>
      shots.filter((to) => to !== from).map((to) => lengthOf(from, to, sight)),
    );
    for (const length of lengths.filter((each) => each > 0))
      expect(length).toBeGreaterThanOrEqual(480);
    expect(Math.max(...lengths)).toBeLessThanOrEqual(1400);
    const [near, far] = [must(shots[0]), must(shots.find(({ picture }) => picture === 'head'))];
    expect(lengthOf(near, near, sight)).toBe(0);
    expect(lengthOf(near, far, sight)).toBeGreaterThan(700);
  });

  it('begins and rests softly', () => {
    expect([soft(-1), soft(0), soft(0.5), soft(1), soft(2)]).toEqual([0, 0, 0.5, 1, 1]);
    expect(soft(0.05)).toBeLessThan(0.01);
  });
});

describe('the pictures of a glide (D-242)', () => {
  const sight = must(phones[1]);
  /** Each scene with all its shots, in the order that one reads them. */
  const scenes = Object.entries(take.scenes).map(([name, { opens, steps }]) => ({
    name,
    all: [...opens, ...steps.flatMap(({ rows, ...shot }) => [shot, ...(rows ?? [])])] as Shot[],
  }));
  const namesOf = (all: readonly Shot[]) =>
    Object.fromEntries(
      [...new Set(all.map(({ set }) => set))].map((set) => [
        set,
        [
          ...new Set([
            must(take.sets[set]).base,
            ...all.filter((shot) => shot.set === set).map(({ picture }) => picture),
          ]),
        ],
      ]),
    );
  /** From each shot to each other one, because who scrolls fast goes past some. */
  const glides = (all: readonly Shot[]) =>
    all.flatMap((from) =>
      all.map((to) => ({ from, to, layers: layersOf(take, namesOf(all), from, to, sight) })),
    );

  /** What one sees at a share of a glide: the nearest place that is there, and its nearest picture. */
  const seenAt = (layers: ReturnType<typeof layersOf>, share: number) => {
    const layer = must(
      [...layers].sort((a, b) => b.level - a.level).find(({ on }) => valueAt(on, share) > 0.99),
    );
    const pictures = [...layer.pictures].sort((a, b) => b.level - a.level);
    const there = must(pictures.find(({ on }) => valueAt(on, share) > 0.99));
    // Nothing else may lie over it, half gone or half there.
    const over = [
      ...pictures.filter(({ level, on }) => level > there.level && valueAt(on, share) > 0.01),
      ...layers.filter(({ level, on }) => level > layer.level && valueAt(on, share) > 0.01),
    ];
    return { set: layer.set, picture: there.name, over };
  };

  it.each(scenes)(
    'begin with just the one shot of $name and end with just the other',
    ({ all }) => {
      for (const { from, to, layers } of glides(all)) {
        expect(seenAt(layers, 0)).toEqual({ set: from.set, picture: from.picture, over: [] });
        expect(seenAt(layers, 1)).toEqual({ set: to.set, picture: to.picture, over: [] });
      }
    },
  );

  it.each(scenes)('begin where the last glide of $name ended', ({ all }) => {
    for (const { from, to, layers } of glides(all)) {
      const poseAt = (shot: Shot, last: boolean) =>
        must(must(layers.find(({ set }) => set === shot.set)).poses.at(last ? -1 : 0));
      for (const [seen, rest] of [
        [poseAt(from, false), poseOf(from.sees, sight)],
        [poseAt(to, true), poseOf(to.sees, sight)],
      ] as const) {
        expect(seen.x).toBeCloseTo(rest.x, 6);
        expect(seen.y).toBeCloseTo(rest.y, 6);
        expect(seen.zoom).toBeCloseTo(rest.zoom, 6);
      }
    }
  });

  it.each(scenes)('never let the page shine through a place of $name', ({ all }) => {
    for (const { from, to, layers } of glides(all).filter(
      (glide) => glide.from.set === glide.to.set,
    ))
      for (let share = 0; share <= 1; share += 0.05) {
        const { on, pictures } = must(layers.find(({ set }) => set === from.set));
        expect(valueAt(on, share)).toBe(1);
        const base = must(pictures.find(({ name }) => name === must(take.sets[to.set]).base));
        expect(valueAt(base.on, share)).toBe(1);
      }
  });

  it('let one place go before the other comes, so that one never sees both', () => {
    const all = scenes.flatMap((scene) => scene.all);
    for (const { from, to, layers } of glides(all).filter(
      (glide) => glide.from.set !== glide.to.set,
    ))
      for (let share = 0; share <= 1; share += 0.05) {
        const seen = (set: string) =>
          valueAt(must(layers.find((each) => each.set === set)).on, share);
        expect(Math.min(seen(from.set), seen(to.set))).toBeLessThan(0.17);
      }
  });

  it.each(scenes)('go on tracks of $name that only grow', ({ all }) => {
    for (const { layers } of glides(all))
      for (const { on, pictures } of layers)
        for (const { at } of [on, ...pictures.map((picture) => picture.on)]) {
          expect([at[0], at.at(-1)]).toEqual([0, 1]);
          for (let i = 1; i < at.length; i += 1)
            expect(must(at[i])).toBeGreaterThan(must(at[i - 1]));
        }
  });
});
