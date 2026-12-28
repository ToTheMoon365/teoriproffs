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

describe('TC-APP-335 the motorway (SWR-APP-453)', () => {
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
    // On the motorway it stands on both sides.
    expect(speeds.map(({ says }) => says)).toEqual([110, 110, 110, 110, 60]);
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

describe('TC-APP-400 the signs of the motorway (SWR-APP-515)', () => {
  const posts = [...road.posts].sort((one, other) => one.s - other.s);
  const named = ({ code, says }: (typeof posts)[number]): string =>
    says === undefined ? code : `${code} ${String(says)}`;
  /** How far beside the asphalt the nearest edge of a sign is, and the other one. */
  const edgesOf = ({ s, d, wide }: (typeof posts)[number]): number[] =>
    [d - wide / 2, d + wide / 2].map((edge) => offRoad(road, s, edge)).sort((a, b) => a - b);
  const [slip, shortSlip] = [must(lanes.find(({ id }) => id === 'on')), must(road.lanes.on?.[1])];

  it('stand in the order in which one meets them', () => {
    expect(posts.map(named)).toEqual([
      // Where the slip road begins, before it joins, and after it.
      ...['E1', 'F19', 'F4 1000', 'C31 110', 'C31 110', 'E1', 'F13'],
      // The way off, and the slip road after it.
      ...['F4 500', 'X4', 'C31 60', 'F7', 'E2'],
      ...['E1', 'F19', 'C31 110', 'C31 110', 'E1'],
    ]);
  });

  it('stand as far from what they tell of as the regulation says (TSFS 2019:74)', () => {
    for (const { s, says } of posts.filter(({ code }) => code === 'F4')) {
      expect(exit.leaves - s).toBe(says);
    }
    for (const lane of [slip, shortSlip]) {
      const { s: tells } = must(posts.find(({ code, s }) => code === 'F19' && s > lane.from - 10));
      expect(must(lane.beside.left).from - tells).toBeGreaterThanOrEqual(200);
      const after = posts.filter(({ s }) => s > lane.to && s <= lane.to + 100).map(named);
      expect(after).toEqual(expect.arrayContaining(['C31 110', 'C31 110', 'E1']));
    }
  });

  it('stand beside the road and as high as it says', () => {
    for (const post of posts) {
      const [near = 0, far = 0] = edgesOf(post);
      expect(near).toBeGreaterThanOrEqual(post.code.startsWith('F') ? 2.99 : 0.3);
      expect(near).toBeLessThanOrEqual(post.code.startsWith('F') ? 6 : 4);
      expect(far).toBeGreaterThan(near - 0.01);
      const [least, most] = post.code === 'X4' ? [0, 1] : [1, 2];
      expect(post.low).toBeGreaterThanOrEqual(least);
      expect(post.low).toBeLessThanOrEqual(most);
    }
  });

  it('hide none of the others from somebody in the right lane', () => {
    /** How high the eyes are, in metres, how high the tallest sign is for its width, and how high the lowest one is. */
    const [eyes, tallest, lowest] = [1.2, 1.6, 0.36];
    /** From where to where one sees a sign, to the left and in radians. */
    const seen = (from: number, { s, d, wide }: (typeof posts)[number]): number[] => {
      const eye = road.line.at(from, 0);
      return [d - wide / 2, d + wide / 2].map((edge) => {
        const { x, y } = road.line.at(s, edge);
        return Math.atan2(y - eye.y, x - eye.x) - eye.angle;
      });
    };
    for (const post of posts) {
      const from = post.s - 80;
      const [right = 0, left = 0] = seen(from, post);
      for (const other of posts.filter(({ s }) => s > from + 5 && s < post.s)) {
        const [first = 0, last = 0] = seen(from, other);
        const hidden = Math.max(0, Math.min(left, last) - Math.max(right, first)) / (left - right);
        const farther = (post.s - from) / (other.s - from);
        const upTo = eyes + (other.low + tallest * other.wide - eyes) * farther;
        // One reads a board over a sign that stands low.
        const high = Math.min(1, Math.max(0, upTo - post.low) / (lowest * post.wide));
        expect(hidden * high).toBeLessThan(0.2);
      }
    }
  });
});
