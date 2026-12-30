// The asphalt with its lanes that the map shows from near by (EP-024).
import { describe, expect, test } from '@jest/globals';

import { Track as Way } from '../../../simulator/world/round/track';
import { must } from '../../../test/must';
import { noAnswers } from '../../record/answers';
import { follow, judged } from '../round';

import { stripOfLanes, stripsOfRing, stripsOfSlip, type Strip } from './strips';
import { wideBends } from './tour';
import type { RoadPiece } from './track';
import { trackOf } from './trackOf';

const track = trackOf(judged(follow(undefined), noAnswers), 'example');
const way = new Way(track.ways, wideBends);
const ring = must(track.rings.find(({ lanes }) => lanes === 2));

describe('TC-APP-468 the asphalt of a roundabout', () => {
  const strips = stripsOfRing(ring, way);
  const around = must(strips.at(-1));

  test('is as wide as its two lanes, and goes all the way around', () => {
    for (const { edge, wide, lanes, much } of around.corners) {
      expect([edge, wide, lanes, much]).toEqual([4.5, 9, 2, 1]);
    }
    const [first, last] = [must(around.corners[0]), must(around.corners.at(-1))];
    expect(Math.hypot(first.x - last.x, first.y - last.y)).toBeLessThan(0.01);
  });

  test('loses its outer lane where that leads out, and gets it back before the next road that leads in', () => {
    const last = ring.line.length / 2 - 1;
    const aroundWith = (narrow: typeof ring.narrow) =>
      must(stripsOfRing({ ...ring, narrow }, way).at(-1)).corners;
    const corners = aroundWith([[20, 60]]);
    const at = (metre: number) => must(corners[metre / 2]);
    const [whole, half] = [
      { lanes: 2, edge: 4.5, wide: 9 },
      { lanes: 1, edge: 0, wide: 4.5 },
    ];
    for (const metre of [10, 20, 60, 70]) expect(at(metre)).toMatchObject(whole);
    for (const metre of [34, 40, 46]) expect(at(metre)).toMatchObject(half);
    // The lane becomes narrower bit by bit, and the island stays as it is.
    expect(at(26).lanes).toBeCloseTo(1.5);
    for (const { edge, wide } of corners) expect(edge - wide).toBeCloseTo(-4.5);
    // The narrow part can go on over the place where the line begins.
    const over = aroundWith([[last - 20, last + 20]]);
    for (const corner of [over[0], over.at(-1)]) expect(corner).toMatchObject(half);
    expect(over[Math.floor(over.length / 2)]).toMatchObject(whole);
  });

  test('has a line all around its island, and none over the roads that meet it', () => {
    expect(around.lines.every(([, left]) => left === 1)).toBe(true);
    const seen = around.lines.filter(([right]) => right === 1).length;
    expect(seen).toBeGreaterThan(5);
    expect(seen).toBeLessThan(around.lines.length);
  });

  test('has each road that meets it, which goes softly over into the street of the map', () => {
    const roads = strips.slice(0, ring.arms.length);
    expect(roads).toHaveLength(ring.arms.length);
    for (const { corners } of roads) {
      expect(must(corners[0]).much).toBe(1);
      expect(must(corners.at(-1)).much).toBeLessThan(0.1);
    }
  });

  test('has the road of the car, with its lanes on the way in', () => {
    const own = strips.slice(ring.arms.length, -1);
    expect(own).toHaveLength(ring.own.length);
    expect(own.some(({ corners }) => corners.some(({ lanes }) => lanes === 2))).toBe(true);
  });
});

describe('TC-APP-460 the asphalt of a road with lanes', () => {
  test('has its lanes beside each other, and fades at its two ends', () => {
    const road = must(track.lanes[0]);
    const { corners, lines } = stripOfLanes(road, way);
    for (const { lanes, wide } of corners) expect([lanes, wide]).toEqual([road.count, 3.5 * lanes]);
    expect(must(corners[0]).much).toBe(0);
    expect(must(corners.at(-1)).much).toBe(0);
    expect(must(corners[Math.floor(corners.length / 2)]).much).toBe(1);
    expect(lines.every(([right, left]) => right === 1 && left === 1)).toBe(true);
  });
});

describe('TC-APP-475 the asphalt of a slip road', () => {
  const slip = must(track.slips.find(({ joins, goesOn }) => !joins && !goesOn));
  const strips = stripsOfSlip(slip, way);
  const [great, beside] = [strips.slice(0, -1), must(strips.at(-1))];
  /** The corners of the lane, with whether the car can go over between it and the great road. */
  const lane = beside.corners.map((corner, i) => ({
    ...corner,
    isOpen: must(slip.lane[i])[3] === 1,
    lines: must(beside.lines[i]),
  }));

  test('has the great road with its lanes, and one lane beside it that begins as a wedge', () => {
    for (const { corners } of great) {
      for (const { lanes, wide } of corners) expect(wide).toBeCloseTo(3.5 * lanes);
    }
    expect(lane.every(({ lanes }) => lanes === 1)).toBe(true);
    // It gets its width bit by bit, and the slip road that it leads to is wider.
    expect(must(lane[0]).wide).toBeLessThan(0.1);
    expect(must(lane[Math.floor(lane.length / 2)]).wide).toBeCloseTo(3.5);
    expect(must(lane.at(-1)).wide).toBeCloseTo(4.5, 1);
  });

  test('has a broken line between that lane and the road, and a whole one on its other side', () => {
    const open = lane.filter(({ isOpen }) => isOpen);
    expect(open.length).toBeGreaterThan(20);
    expect(open.length).toBeLessThan(lane.length);
    for (const { isOpen, lines } of lane) {
      const [right, left] = lines;
      expect(right).toBe(1);
      if (isOpen) expect(left).toBe(-1);
      else expect(left).toBeGreaterThanOrEqual(0);
    }
    // The road has no line of its own there, but it has one before the lane begins and after the two have parted.
    const rights = great.flatMap(({ lines }) => lines.map(([right]) => right));
    expect(rights.filter((right) => right === 0).length).toBeGreaterThan(20);
    expect([rights[0], rights.at(-1)]).toEqual([1, 1]);
  });

  test('goes softly over into the streets of the map, and so does a lane that goes on', () => {
    const ends = [must(great[0]).corners[0], must(great.at(-1)).corners.at(-1), lane.at(-1)];
    for (const end of ends) expect(must(end).much).toBeLessThan(0.01);
    expect(must(lane[0]).much).toBe(1);
    const goesOn = must(track.slips.find((one) => one.joins && one.goesOn));
    const last = must(must(stripsOfSlip(goesOn, way).at(-1)).corners.at(-1));
    expect(last.wide).toBeCloseTo(3.5);
    expect(last.much).toBeLessThan(0.1);
  });

  describe('where the great road changes', () => {
    const { begins: from, to } = slip;
    const [first, middle, last] = [1, 2, 3].map((part) => from + (part * (to - from)) / 4);
    const pieces = (...own: RoadPiece[]) => stripsOfSlip({ ...slip, own }, way).slice(0, -1);
    const three = { edge: 7, wide: 10.5, count: 3 };
    const two = { edge: 3.5, wide: 7, count: 2 };
    const lanesOf = ({ corners }: Strip) => [must(corners[0]).lanes, must(corners.at(-1)).lanes];

    test('gets a lane more or one less as over a wedge, and the others go straight on', () => {
      const [more, less] = pieces(
        { ...three, from, to: must(middle) },
        { ...two, from: must(middle), to },
      );
      expect([must(more), must(less)].map(lanesOf)).toEqual([
        [3, 2],
        [2, 2],
      ]);
      // The left edge goes on, so the lanes are measured from there.
      expect(must(more).from).toBe('left');
      for (const { edge, wide, lanes } of must(more).corners) {
        expect(wide).toBeCloseTo(3.5 * lanes);
        expect(edge - wide).toBeCloseTo(-3.5);
      }
    });

    test('gets a lane and loses it again', () => {
      const all = pieces(
        { ...two, from, to: must(first) },
        { ...three, from: must(first), to: must(last) },
        { ...two, from: must(last), to },
      );
      expect(all.map(lanesOf)).toEqual([
        [2, 2],
        [2, 3],
        [3, 2],
        [2, 2],
      ]);
    });

    test('moves to the side without a step where its line does', () => {
      const [one, other] = pieces(
        { ...two, from, to: must(middle) },
        { ...two, edge: 1.75, from: must(middle), to },
      );
      const edges = [must(one), must(other)].flatMap(({ corners }) =>
        corners.map(({ edge }) => edge),
      );
      expect([edges[0], edges.at(-1)]).toEqual([3.5, 1.75]);
      const steps = edges.slice(1).map((edge, i) => Math.abs(edge - must(edges[i])));
      expect(Math.max(...steps)).toBeLessThan(0.3);
    });
  });
});
