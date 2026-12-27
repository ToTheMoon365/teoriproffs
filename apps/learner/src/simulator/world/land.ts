// The land of a place: its roads and pavements with their kerbs, the grass, and
// the forest far away round it.
import { clamp, type Ground } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { Greenery, horizon } from './green';
import { fieldMap, groundMaterial, kerbs, stoneMaterial, type GroundMaps } from './ground';
import { random } from './random';
import { rest } from './rest';
import { throwsShadow } from './shared';

/** The ground, whose squares are small near the place and large far away. */
function plane(): THREE.BufferGeometry {
  const near = Array.from({ length: 37 }, (_, index) => -63 + index * 3.5);
  const lines = [-450, -260, -150, -95, ...near, 95, 150, 260, 450];
  const count = lines.length;
  const points = lines.flatMap((y) => lines.flatMap((x) => [x, y, 0]));
  const index: number[] = [];
  for (let row = 0; row < count - 1; row += 1) {
    for (let column = 0; column < count - 1; column += 1) {
      const at = row * count + column;
      index.push(at, at + 1, at + count, at + 1, at + count + 1, at + count);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  shape.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      points.map((_, at) => (at % 3 === 2 ? 1 : 0)),
      3,
    ),
  );
  shape.setIndex(index);
  return shape;
}

/** Plants the trees far away, wherever there is no road. */
function plantFar({ road }: Ground, green: Greenery): void {
  const chance = random(21);
  for (let index = 0; index < 130; index += 1) {
    const angle = chance() * 6.283;
    const far = 60 + chance() * 80;
    const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far];
    if (road(clamp(x, -59, 59), clamp(y, -59, 59)) < 7) continue;
    const kind = chance();
    green.tree(
      {
        kind: kind < 0.5 ? 'spruce' : kind < 0.78 ? 'birch' : 'broad',
        seed: 1 + (index % 2),
        x,
        y,
        size: 0.85 + chance() * 0.5,
        turn: chance() * 6,
      },
      true,
    );
  }
}

/** Lays the land of a place, and gives all that it is made of. The maps tell its ground what it is. */
export async function layLand(ground: Ground, maps: GroundMaps): Promise<THREE.Object3D[]> {
  maps.field.value = await fieldMap(ground);
  const shape = plane();
  const road = new THREE.Mesh(shape, groundMaterial(maps, false));
  const land = new THREE.Mesh(shape, groundMaterial(maps, true));
  land.position.z = 0.12;
  // What stands on the ground is drawn first and the ground under it last, so
  // that no point is worked out that something else hides.
  land.renderOrder = 2;
  road.renderOrder = 3;
  await rest();
  const kerb = throwsShadow(new THREE.Mesh(kerbs(ground), stoneMaterial()));
  for (const mesh of [road, land, kerb]) mesh.receiveShadow = true;
  await rest();
  const forest = new Greenery(0);
  plantFar(ground, forest);
  await rest();
  return [road, land, kerb, await forest.object(), horizon()];
}
