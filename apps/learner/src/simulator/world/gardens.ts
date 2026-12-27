// What stands round a place: the houses with their gardens, the trees and the
// street lamps. All of it turns a quarter or more from one situation to the
// next, so that the same roads look like another place.
import * as THREE from 'three';

import type { Lamp } from './lamps';

const quarter = Math.PI / 2;

export class Gardens {
  readonly object = new THREE.Group();
  /** Where the lights of the street lamps hang, as the gardens are turned now. */
  lamps: readonly Lamp[] = [];
  private readonly lights: THREE.Vector3[] = [];

  /** A street lamp whose light hangs there. */
  hang(...at: readonly [x: number, y: number, z: number]): void {
    this.lights.push(new THREE.Vector3(...at));
  }

  /** Turns everything so many quarters against the clock from how it was built. */
  turn(quarters: number): void {
    const { object, lights } = this;
    object.rotation.z = quarters * quarter;
    object.updateMatrixWorld();
    this.lamps = lights.map((light): Lamp => {
      const { x, y, z } = light.clone().applyMatrix4(object.matrixWorld);
      return [x, y, z, 1];
    });
  }
}
