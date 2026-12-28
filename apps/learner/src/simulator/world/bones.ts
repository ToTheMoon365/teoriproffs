// The bones of the people. A body is one shape, and each of its points says
// which bones carry it. Where the bones are stands in one small picture, with a
// line for each person, so that the program that draws everything plain draws
// people too: a program of their own would keep the phone waiting.
import * as THREE from 'three';

/** How many bones somebody has, and how many people the picture has room for. */
const each = 18;
const people = 24;
const told = new Float32Array(people * each * 12);
/** Where the bones of everyone are: three points of the picture for each bone. */
export const poses = {
  value: new THREE.DataTexture(told, each * 3, people, THREE.RGBAFormat, THREE.FloatType),
};

/**
 * What a shader needs to move a point with its bones. Whatever is not a person
 * has no bones, and then `holds` is 0 and the point stays where it is.
 */
export const carrying = {
  head: `attribute vec4 bones, holds; attribute float line; uniform highp sampler2D poses;
mat3x4 carried() {
  mat3x4 way = mat3x4(0.0);
  for (int i = 0; i < 4; i++) for (int j = 0; j < 3; j++)
    way[j] += holds[i] * texelFetch(poses, ivec2(int(bones[i]) * 3 + j, int(line)), 0);
  return way;
}`,
  /** Moves the point `moved`, and what faces the light if that is asked for. */
  move: (normal?: string) => `if (holds.x > 0.0) {
  mat3x4 way = carried();
  moved = vec4(moved, 1.0) * way;${normal === undefined ? '' : `\n  ${normal} = vec4(${normal}, 0.0) * way;`}
}`,
} as const;

const matrix = new THREE.Matrix4();
let made = 0;

/** The bones of one person. */
export class Skeleton {
  /** The line of the picture that is theirs. */
  readonly line = made++ % people;

  /** Takes a bone from where it was made to another place, turned round its joint. */
  set(bone: number, turned: THREE.Quaternion, from: THREE.Vector3, to: THREE.Vector3): void {
    const e = matrix.makeRotationFromQuaternion(turned).elements;
    const start = (this.line * each + bone) * 12;
    for (let row = 0; row < 3; row += 1) {
      const a = e[row]!;
      const b = e[row + 4]!;
      const c = e[row + 8]!;
      const at = start + row * 4;
      told[at] = a;
      told[at + 1] = b;
      told[at + 2] = c;
      told[at + 3] = to.getComponent(row) - a * from.x - b * from.y - c * from.z;
    }
    poses.value.needsUpdate = true;
  }
}
