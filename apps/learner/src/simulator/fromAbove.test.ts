// The lines of the roads stand where the scene comes (SWR-APP-375): the app
// works out the view from above in the same way as the camera of the world.
import { describe, expect, it } from '@jest/globals';
import { learnersRoad, motorway, roundaboutOf, roads, startIn } from '@teoriproffs/simulator';
import * as THREE from 'three';

import {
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
