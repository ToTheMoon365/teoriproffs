import { describe, expect, it } from 'vitest';

import {
  exit,
  laneAt,
  laneWide,
  motorway,
  motorwayEvents,
  offRoad,
  startIn,
  type Lane,
} from '../src/index.ts';
import { must } from './must.ts';

const road = motorway();
const lanes: readonly Lane[] = Object.values(road.lanes).flat();
const along = (from: number, to: number, step = 5): number[] =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, index) => from + index * step);

describe('TC-APP-335 the motorway (SWR-APP-441)', () => {
  it('has asphalt under every lane for a lorry, but where a lane beside it opens or ends', () => {
    for (const { id, from, to, middle } of lanes) {
      const [opens, ends] = [id === 'off' ? 60 : 1, id === 'on' ? 70 : 1];
      for (const s of along(from + opens, to - ends)) {
        expect(offRoad(road, s, middle(s) - 1.25)).toBeLessThan(0);
        expect(offRoad(road, s, middle(s) + 1.25)).toBeLessThan(0);
      }
    }
  });

  it('lets one change lanes only where both lanes are there, side by side', () => {
    for (const lane of lanes) {
      for (const [side, { to, from, until }] of Object.entries(lane.beside)) {
        for (const s of along(from, until)) {
          expect(laneAt(road, lane.id, s)).toBe(lane);
          const other = must(laneAt(road, to, s));
          const aside = other.middle(s) - lane.middle(s);
          // Where the lane of the exit has just begun, its middle is nearer.
          expect(Math.abs(aside)).toBeLessThan(laneWide + 0.05);
          expect(Math.sign(aside)).toBe(side === 'left' ? 1 : -1);
        }
      }
    }
  });

  it('has a long lane on to it, a short one and an exit, as in Sweden', () => {
    const on = must(road.lanes.on);
    const metres = on.map(({ beside, to }) => to - must(beside.left).from);
    expect(must(metres[0])).toBeGreaterThan(300);
    expect(must(metres[1])).toBeLessThan(must(metres[0]) * 0.6);
    expect(exit.leaves - exit.from).toBeGreaterThan(120);
  });

  it('has 110 on it and 60 in the exit, with signs that say so beside the road (9 kap. 1 §)', () => {
    expect(road.limit('right', 1000)).toBe(110);
    expect(road.limit('off', exit.leaves)).toBe(110);
    expect(road.limit('off', exit.to)).toBe(60);
    const speeds = road.posts.filter(({ code }) => code === 'C31');
    expect(speeds.map(({ says }) => says)).toEqual([110, 110, 60]);
    for (const { s, d } of road.posts) expect(offRoad(road, s, d)).toBeGreaterThan(0.3);
  });

  it('has lines between the lanes as the regulation says (TSFS 2010:171, 2 kap.)', () => {
    const broken = road.stripes.filter(({ pieces }) => pieces !== undefined);
    // Pieces of 3 metres with 9 metres between them.
    for (const { pieces } of broken) expect(pieces).toEqual([3, 12]);
    const beside = broken.filter(({ points }) => must(points[0])[1] < 0);
    const between = broken.filter(({ points }) => must(points[0])[1] > 0);
    // Beside the lanes on to the motorway and off it the line is twice as wide.
    expect(beside).toHaveLength(3);
    for (const { wide } of beside) expect(wide).toBe(2 * must(between[0]).wide);
  });

  it('begins every drive in a lane that is there', () => {
    for (const event of motorwayEvents) {
      const { lane, s } = startIn(event);
      expect(laneAt(road, lane, s)).toBeDefined();
    }
  });

  it('is the same road each time, so that its picture is built once', () => {
    expect(motorway()).toBe(road);
  });
});
