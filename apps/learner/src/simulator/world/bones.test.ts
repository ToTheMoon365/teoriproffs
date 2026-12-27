// The bones of the people, as the shaders read them (SWR-APP-486).
import { describe, expect, it } from '@jest/globals';
import { Matrix4, Quaternion, Vector3 } from 'three';

import { poses, Skeleton } from './bones';

describe('TC-APP-388 the bones of somebody', () => {
  it('turns a bone round its joint, and gives each person a line of their own', () => {
    const [one, other] = [new Skeleton(), new Skeleton()];
    expect(other.line).toBe(one.line + 1);
    const turned = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.7);
    const [from, to] = [new Vector3(0.1, 0.2, 0.9), new Vector3(0.4, 0.1, 0.8)];
    const { version } = poses.value;
    other.set(3, turned, from, to);
    expect(poses.value.version).toBeGreaterThan(version);

    const { data, width } = poses.value.image;
    const start = (other.line * width + 3 * 3) * 4;
    const [a, b, c] = [0, 4, 8].map((on) => [...data!.slice(start + on, start + on + 4)]);
    const way = new Matrix4().set(
      ...([...a!, ...b!, ...c!, 0, 0, 0, 1] as Parameters<Matrix4['set']>),
    );
    // The joint comes to its place, and what hangs from it turns with it.
    const gap = (is: Vector3, should: Vector3): number => is.distanceTo(should);
    expect(gap(from.clone().applyMatrix4(way), to)).toBeLessThan(1e-6);
    const hangs = new Vector3(0, 0, -0.4);
    const should = hangs.clone().applyQuaternion(turned).add(to);
    expect(gap(from.clone().add(hangs).applyMatrix4(way), should)).toBeLessThan(1e-6);
  });
});
