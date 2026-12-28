// The lines of the roads stand where the scene comes (SWR-APP-375): the app
// works out the view from above in the same way as the camera of the world.
import { describe, expect, it } from '@jest/globals';
import {
  learnersRoad,
  motorway,
  roadAt,
  roads,
  roundaboutOf,
  sideRoads,
  startIn,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import {
  leanFor,
  linesOfRoads,
  partAtStart,
  partOfDrive,
  partOnRoad,
  projectionAbove,
  underControls,
  wholeOf,
  type Place,
} from './fromAbove';
import { Camera } from './world/camera';

const car = { x: 0, y: -14, angle: Math.PI / 2, steer: 0 };
/** Screens in dp: two phones and a tablet. */
const screens = [
  [393, 852],
  [360, 640],
  [820, 1180],
] as const;
const places: readonly Place[] = [
  [0, 0, 0],
  [-3.5, -12, 0],
  [3.5, 14, 0],
  [16, 3.5, 0],
  [-20, -3.5, 1.5],
];

describe('the view from above', () => {
  it.each([
    ['a phone with nothing over the picture', 393, 852, 0],
    ['a phone with the question under it', 393, 852, 0.25],
    ['a large phone with a high sheet', 448, 931, 0.45],
    ['a tablet on its side', 1180, 820, 0.2],
  ])('is the same in the app and in the world on %s', (_, wide, high, covered) => {
    const camera = new Camera();
    camera.covered = covered;
    camera.look('above', true);
    camera.step(0, car, 0, [wide, high]);
    const project = projectionAbove(wide, high, covered, wholeOf({ signs: {}, turned: 0 }));
    for (const place of places) {
      const point = new THREE.Vector3(...place).project(camera.lens);
      const [x, y] = project(place);
      expect(x).toBeCloseTo(((point.x + 1) / 2) * wide, 2);
      expect(y).toBeCloseTo(((1 - point.y) / 2) * high, 2);
    }
  });
});

describe('TC-APP-345 the lines of the roads (SWR-APP-375)', () => {
  const crossing = { signs: {}, turned: 0 } as const;
  const roundabout = { kind: 'roundabout', turned: 0 } as const;
  const drive = partAtStart({ place: roundabout, to: 'north', traffic: 'none' });
  /** The places in the picture that a line goes through, in dp. */
  const pointsOf = (path: string): [x: number, y: number][] =>
    path
      .split(/[ML]/u)
      .slice(1)
      .map((point) => point.split(' ').map(Number) as [number, number]);

  it.each([
    ['a crossing with the question under it', crossing, undefined, 0.23, 4],
    ['a roundabout with the question under it', roundabout, undefined, 0.23, 5],
    ['a roundabout that the learner drives through', roundabout, drive, underControls, 5],
  ] as const)('go out of the picture as the roads do: %s', (_, place, part, covered, least) => {
    for (const [wide, high] of screens) {
      const lines = linesOfRoads(wide, high, covered, place, part);
      expect(lines.length).toBeGreaterThanOrEqual(least);
      const longs = lines.map(({ long }) => long);
      expect(longs).toEqual([...longs].sort((one, other) => other - one));
      const ends = lines.map(({ path }) => {
        const points = pointsOf(path);
        return [points[0] ?? [0, 0], points.at(-1) ?? [0, 0]] as const;
      });
      const outside = ([x, y]: readonly [number, number]): boolean =>
        x < 0 || x > wide || y < 0 || y > high;
      for (const [first, last] of ends) {
        // A line round an island ends where it began, and every other one is cut by the edge.
        if (outside(first)) expect(outside(last)).toBe(true);
        else expect(last).toEqual(first);
      }
      // The road that the learner comes on goes out of the picture under the sheet or the pedal.
      expect(ends.flat().filter(([, y]) => y > high).length).toBeGreaterThanOrEqual(2);
      for (const [x, y] of lines.flatMap(({ path }) => pointsOf(path))) {
        expect(x).toBeGreaterThan(-9);
        expect(x).toBeLessThan(wide + 9);
        expect(y).toBeGreaterThan(-9);
        expect(y).toBeLessThan(high + 9);
      }
    }
  });

  it('have a motorway from the lower edge of the picture to far ahead', () => {
    const place = { kind: 'motorway' } as const;
    for (const [wide, high] of screens) {
      for (const event of ['on', 'off', 'pass'] as const) {
        const part = partAtStart({ place, event });
        const points = linesOfRoads(wide, high, underControls, place, part).map(({ path }) =>
          pointsOf(path).map(([, y]) => y),
        );
        // The slip road comes at an angle, so its edges go out at the side of the picture, low in it.
        const low = event === 'on' ? high * 0.85 : high;
        expect(points.filter((downs) => Math.max(...downs) > low).length).toBeGreaterThan(0);
        expect(points.filter((downs) => Math.min(...downs) < high * 0.1).length).toBeGreaterThan(1);
      }
    }
  });

  it('go round the corners of a side road and out along it on a country road', () => {
    const place = { kind: 'countryRoad' } as const;
    const { farm, station } = sideRoads;
    for (const [wide, high] of screens) {
      const linesAt = (s: number) =>
        linesOfRoads(wide, high, 0, place, partOnRoad(roadAt(place), s, 0)).map(({ path }) =>
          pointsOf(path),
        );
      // Between two side roads there are two edges, and each of them goes through the picture.
      expect(linesAt(1100)).toHaveLength(2);
      // At a side road one of them goes out along it, and comes back on its other side.
      for (const { at, side } of [farm, station]) {
        const lines = linesAt(at - 10);
        expect(lines).toHaveLength(3);
        const outside = lines.filter((line) =>
          [line[0], line.at(-1)].some(([x] = [0, 0]) => (side === 'right' ? x > wide : x < 0)),
        );
        expect(outside).toHaveLength(2);
      }
    }
  });
});

describe('the view from above in a drive (SWR-APP-437)', () => {
  const ring = roundaboutOf({ turned: 0 });

  it.each(roads)(
    'has the car and the road ahead of it in the picture to the end by the %s',
    (to) => {
      const { way, line } = ring.route(learnersRoad, to);
      for (const [wide, high] of screens) {
        for (let at = line - 24; at < way.length - 26; at += 1) {
          const speed = 8;
          const project = projectionAbove(wide, high, underControls, partOfDrive(way, at, speed));
          for (const ahead of [0, 6, 13]) {
            const { x, y } = way.at(at + ahead);
            const [left, down] = project([x, y, 0]);
            expect(left).toBeGreaterThan(0);
            expect(left).toBeLessThan(wide);
            expect(down).toBeGreaterThan(0);
            expect(down).toBeLessThan(high * (1 - underControls));
          }
        }
      }
    },
  );

  it('begins with the car below and the roundabout above it', () => {
    const place = { kind: 'roundabout', turned: 0 } as const;
    const { middle, reach } = partAtStart({ place, to: 'north', traffic: 'none' });
    expect(middle[1]).toBeLessThan(0);
    expect(reach).toBe(wholeOf(place).reach);
  });
});

describe('TC-APP-381 the view from above on a country road (SWR-APP-503)', () => {
  const place = { kind: 'countryRoad' } as const;
  const road = roadAt(place);

  it('leans forward when the car drives fast, and for what one waits for farther away', () => {
    const fast = 80 / 3.6;
    expect(leanFor(fast)).toBe(1);
    expect(leanFor(0)).toBe(0);
    expect(leanFor(7)).toBeGreaterThan(0.2);
    expect(leanFor(7)).toBeLessThan(0.8);
    // Whoever stands before a railway or animals close by sees them, and those far away need the lean.
    expect(leanFor(0, 40)).toBe(0);
    expect(leanFor(0, 110)).toBe(1);
    expect(partAtStart({ place, event: 'deer' }).road?.lean).toBe(1);
    expect(partAtStart({ place: { kind: 'motorway' }, event: 'pass' }).road?.lean).toBe(1);
  });

  it('shows the road 100 metres ahead then, with the car about as large and in the same place', () => {
    for (const [wide, high] of screens) {
      /** Where a place on the road is in the picture of a car 1,400 metres along it. */
      const pictureOf = (lean: number) => {
        const part = partOnRoad(road, 1400, -1.8, lean);
        const project = projectionAbove(wide, high, underControls, part);
        return (along: number, left = -1.8) => {
          const { x, y } = road.line.at(along, left);
          return project([x, y, 0]);
        };
      };
      const [upright, leaning] = [pictureOf(0), pictureOf(1)];
      expect(Math.abs(leaning(1400)[1] - upright(1400)[1])).toBeLessThan(high * 0.03);
      const widthOf = (at: typeof upright): number => at(1400, -0.8)[0] - at(1400, -2.8)[0];
      expect(Math.abs(widthOf(leaning) / widthOf(upright) - 1)).toBeLessThan(0.2);
      // As far up in the picture as one saw 50 metres ahead before, one now sees farther than 80.
      expect(leaning(1500)[1]).toBeGreaterThan(0);
      expect(leaning(1480)[1]).toBeGreaterThan(upright(1450)[1]);
    }
  });
});

describe('TC-APP-424 the view from above of a car that turns off to a side road (SWR-APP-538)', () => {
  const road = roadAt({ kind: 'countryRoad' });
  const { at } = sideRoads.across;

  it('has the car and the side road ahead of it in the picture all the way', () => {
    for (const [wide, high] of screens) {
      for (const lean of [0, 1]) {
        for (let d = 0; d <= 60; d += 0.5) {
          const project = projectionAbove(wide, high, underControls, partOnRoad(road, at, d, lean));
          for (const ahead of [0, 6]) {
            const { x, y } = road.line.at(at, d + ahead);
            const [left, down] = project([x, y, 0]);
            expect(left).toBeGreaterThan(0);
            expect(left).toBeLessThan(wide);
            expect(down).toBeGreaterThan(0);
            expect(down).toBeLessThan(high * (1 - underControls));
          }
        }
      }
    }
  });

  it('stays where it is for a car that only drives past somebody', () => {
    const beside = partOnRoad(road, at, 3.65, 1);
    const own = partOnRoad(road, at, 0, 1);
    expect(beside).toEqual(own);
  });
});

describe('the view from above along a motorway (SWR-APP-449)', () => {
  const road = motorway();
  /** Where a place along the road is in the picture of a car that is `s` metres along it and `d` metres to the left of the right lane. */
  const pictureOf = ([wide, high]: readonly [number, number], s: number, d = 0) => {
    const project = projectionAbove(wide, high, underControls, partOnRoad(road, s, d));
    return (along: number, left: number) => {
      const { x, y } = road.line.at(along, left);
      return project([x, y, 0]);
    };
  };

  it('TC-APP-340 is the same in the app and in the world', () => {
    for (const [wide, high] of screens) {
      for (const s of [40, 700, 1430, 2900]) {
        const camera = new Camera();
        camera.covered = underControls;
        camera.shows = partOnRoad(road, s, 0);
        camera.look('above', true);
        camera.step(0, { ...road.line.at(s, 0), steer: 0 }, 0, [wide, high]);
        const place = pictureOf([wide, high], s);
        for (const [along, left] of [
          [s, 0],
          [s + 30, 3.65],
          [s - 5, -6],
        ] as const) {
          const { x, y } = road.line.at(along, left);
          const point = new THREE.Vector3(x, y, 0).project(camera.lens);
          const [across, down] = place(along, left);
          expect(across).toBeCloseTo(((point.x + 1) / 2) * wide, 1);
          expect(down).toBeCloseTo(((1 - point.y) / 2) * high, 1);
        }
      }
    }
  });

  it('TC-APP-340 has the road upright, with both lanes and what is far ahead in the picture', () => {
    for (const [wide, high] of screens) {
      for (let s = 20; s < 3100; s += 20) {
        const place = pictureOf([wide, high], s);
        const [across, down] = place(s, 0);
        expect(down).toBeLessThan(high * (1 - underControls));
        // Who drives beside the learner or in the left lane is in the picture too.
        for (const [along, left] of [
          [s - 4, 3.65],
          [s + 45, 3.65],
          [s + 45, 0],
        ] as const) {
          const [x, y] = place(along, left);
          expect(x).toBeGreaterThan(0);
          expect(x).toBeLessThan(wide);
          expect(y).toBeGreaterThan(0);
          expect(y).toBeLessThan(high * (1 - underControls));
        }
        // The road goes up in the picture wherever it leads.
        const [next, over] = place(s + 20, 0);
        expect(down - over).toBeGreaterThan(5 * Math.abs(next - across));
      }
    }
  });

  it('TC-APP-340 begins on the slip road, and comes to the motorway with the car', () => {
    const { lane, s } = startIn('on');
    expect(lane).toBe('on');
    const { road: along } = partAtStart({ place: { kind: 'motorway' }, event: 'on' });
    expect(along?.s).toBeGreaterThan(s);
    // The car is as far from the side of the picture on the slip road as in the lane beside it.
    const screen = screens[0];
    const middles = [-12, -8, -4, 0].map((d) => pictureOf(screen, 400, d)(400, d)[0]);
    for (const x of middles) {
      expect(x).toBeGreaterThan(screen[0] * 0.4);
      expect(x).toBeLessThan(screen[0] * 0.8);
    }
  });
});
