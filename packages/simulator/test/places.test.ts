import { describe, expect, it } from 'vitest';

import {
  Way,
  crossingOf,
  edgesOf,
  outwards,
  roads,
  roundaboutOf,
  wayStart,
  type Point,
} from '../src/index.ts';
import { arc, bar, wedge } from '../src/geometry.ts';

describe('the way of someone who drives', () => {
  const corner = new Way([
    [0, 0],
    [10, 0],
    [10, 10],
  ]);

  it('goes through its ends and is soft in between', () => {
    expect(corner.at(0)).toMatchObject({ x: 0, y: 0 });
    expect(corner.at(corner.length).x).toBeCloseTo(10);
    expect(corner.at(corner.length).y).toBeCloseTo(10);
    expect(corner.at(corner.length / 2).angle).toBeCloseTo(Math.PI / 4, 1);
    expect(Math.max(...corner.bends)).toBeLessThan(1.5);
  });

  it('goes straight on before its start and after its end', () => {
    expect(corner.at(-2)).toMatchObject({ x: -2, y: 0, bend: 0 });
    expect(corner.at(corner.length + 3).y).toBeCloseTo(13);
  });

  it('finds the place that is nearest to a point', () => {
    expect(corner.near(4, 1).at).toBeCloseTo(4);
    expect(corner.near(4, 1).off).toBeCloseTo(1);
    expect(corner.near(-3, 0.5).at).toBeCloseTo(-3);
    expect(corner.near(-3, 0.5).off).toBeCloseTo(0.5);
  });
});

describe('the shapes of the paint', () => {
  it('are below zero inside and count the metres outside', () => {
    const line = bar([0, 0], [4, 0], 1);
    expect(line.distance(2, 0)).toBeCloseTo(-0.5);
    expect(line.distance(2, 1.5)).toBeCloseTo(1);
    const corners: Point[] = [
      [0, 0],
      [2, 0],
      [1, 2],
    ];
    for (const shape of [wedge(corners), wedge([...corners].reverse())]) {
      expect(shape.distance(1, 0.5)).toBeLessThan(0);
      expect(shape.distance(1, -1)).toBeCloseTo(1);
    }
  });
});

describe('the paint that follows a ring', () => {
  it.each([
    [0.2, 0.5],
    [1.3, 1.9],
    [-0.4, 3.3],
    [2.9, 3.4],
  ])('lies in a box that is no larger than it needs, from %f to %f', (from, to) => {
    const line = arc(13, 0.2, from, to);
    expect(line.distance(Math.cos(from) * 13, Math.sin(from) * 13)).toBeCloseTo(0);
    expect(line.distance(Math.cos(to + 0.1) * 13, Math.sin(to + 0.1) * 13)).toBeGreaterThan(1);
    const [left, low, right, high] = line.box;
    const inside: Point[] = [];
    for (let x = -14; x <= 14; x += 0.05) {
      for (let y = -14; y <= 14; y += 0.05) if (line.distance(x, y) < 0) inside.push([x, y]);
    }
    const [xs, ys] = [inside.map(([x]) => x), inside.map(([, y]) => y)];
    for (const [edge, reached] of [
      [left, Math.min(...xs)],
      [low, Math.min(...ys)],
      [-right, -Math.max(...xs)],
      [-high, -Math.max(...ys)],
    ] as const) {
      expect(reached - edge).toBeGreaterThan(-1e-6);
      expect(reached - edge).toBeLessThan(0.4);
    }
  });
});

describe('the crossing', () => {
  const crossing = crossingOf({ signs: { south: 'B1', west: 'B2' }, turned: 0 });

  it('has asphalt under every way through it', () => {
    for (const from of roads) {
      for (const to of roads.filter((road) => road !== from)) {
        const way = crossing.way(from, to);
        for (let at = 0; at < way.length; at += 1) {
          const { x, y } = way.at(at);
          // Half a car and some room lie between the way and the edge.
          expect(crossing.road(x, y)).toBeLessThan(-1);
        }
        const { x, y } = way.at(0);
        expect(Math.hypot(x, y)).toBeCloseTo(Math.hypot(wayStart, crossing.lane));
      }
    }
  });

  it('has the line of the road that waits on the right side of it', () => {
    const plain = crossingOf({ signs: {}, turned: 0 });
    // Three to five triangles for the give-way sign, and one bar for the stop sign.
    expect(crossing.paint.length - plain.paint.length).toBe(6);
    const { distance } = crossing.paint.at(-1) ?? bar([9, 9], [9, 8], 1);
    expect(distance(-(crossing.line - 0.5), -crossing.lane)).toBeLessThan(0);
    expect(distance(-(crossing.line - 0.5), crossing.lane)).toBeGreaterThan(1);
  });

  it('has its signs beside the road, to the right of who drives in', () => {
    const { at } = crossing.post('south');
    expect(at[0]).toBeGreaterThan(crossing.half);
    expect(at[1]).toBeLessThan(-crossing.line);
  });
});

describe('the roundabout', () => {
  const ring = roundaboutOf({ turned: 0 });

  it('has asphalt under every way through it, also back where one came from', () => {
    for (const from of roads) {
      for (const to of roads) {
        const { way, line, enters, leaves } = ring.route(from, to);
        for (let at = 0; at < way.length; at += 1) {
          const { x, y } = way.at(at);
          expect(ring.road(x, y)).toBeLessThan(-1);
          if (at > enters + 1 && at < leaves - 1) {
            expect(Math.hypot(x, y)).toBeCloseTo(ring.driven, 1);
          }
        }
        expect(line).toBeLessThan(enters);
      }
      expect(ring.exits(from)).toHaveLength(4);
      expect(ring.exits(from).at(-1)).toBe(from);
    }
  });

  it('has four corners, the ring in the middle and an island on each road in two parts', () => {
    const lines = edgesOf(ring);
    const closed = lines.filter((line) => String(line[0]) === String(line.at(-1)));
    expect(lines.length - closed.length).toBe(4);
    expect(closed).toHaveLength(1 + 4 * 2);
    const round = closed.filter((line) => line.every(([x, y]) => Math.hypot(x, y) < ring.outer));
    expect(round).toHaveLength(1);
  });

  it('has a pavement on its islands, and grass between the road and the pavement beside it', () => {
    const paved = ([x, y]: Point): boolean => ring.pavement(ring.road(x, y), x, y) > 0;
    expect(paved([ring.inner - 0.5, 0])).toBe(true);
    expect(paved([ring.island - 1, 0])).toBe(false);
    expect(paved([ring.outer + 3, 0])).toBe(true);
    const beside = (far: number): Point => {
      const [x, y] = [Math.cos(Math.PI / 4), Math.sin(Math.PI / 4)];
      let out = ring.outer;
      while (ring.road(x * out, y * out) < far) out += 0.05;
      return [x * out, y * out];
    };
    expect([0.6, 2.5, 5].map((far) => paved(beside(far)))).toEqual([false, true, false]);
  });

  it('has its signs beside the road, and turned to who has to see them', () => {
    expect(ring.posts).toHaveLength(4 * 6);
    for (const { signs, at, angle } of ring.posts) {
      expect(ring.road(...at)).toBeGreaterThan(0.4);
      if (signs[0]?.code !== 'B1') continue;
      // Yield stands over the sign of the roundabout, to the right of who drives in.
      expect(signs.map(({ code }) => code)).toEqual(['B1', 'D3']);
      const road = roads.find((name) => Math.abs(outwards[name] + Math.PI - angle) < 0.01);
      const out = outwards[road ?? 'east'];
      const right = at[1] * Math.cos(out) - at[0] * Math.sin(out);
      expect(right).toBeGreaterThan(3);
      expect(Math.hypot(...at)).toBeGreaterThan(ring.outer);
    }
  });
});

describe('the signs of a town', () => {
  const ring = roundaboutOf({ turned: 0 });
  /** How far apart two ways are, in radians. */
  const apart = (one: number, other: number): number => Math.acos(Math.cos(one - other));
  const wayTo = ([x0, y0]: Point, [x, y]: Point): number => Math.atan2(y - y0, x - x0);

  it('TC-APP-406 says at each road out of a roundabout where it leads, to who comes round', () => {
    const goals = ring.posts.flatMap((post) =>
      post.signs.flatMap(({ code, wide }) =>
        code.startsWith('F5') ? [{ post, code, wide, way: wayTo([0, 0], post.at) }] : [],
      ),
    );
    expect(new Set(goals.map(({ code }) => code)).size).toBe(roads.length);
    // One for each road.
    expect(
      goals.map(({ way }) => roads.find((road) => apart(way, outwards[road]) < 0.01)).sort(),
    ).toEqual([...roads].sort());
    for (const { post, wide, way: out } of goals) {
      // It stands between the two ways of its road, and nobody drives under any part of it.
      expect(ring.road(...post.at)).toBeGreaterThan(0.6);
      const along = post.angle - Math.PI / 2;
      for (const part of [-wide / 2, 0, wide / 2]) {
        const [x, y] = [post.at[0] + Math.cos(along) * part, post.at[1] + Math.sin(along) * part];
        expect(ring.road(x, y)).toBeGreaterThan(0);
      }
      // Its arrow points out along the road.
      expect(apart(along, out)).toBeLessThan(0.5);
      // Who comes round sees its front from 14 to 6 metres before it, and no other sign hides it.
      for (const before of [1.3, 1, 0.7]) {
        const eye: Point = [
          Math.cos(out - before) * ring.driven,
          Math.sin(out - before) * ring.driven,
        ];
        expect(apart(wayTo(eye, post.at), post.angle)).toBeLessThan(0.8);
        for (const other of ring.posts) {
          if (
            other === post ||
            Math.hypot(other.at[0] - eye[0], other.at[1] - eye[1]) >
              Math.hypot(post.at[0] - eye[0], post.at[1] - eye[1])
          )
            continue;
          for (const { code, wide: size } of other.signs) {
            // The arrows of the island are lower than a direction sign.
            if (code === 'X1') continue;
            const half = size / 2 / Math.hypot(other.at[0] - eye[0], other.at[1] - eye[1]);
            expect(apart(wayTo(eye, other.at), wayTo(eye, post.at))).toBeGreaterThan(half);
          }
        }
      }
    }
  });

  it('TC-APP-407 names both streets at a corner, each along its own street and for both ways', () => {
    const crossing = crossingOf({ signs: {}, turned: 0, walks: roads, cycles: roads });
    const { signs, both, low, at, angle } = crossing.streetPost;
    expect(both).toBe(true);
    expect(
      signs.map(({ code, turned = 0 }) => [code, apart(angle + turned, Math.PI / 2) < 0.01]),
    ).toEqual([
      // Along the street from the south to the north, so that who drives on the other one reads it.
      ['F11 Solgatan', false],
      ['F11 Hemvägen', true],
    ]);
    // Behind the pavement, over the heads, and beside the way of those who walk and cycle round the corner.
    expect(low).toBeGreaterThan(2.1);
    expect(crossing.pavement(crossing.road(...at))).toBeLessThan(0);
    expect(crossing.road(...at)).toBeLessThan(6);
    const corners = [
      ['south', 'east', 'west'],
      ['east', 'north', 'south'],
      ['north', 'west', 'east'],
      ['west', 'south', 'north'],
    ] as const;
    for (const [over, from, to] of corners) {
      for (const cycles of [false, true]) {
        for (const [one, other] of [
          [from, to],
          [to, from],
        ] as const) {
          const { way } = crossing.wayOver({ over, from: one, to: other, cycles });
          expect(Math.abs(way.near(...at).off)).toBeGreaterThan(0.6);
        }
      }
    }
  });
});
