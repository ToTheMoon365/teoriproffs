// The camera flies softly between the views (SWR-APP-353), and never through the body of the car.
import { describe, expect, test } from '@jest/globals';
import { Vector3 } from 'three';

import { views, type View } from '../view';
import { Camera } from './camera';

const size = [393, 852] as const;
const car = { x: 1.8, y: -14, angle: Math.PI / 2, steer: 0 };
const picture = 1 / 60;

/** A camera that has stood in a view for a while. */
function cameraIn(view: View): Camera {
  const camera = new Camera();
  camera.look(view, true);
  for (let count = 0; count < 5; count += 1) camera.step(picture, car, 0, size);
  return camera;
}

/** Where the camera is in each picture for some seconds, and whether it is in the car. */
function film(camera: Camera, seconds: number) {
  return Array.from({ length: Math.round(seconds / picture) }, () => {
    const inside = camera.step(picture, car, 0, size);
    const { x, y, z } = camera.lens.position;
    return { at: [x, y, z] as const, inside };
  });
}

type Shown = ReturnType<typeof film>[number];
const apart = ({ at }: Shown, other: Shown): number =>
  Math.hypot(...at.map((value, axis) => value - other.at[axis]!));

/** The most that the speed changes from one picture to the next, in m/s, where the camera does not go through the body. */
function jolt(pictures: readonly Shown[]): number {
  let most = 0;
  for (let index = 2; index < pictures.length; index += 1) {
    const [one, two, three] = [pictures[index - 2]!, pictures[index - 1]!, pictures[index]!];
    if (one.inside !== two.inside || two.inside !== three.inside) continue;
    const change = one.at.map((from, axis) => three.at[axis]! - 2 * two.at[axis]! + from);
    most = Math.max(most, Math.hypot(...change) / picture);
  }
  return most;
}

const pairs = views.flatMap((from) => views.filter((to) => to !== from).map((to) => [from, to]));

describe('the flight of the camera', () => {
  test.each(pairs as [View, View][])('from %s to %s is soft and gets there', (from, to) => {
    const camera = cameraIn(from);
    const start = film(camera, 0.1);
    camera.look(to);
    const flight = film(camera, 2.6);
    // The camera reaches some 50 m/s on a long flight, a little more in each picture.
    expect(jolt([...start, ...flight])).toBeLessThan(6);
    expect(apart(flight.at(-1)!, film(cameraIn(to), 0.1).at(-1)!)).toBeLessThan(0.02);
    expect(camera.travels).toBe(false);
  });

  test('sets off from where it stands, also when a picture without any time comes first', () => {
    const camera = cameraIn('above');
    const start = film(camera, 0.1);
    camera.look('behind');
    // The stage draws such a picture when the light changes, and melts it into the next one.
    camera.step(0, car, 0, size);
    expect(jolt([...start, ...film(camera, 2.6)])).toBeLessThan(6);
  });

  test('a still picture has the head where the finger turned it', () => {
    const camera = cameraIn('seat');
    camera.jump();
    camera.step(0, car, -0.9, size);
    const way = camera.lens.getWorldDirection(new Vector3());
    // To the right of the way that the car points.
    expect(Math.atan2(way.y, way.x) - car.angle).toBeCloseTo(-0.9, 1);
  });

  test('keeps its speed when another view is chosen on the way', () => {
    const camera = cameraIn('above');
    camera.look('behind');
    const first = film(camera, 0.45);
    camera.look('above');
    const flight = [...first, ...film(camera, 2.6)];
    // Without the speed that it had, one picture would take all of 50 m/s from it.
    expect(jolt(flight)).toBeLessThan(10);
    expect(Math.min(...flight.map(({ at }) => at[2]))).toBeGreaterThan(0.8);
  });

  test.each(['above', 'behind'] as const)('from %s goes round the body of the car', (other) => {
    const seat = film(cameraIn('seat'), 0.1).at(-1)!;
    for (const [from, to] of [[other, 'seat'] as const, ['seat', other] as const]) {
      const camera = cameraIn(from);
      camera.look(to);
      const crossed: boolean[] = [];
      let crosses = false;
      for (let count = 0; count < 150; count += 1) {
        const now = film(camera, picture)[0]!;
        // The body reaches some two metres behind the seat, and half a metre over it.
        if (now.inside) expect(apart(now, seat)).toBeLessThan(0.75);
        else expect(apart(now, seat)).toBeGreaterThan(2.3);
        if (crossed.length > 0 && now.inside !== crossed.at(-1)) expect(crosses).toBe(true);
        crossed.push(now.inside);
        ({ crosses } = camera);
      }
      expect(
        crossed.filter((inside, index) => index > 0 && inside !== crossed[index - 1]),
      ).toHaveLength(1);
    }
  });
});
