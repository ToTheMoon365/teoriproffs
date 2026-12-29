import { describe, expect, it } from '@jest/globals';

import { must } from '../../test/must';

import {
  layersOf,
  poseBetween,
  poseOf,
  soft,
  tall,
  valueAt,
  type Sight,
  type Turn,
} from './camera';
import type { Shot } from './take';
import { takeOf } from './takes';

const take = must(takeOf('se-b-lesson-controls'));
const shots = Object.values(take.scenes).flatMap(({ opens, steps }) => [
  ...opens,
  ...steps.flatMap(({ rows, ...shot }) => [shot, ...(rows ?? [])]),
]);
/** A small phone, a common one, and a large one, each with its bar and the picture at its top. */
const phones: readonly Sight[] = [
  { width: 360, height: 301, top: 72, foot: 262 },
  { width: 393, height: 400, top: 84, foot: 348 },
  { width: 430, height: 438, top: 107, foot: 381 },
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

  it('draws back a little on its way past something to something as close', () => {
    const from = { x: 0.3, y: 0.4, zoom: 2.5 };
    expect(poseBetween(from, { ...from, x: 0.7 }, 0.5).zoom).toBeLessThan(2.5);
  });

  it('begins and rests softly', () => {
    expect([soft(-1), soft(0), soft(0.5), soft(1), soft(2)]).toEqual([0, 0, 0.5, 1, 1]);
    expect(soft(0.05)).toBeLessThan(0.01);
  });
});

describe('the pictures along the scroll (D-242)', () => {
  const sight = must(phones[1]);
  /** One scene after the other, with a turn of 120 dp every 400 dp. */
  const scenes = Object.entries(take.scenes).map(([name, { opens, steps }]) => {
    const [first, ...more] = opens;
    const all: Shot[] = [...more, ...steps.flatMap(({ rows, ...shot }) => [shot, ...(rows ?? [])])];
    const turns: Turn[] = all.map((shot, i) => ({
      shot,
      from: 400 * (i + 1) - 60,
      to: 400 * (i + 1) + 60,
    }));
    return {
      name,
      first,
      turns,
      layers: layersOf(take, first, turns, 400 * (all.length + 1), sight),
    };
  });

  /** What one sees at a place of the scroll: the nearest place that is there, and its nearest picture. */
  const seenAt = (layers: ReturnType<typeof layersOf>, place: number) => {
    const layer = must(
      [...layers].sort((a, b) => b.level - a.level).find(({ on }) => valueAt(on, place) > 0.99),
    );
    const isWhole = (picture: string) =>
      take.sets[layer.set]?.pictures[picture]?.frame === undefined;
    const pictures = [...layer.pictures].sort((a, b) => b.level - a.level);
    const there = must(pictures.find(({ on }) => valueAt(on, place) > 0.99));
    // Nothing else may lie over it, half gone or half there.
    const over = pictures.filter(
      ({ level, on, name }) =>
        level > there.level && valueAt(on, place) > 0.01 && (isWhole(name) || !isWhole(there.name)),
    );
    const others = layers.filter(
      ({ level, on }) => level > layer.level && valueAt(on, place) > 0.01,
    );
    return { set: layer.set, picture: there.name, over: [...over, ...others] };
  };

  it.each(scenes)(
    'show the right one while one reads each step of $name',
    ({ first, turns, layers }) => {
      const rests = [
        { shot: first, place: 100 },
        ...turns.map(({ shot, to }) => ({ shot, place: to + 100 })),
      ];
      for (const { shot, place } of rests) {
        const { set, picture, over } = seenAt(layers, place);
        expect({ set, picture }).toEqual({ set: shot.set, picture: shot.picture });
        expect(over).toEqual([]);
      }
    },
  );

  it.each(scenes)('follow the scroll of $name on tracks that only grow', ({ layers }) => {
    for (const { on, camera, pictures } of layers)
      for (const { at } of [on, camera, ...pictures.map((picture) => picture.on)]) {
        expect(at.length).toBeGreaterThan(1);
        for (let i = 1; i < at.length; i += 1) expect(must(at[i])).toBeGreaterThan(must(at[i - 1]));
      }
  });

  it('let the camera stand still for who has asked for less motion', () => {
    const { first, turns } = must(scenes[0]);
    const layers = layersOf(take, first, turns, 9000, sight, true);
    const { poses } = must(layers[0]).camera;
    const zooms = new Set(poses.map(({ zoom }) => zoom));
    const moving = layersOf(take, first, turns, 9000, sight);
    expect(zooms.size).toBeLessThan(
      new Set(must(moving[0]).camera.poses.map(({ zoom }) => zoom)).size,
    );
  });
});
