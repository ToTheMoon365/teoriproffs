// One of everything that a picture from above is made of. Nothing of it is ever
// seen: the phone translates its shaders while the place is built, and those
// take the longest of all.
import * as THREE from 'three';

import { groundMaterial } from './ground';
import { leafMaterial } from './leaves';
import { skies, skyDome } from './sky';
import { Pile } from './solid';
import { patterned } from './surfaces';
import { clear } from './vehicles';

export function samples(): THREE.Group {
  const plain = new Pile().mesh();
  const maps = { field: { value: null }, paint: { value: null } };
  const others = [leafMaterial, groundMaterial(maps, false), groundMaterial(maps, true)];
  return new THREE.Group().add(
    plain,
    patterned([]),
    clear(plain.geometry),
    skyDome(skies.day),
    ...others.map((material) => new THREE.Mesh(plain.geometry, material)),
  );
}
