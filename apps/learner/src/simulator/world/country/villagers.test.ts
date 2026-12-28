// Those who walk beside the road through the village (SWR-APP-513).
import { describe, expect, it } from '@jest/globals';
import { countryRoad, village, type WalkerNow } from '@teoriproffs/simulator';

import { villagers, villagersAt } from './villagers';

const road = countryRoad();
const { line, asphalt } = road;
/** Longer than anybody drives there, in seconds. */
const minutes = Array.from({ length: 600 }, (_, index) => index / 2);
const nobodyNear = -1000;

/** Where somebody is along the road, and how far to the left of the learner's lane, in metres. */
function beside({ x, y }: WalkerNow): { readonly s: number; readonly d: number } {
  let [s, least] = [0, Infinity];
  for (let at = village.from - 100; at < village.to + 100; at += 1) {
    const there = line.at(at, 0);
    const away = Math.hypot(there.x - x, there.y - y);
    if (away < least) [s, least] = [at, away];
  }
  const { x: from, y: up, angle } = line.at(s, 0);
  return { s, d: (y - up) * Math.cos(angle) - (x - from) * Math.sin(angle) };
}

describe.each(['village', 'outOfVillage'] as const)('the people in the drive %s', (event) => {
  const at = (seconds: number, car: number): WalkerNow[] => villagersAt(event, road, seconds, car);

  it('TC-APP-399 walk beside the road, and never on it or through each other', () => {
    expect(villagers[event].length).toBeGreaterThan(4);
    const [through] = asphalt;
    if (through === undefined) throw new Error('The road has no asphalt.');
    for (const seconds of minutes) {
      const all = at(seconds, nobodyNear);
      expect(all).toHaveLength(villagers[event].length);
      if (seconds % 10 === 0) {
        for (const one of all) {
          const { s, d } = beside(one);
          expect(s).toBeGreaterThan(village.from);
          expect(s).toBeLessThan(village.to);
          expect(d > through.left(s) + 1 || d < through.right(s) - 1).toBe(true);
        }
      }
      all.forEach(({ x, y }, index) => {
        for (const other of all.slice(index + 1)) {
          expect(Math.hypot(other.x - x, other.y - y)).toBeGreaterThan(0.55);
        }
      });
    }
  });

  it('TC-APP-399 go forward, as far as their feet take them', () => {
    const [first, then] = [at(3, nobodyNear), at(4, nobodyNear)];
    first.forEach(({ x, y, angle, speed, at: walked }, index) => {
      const next = then[index];
      if (next === undefined) throw new Error('Somebody has gone.');
      expect(next.at - walked).toBeCloseTo(speed, 3);
      expect(next.x - x).toBeCloseTo(speed * Math.cos(angle), 1);
      expect(next.y - y).toBeCloseTo(speed * Math.sin(angle), 1);
    });
  });

  it('TC-APP-399 turn the head to a car that is near, on the side of the road', () => {
    for (const [index, one] of at(0, nobodyNear).entries()) {
      expect(one.head).toBeCloseTo(0, 6);
      const { s, d } = beside(one);
      const head = at(0, s)[index]?.head ?? 0;
      expect(Math.abs(head)).toBeGreaterThan(0.4);
      // Turned as far, the eyes look more towards the road than the body does.
      const { angle } = line.at(s, 0);
      const across = (way: number): number => Math.sin(way - angle) * (d > 0 ? -1 : 1);
      expect(across(one.angle + head)).toBeGreaterThan(across(one.angle) + 0.3);
    }
  });
});
