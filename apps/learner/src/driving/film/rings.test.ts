// A roundabout from near by (EP-024): its form from the map, the roads that lead
// to it, and the lane in which the car drives before it, in it and after it.
import { describe, expect, test } from '@jest/globals';
import { ringLaneWide, type Place, type Ring } from '@teoriproffs/simulator/route';

import { must } from '../../test/must';
import { noAnswers } from '../record/answers';
import { ringRoadOf } from '../route/map/trackOf';
import { follow, judged } from '../route/round';

import { armsOf, knownAround, onRound, rightIn, ringedOn, spotThrough } from './rings';
import { calmIn, shownOn, wayIn } from './way';

const { roads, ways, places, changes } = judged(follow(undefined), noAnswers);
const way = must(ways[0]);
const rings = places.filter((place): place is Ring => place.kind === 'ring');
const all = ringedOn(roads, ways, places);
const two = must(all.find(({ lanes }) => lanes === 2));

const away = (one: { x: number; y: number }, other: { x: number; y: number }) =>
  Math.hypot(one.x - other.x, one.y - other.y);

/** The same roundabouts, one of them with something else. */
const withRing = (ring: Ring, other: Partial<Ring>): readonly Place[] =>
  places.map((place) => (place === ring ? { ...ring, ...other } : place));

describe('TC-APP-468 a roundabout from near by', () => {
  test('has its form from the map, a line metre by metre against the clock', () => {
    expect(all.map(({ ring }) => ring)).toEqual(rings.filter(({ size }) => size !== 'small'));
    for (const { round } of all) {
      const { line, middle, radius } = round;
      expect(line.at(-1)).toEqual(line[0]);
      const steps = line.slice(1).map((spot, i) => away(spot, must(line[i])));
      expect(Math.max(...steps)).toBeLessThan(1.6);
      // Once around, and nowhere back.
      const turns = line.slice(1).map((spot, i) => {
        const before = must(line[i]);
        const [x, y] = [before.x - middle.x, before.y - middle.y];
        return (x * (spot.y - middle.y) - y * (spot.x - middle.x)) / radius ** 2;
      });
      expect(Math.min(...turns)).toBeGreaterThan(0);
      expect(turns.reduce((sum, turn) => sum + turn, 0)).toBeCloseTo(2 * Math.PI, 0);
    }
  });

  test('TC-APP-473 has the lanes that the map or the two in the car say, and none where nobody knows', () => {
    const lanesOf = (now: readonly Place[]) => ringedOn(roads, ways, now).map(({ lanes }) => lanes);
    expect(lanesOf(places)).toEqual([1, 1, 1, 2, undefined, undefined]);
    const { ring } = must(all[4]);
    const says = (lanes: 1 | 2) =>
      judged(follow(undefined), {
        ...noAnswers,
        rings: [{ ...roads.earthOf(ring.middle), lanes }],
      }).places;
    expect(lanesOf(says(2))).toEqual([1, 1, 1, 2, 2, undefined]);
    expect(lanesOf(says(1))).toEqual([1, 1, 1, 2, 1, undefined]);
  });

  test('is a piece of the way that never lies over the next one', () => {
    all.forEach((one, i) => {
      expect(one.from).toBeLessThan(one.ring.from);
      expect(one.to).toBeGreaterThanOrEqual(one.ring.to);
      expect(one.to).toBeLessThanOrEqual(all[i + 1]?.from ?? Infinity);
    });
    // No change of lanes lies over one either.
    const { laned, ringed } = shownOn(roads, ways, places, changes);
    for (const piece of laned) {
      for (const ring of ringed) {
        expect(piece.to <= ring.from || piece.from >= ring.to).toBe(true);
      }
    }
  });

  test('has the car in the lane that it took, and in the one that it came in from', () => {
    const { ring } = two;
    const { took } = ring;
    expect(took).toMatchObject({ lane: 'inner', came: 2, by: 'phone' });
    const [middle, near] = [(ring.from + ring.to) / 2, ring.from - 6];
    expect(rightIn(two, middle)).toBe(-ringLaneWide / 2);
    expect([rightIn(two, near), rightIn(two, ring.to + 6)]).toEqual([undefined, undefined]);
    // The left one of two lanes lies to the left of the line of its road.
    const calm = calmIn(roads, way, [two]);
    expect(calm.at(near)).toBeLessThan(-1.5);
    expect(knownAround(roads, way, two).at(0)).toMatchObject({ lane: 2, to: ring.from });
    const other = must(
      ringedOn(
        roads,
        ways,
        withRing(ring, { took: { ...must(took), lane: 'outer', came: 1, over: undefined } }),
      ).find(({ lanes }) => lanes === 2),
    );
    expect(rightIn(other, middle)).toBe(ringLaneWide / 2);
    expect(calmIn(roads, way, [other]).at(near)).toBeCloseTo(1.75);
  });

  test('has two lanes only on a part of it where the map says so, and the car in the lane that leads on', () => {
    const { ring } = two;
    const inside = way.steps.filter((step) => roads.roadOf(step).ring);
    const on = must(
      inside.find(
        (step) => away(roads.spot(roads.step(step).from), ring.middle) < two.round.radius + 3,
      ),
    );
    const points = must(roads.around(on));
    /** The same map, where the roundabout has one lane from the middle of their way through it to where they came in. */
    const mixed = Object.create(roads, {
      laneCount: {
        value: (step: number) => {
          const at = points.indexOf(roads.step(step).from);
          if (at < 0 || !roads.roadOf(step).ring) return roads.laneCount(step);
          return at < 4 ? 2 : 1;
        },
      },
    }) as typeof roads;
    const ends = (ring.from + ring.to) / 2;
    const ringed = (lane: 'inner' | 'outer', other: Partial<Ring> = {}) =>
      must(
        ringedOn(
          mixed,
          ways,
          withRing(ring, { took: { ...must(ring.took), lane }, outerEnds: ends, ...other }),
        ).find((one) => one.ring.from === ring.from),
      );
    const { round, parts, lanes } = ringed('inner');
    expect(lanes).toBe(2);
    expect(parts).toHaveLength(round.line.length - 1);
    expect(new Set(parts)).toEqual(new Set([1, 2]));
    const { narrow } = ringRoadOf(mixed, way, ringed('inner'));
    expect(narrow).toHaveLength(1);
    const [[from, to] = [0, 0]] = narrow;
    expect(to - from).toBe(must(parts).filter((count) => count === 1).length);
    // The inner lane leads all the way around, and whoever is in the outer one goes over to it before that ends.
    const [inner, outer] = [ringed('inner'), ringed('outer')];
    for (const along of [ring.from + 1, ends, ring.to - 1]) {
      expect(rightIn(inner, along)).toBe(-ringLaneWide / 2);
    }
    expect(rightIn(outer, ring.from)).toBeCloseTo(ringLaneWide / 2, 1);
    expect(rightIn(outer, ends)).toBeCloseTo(-ringLaneWide / 2);
    expect(rightIn(outer, ring.to - 1)).toBeCloseTo(-ringLaneWide / 2);
    // On a way with only one lane the car is in the inner one too, and what they say holds for all of it.
    const single = must(
      ringedOn(mixed, ways, withRing(ring, { size: 'oneLane', took: undefined })).find(
        (one) => one.ring.from === ring.from,
      ),
    );
    expect(rightIn(single, ends)).toBe(-ringLaneWide / 2);
    expect(ringed('inner', { knownBy: 'them' }).parts).toBeUndefined();
  });

  test('keeps the car in the middle of the road around it with one lane, and where the map does not know', () => {
    for (const one of all.filter(({ lanes }) => lanes !== 2)) {
      const middle = (one.ring.from + one.ring.to) / 2;
      expect(rightIn(one, middle)).toBe(0);
    }
  });

  test('has the way of the car on its line, and the film as far from its middle as the lane is', () => {
    const { ring, round } = two;
    for (let along = ring.from + 1; along < ring.to - 1; along += 3) {
      const spot = spotThrough(roads, way, two, along);
      expect(away(spot, onRound(round, spot))).toBeLessThan(0.1);
    }
    const { aside, line } = wayIn(roads, way, [two]);
    const inside = aside.filter(
      (_, i) =>
        away({ x: must(line[2 * i]), y: must(line[2 * i + 1]) }, round.middle) < round.radius + 0.5,
    );
    expect(inside.length).toBeGreaterThan(5);
    for (const right of inside) expect(right).toBeLessThan(0);
  });

  test('has the other roads that meet it, from it and outwards, and not the ones that the car took', () => {
    for (const one of all) {
      const arms = armsOf(roads, way, one);
      for (const { line, leaves, comes } of arms) {
        expect(leaves || comes).toBe(true);
        const [first, last] = [must(line[0]), must(line.at(-1))];
        expect(Math.abs(away(first, one.round.middle) - one.round.radius)).toBeLessThan(6);
        expect(away(last, one.round.middle)).toBeGreaterThan(one.round.radius);
      }
    }
    expect(armsOf(roads, way, two).length).toBeGreaterThan(1);
  });

  test('has none where the map has only a point', () => {
    const small = withRing(two.ring, { size: 'small' });
    expect(ringedOn(roads, ways, small)).toHaveLength(all.length - 1);
  });
});
