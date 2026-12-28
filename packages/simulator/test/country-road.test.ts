import { describe, expect, it } from 'vitest';

import {
  cornerOf,
  cornerRadius,
  countryEvents,
  countryLimits,
  countryRoad,
  laneAt,
  laneWide,
  layBy,
  offRoad,
  railsPlaces,
  railways,
  sharpBend,
  sideRoads,
  startIn,
  stretchesOf,
  village,
  wild,
  type Lane,
} from '../src/index.ts';
import { must } from './must.ts';

const road = countryRoad();
const lanes: readonly Lane[] = Object.values(road.lanes).flat();
const along = (from: number, to: number, step = 5): number[] =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, index) => from + index * step);
const signs = (code: string) => road.posts.filter((post) => post.code === code);
const at = (code: string): number => must(signs(code)[0]).s;

describe('TC-APP-373 the country road', () => {
  it('has asphalt under every lane, also for a lorry and for those who drive at the edge', () => {
    for (const { id, middle } of lanes) {
      const half = id === 'edge' ? 1 : 1.25;
      // The lay-by is only there where it is as wide as a car.
      const [from, to] = id === 'aside' ? [layBy.into, layBy.stops] : [1, road.line.length - 1];
      for (const s of along(from, to)) {
        expect(offRoad(road, s, middle(s) - half)).toBeLessThan(0);
        expect(offRoad(road, s, middle(s) + half)).toBeLessThan(0);
      }
    }
  });

  it('has a lay-by with its sign, where one can drive aside and let a queue past', () => {
    const lane = (id: 'edge' | 'aside', s: number) => must(laneAt(road, id, s));
    const [edge, aside] = [lane('edge', layBy.stops), lane('aside', layBy.stops)];
    expect(edge.beside.right?.to).toBe('aside');
    expect(aside.beside.left?.to).toBe('edge');
    // Whoever stands there leaves the whole lane of the road free.
    expect(aside.middle(layBy.stops) + 1).toBeLessThan(-2.575 + 0.05);
    const { s, d } = must(signs('E19')[0]);
    expect(s).toBeGreaterThan(layBy.from);
    expect(s).toBeLessThan(layBy.into);
    expect(offRoad(road, s, d)).toBeGreaterThan(0.3);
    for (const out of [layBy.from - 1, layBy.to + 1]) {
      expect(offRoad(road, out, -2.575 - 0.1)).toBeGreaterThan(0);
    }
  });

  it('has one lane in each direction, and the way past somebody goes over that of the others', () => {
    const [left, right, towards] = (['left', 'right', 'towards'] as const).map((id) =>
      must(laneAt(road, id, 1200)).middle(1200),
    );
    expect(left).toBe(towards);
    expect(must(left) - must(right)).toBe(laneWide);
    expect(must(laneAt(road, 'towards', 1200)).towards).toBe(true);
  });

  it('has a whole line where nobody may overtake, and a line that warns of it before that (TSFS 2010:171, 2 kap. 3, 8 and 14 §§)', () => {
    const { whole = [] } = must(must(laneAt(road, 'right', 1200)).beside.left);
    const isWhole = (s: number): boolean => whole.some(([from, to]) => s >= from && s <= to);
    const places = [sharpBend.from, sharpBend.to, railways.barriers.at, railways.open.at];
    for (const s of [...places, village.from, village.to])
      expect([s, isWhole(s)]).toEqual([s, true]);
    // The straight stretch where one can drive past somebody has none.
    for (const s of along(sharpBend.to + 60, 1600)) expect(isWhole(s)).toBe(false);
    const pieces = new Set(road.stripes.map((stripe) => stripe.pieces?.join('+') ?? 'whole'));
    expect(pieces).toEqual(new Set(['3+12', '9+12', '1+3', 'whole']));
  });

  it('has 80 on it and 50 in the village, with signs that say so', () => {
    expect(countryLimits).toEqual({ road: 80, village: 50 });
    expect(road.limit('right', village.from - 1)).toBe(80);
    expect(road.limit('right', village.from)).toBe(50);
    expect(road.limit('right', village.to - 1)).toBe(50);
    expect(road.limit('right', village.to + 1)).toBe(80);
    expect(signs('C31').map(({ s, says }) => [Math.round(s), says])).toEqual([
      [60, 80],
      [village.from, 50],
      [village.to, 80],
    ]);
    // The signs of the village itself stand where the new speed begins.
    expect([at('E5'), at('E6')]).toEqual([village.from, village.to]);
  });

  it('warns of the bend, of each railway and of the animals long before them', () => {
    expect(sharpBend.from - at('A1')).toBeGreaterThanOrEqual(150);
    expect(railways.barriers.at - at('A35')).toBeGreaterThanOrEqual(150);
    expect(railways.open.at - at('A36')).toBeGreaterThanOrEqual(150);
    expect(wild.at - at('A19')).toBeGreaterThanOrEqual(150);
    // Three boards count down to each railway, and a cross stands before its rails.
    for (const count of ['A38-3', 'A38-2', 'A38-1']) expect(signs(count)).toHaveLength(2);
    expect(signs('A39').map(({ s }) => s)).toEqual(
      [railways.barriers, railways.open].map((one) => one.at - railsPlaces.signal),
    );
    // The line comes before the signal, and that before the barrier.
    expect(railsPlaces.line).toBeGreaterThan(railsPlaces.signal);
    expect(railsPlaces.signal).toBeGreaterThan(railsPlaces.barrier);
    for (const { s, d } of road.posts) expect(offRoad(road, s, d)).toBeGreaterThan(0.3);
  });

  it('is bent as much as its sign says, and no more anywhere else', () => {
    const turn = (s: number): number =>
      Math.abs(road.line.at(s + 5, 0).angle - road.line.at(s - 5, 0).angle) / 10;
    const middle = (sharpBend.from + sharpBend.to) / 2;
    expect(1 / turn(middle)).toBeCloseTo(sharpBend.radius, 0);
    for (const s of along(20, road.line.length - 20, 10)) {
      if (s > sharpBend.from && s < sharpBend.to) continue;
      expect(turn(s)).toBeLessThan(1 / 400);
    }
  });

  it('is never slower for those who know it than the road asks for', () => {
    for (const s of along(0, road.line.length, 10)) {
      for (const pace of [must(road.pace).along(s), must(road.pace).towards(s)]) {
        expect(pace * 3.6).toBeGreaterThan(44);
        expect(pace * 3.6).toBeLessThanOrEqual(80.01);
      }
    }
  });

  it('has a side road where somebody turns off, and strips that cover all of it', () => {
    for (const { at: s, side } of Object.values(sideRoads)) {
      const d = side === 'right' ? -20 : 23;
      expect(offRoad(road, s, d)).toBeLessThan(0);
      expect(offRoad(road, s + 12, d)).toBeGreaterThan(0);
    }
    const stretches = stretchesOf(road);
    let from = 0;
    for (const strips of stretches) {
      expect(must(strips[0]).from).toBe(from);
      from = must(strips[0]).to;
    }
    expect(from).toBe(road.line.length);
  });

  it('has round corners at each side road, so that a car can turn there', () => {
    for (const one of Object.values(sideRoads)) {
      const sign = one.side === 'right' ? -1 : 1;
      const edge = one.side === 'right' ? -2.575 : 6.225;
      const off = (beside: number, out: number): number =>
        offRoad(road, one.at + beside, edge + sign * out);
      for (const way of [-1, 1]) {
        for (const [beside, out] of cornerOf(one).slice(1)) {
          // On its edge one is on neither side of it.
          expect(off(way * beside, out)).toBeCloseTo(0, 5);
          expect(off(way * (beside - 0.2), out)).toBeLessThan(0);
          expect(off(way * (beside + 0.2), out)).toBeGreaterThan(0);
        }
        // At the road it is widest, and farther out only as wide as it is itself.
        expect(off(way * (one.half + 6), 0.02)).toBeLessThan(0);
        expect(off(way * (one.half + 0.5), cornerRadius + 3)).toBeCloseTo(0.5, 5);
      }
      expect(off(0, one.long + 2)).toBeCloseTo(2, 5);
    }
  });

  it('begins every drive in a lane that is there, before what it is about', () => {
    for (const event of countryEvents) {
      const { lane, s, kmh } = startIn(event);
      expect(laneAt(road, lane, s)).toBeDefined();
      expect(kmh).toBeLessThanOrEqual(road.limit(lane, s));
    }
  });

  it('is the same road each time, so that its picture is built once', () => {
    expect(countryRoad()).toBe(road);
  });
});
