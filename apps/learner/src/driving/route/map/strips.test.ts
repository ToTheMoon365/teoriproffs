// The asphalt with its lanes that the map shows from near by (EP-024).
import { describe, expect, test } from '@jest/globals';

import { Track as Way } from '../../../simulator/world/round/track';
import { must } from '../../../test/must';
import { noAnswers } from '../../record/answers';
import { follow, judged } from '../round';

import { stripOfLanes, stripsOfRing } from './strips';
import { wideBends } from './tour';
import { trackOf } from './trackOf';

const track = trackOf(judged(follow(undefined), noAnswers), 'example');
const way = new Way(track.ways, wideBends);
const ring = must(track.rings.find(({ lanes }) => lanes === 2));

describe('TC-APP-468 the asphalt of a roundabout', () => {
  const strips = stripsOfRing(ring, way);
  const around = must(strips.at(-1));

  test('is as wide as its two lanes, and goes all the way around', () => {
    expect(around.count).toBe(2);
    for (const { edge, wide, much } of around.corners) {
      expect([edge, wide, much]).toEqual([4.5, 9, 1]);
    }
    const [first, last] = [must(around.corners[0]), must(around.corners.at(-1))];
    expect(Math.hypot(first.x - last.x, first.y - last.y)).toBeLessThan(0.01);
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
    expect(own.some(({ count }) => count === 2)).toBe(true);
  });
});

describe('TC-APP-460 the asphalt of a road with lanes', () => {
  test('has its lanes beside each other, and fades at its two ends', () => {
    const road = must(track.lanes[0]);
    const { corners, count, lines } = stripOfLanes(road, way);
    expect(count).toBe(road.count);
    expect(must(corners[0]).much).toBe(0);
    expect(must(corners.at(-1)).much).toBe(0);
    expect(must(corners[Math.floor(corners.length / 2)]).much).toBe(1);
    expect(lines.every(([right, left]) => right === 1 && left === 1)).toBe(true);
  });
});
