// A crossing and what stands round it. The roads, the gardens and the forest
// are the same in every crossing, so they are built once: from one situation to
// the next only the paint and the signs change, and the gardens turn a quarter
// or more.
import { clamp, type Crossing, type Point } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { Greenery, horizon, type TreeKind } from './green';
import { fieldMap, groundMaterial, kerbs, paintMap, type GroundMaps } from './ground';
import type { Lamp } from './lamps';
import { makeNoise } from './noise';
import { random } from './random';
import { rest } from './rest';
import { throwsShadow } from './shared';
import { signPosts } from './signs';
import { Town, flag, type HouseLook } from './town';

type Garden = readonly [kind: TreeKind, seed: number, x: number, y: number, size: number];

const quarter = Math.PI / 2;

/** The houses, each with where it stands and how much it is turned. */
const houses: readonly (readonly [HouseLook, x: number, y: number, turn: number])[] = [
  [{ colour: '#8c2b20', roof: '#3b3735', seed: 1 }, 17.2, 17.8, 0],
  [{ colour: '#d9a441', roof: '#8a3f2c', seed: 2, wide: 8.6 }, -18.2, 17.4, 0.06],
  [{ colour: '#e9e4d6', roof: '#43403f', seed: 3 }, 38, 18.5, 0],
  [{ colour: '#7f281e', roof: '#7c3a2a', seed: 4 }, -39, 18, 0],
  [{ colour: '#5b7684', roof: '#3b3735', seed: 5 }, 15.5, 41, quarter],
  [{ colour: '#8c2b20', roof: '#8a3f2c', seed: 6 }, -16.5, 43, -quarter],
  [{ colour: '#cfc7b2', roof: '#7c3a2a', seed: 7 }, 21, -21, Math.PI],
  [{ colour: '#8c2b20', roof: '#3b3735', seed: 8 }, -23, -23, Math.PI],
];

const picket: readonly Point[] = [
  [7, 26],
  [7, 11.2],
  [9.4, 7.6],
  [30, 7.6],
];
/** The hedges, from one end to the other, and how thick they are, in metres. */
const thick = 0.85;
const hedges: readonly { from: Point; to: Point; high?: number }[] = [
  { from: [-6.6, 30], to: [-6.6, 12.2] },
  { from: [-12.4, 6.7], to: [-32, 6.7] },
  { from: [6.6, -30], to: [6.6, -12.6] },
  { from: [12.6, -6.7], to: [34, -6.7] },
  { from: [-12.6, -6.7], to: [-30, -6.7], high: 0.85 },
  { from: [-6.6, -12.6], to: [-6.6, -30], high: 0.85 },
];
const trees: readonly Garden[] = [
  ['birch', 1, 10.6, 25, 1],
  ['birch', 2, 27, 12, 0.95],
  ['broad', 1, -10.2, 11.4, 0.92],
  ['broad', 2, -27.5, 13, 1.05],
  ['bush', 1, 11.8, 12.9, 1],
  ['bush', 2, 21.6, 12.6, 1.1],
  ['bush', 3, -13.2, 12.6, 0.9],
  ['bush', 1, -21.5, 12.4, 1.1],
  ['broad', 2, 13.5, -14, 0.9],
  ['spruce', 1, 26, 27, 1],
  ['spruce', 2, 9.8, 33, 0.9],
  ['spruce', 1, -10, 34, 1.05],
  ['birch', 2, -27, 27, 1.1],
  ['broad', 1, 34, -14, 1],
  ['birch', 1, -14.5, -13.5, 0.8],
  ['broad', 1, -33, -13, 1],
  ['spruce', 2, 31, 34, 1.1],
  ['birch', 1, 46, 11, 1],
  ['broad', 2, -48, 12, 1.1],
  ['broad', 1, 9.6, 48, 1],
  ['birch', 2, -10, 50, 1],
];
/** The street lamps, each with the way that it leans. */
const lampPosts = [
  [6, 13.5, Math.PI],
  [-6, -13.5, 0],
  [-15, 6, -quarter],
  [15, -6, quarter],
  [6, 42, Math.PI],
  [42, -6, quarter],
  [-6, -42, 0],
  [-42, 6, -quarter],
] as const;

/** The ground, whose squares are small near the crossing and large far away. */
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
function plantFar({ road }: Crossing, green: Greenery): void {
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

/** A spot for a tuft of grass, along one of the fences and hedges. */
function besideGarden(chance: () => number): Point {
  const sides = [
    ...picket.slice(1).map((to, index) => [picket[index]!, to] as const),
    ...hedges.map(({ from, to }) => [from, to] as const),
  ];
  const [[x0, y0], [x1, y1]] = sides[Math.floor(chance() * sides.length)]!;
  const part = chance();
  const off = (chance() - 0.5) * (chance() < 0.5 ? 0.35 : 1.3);
  const long = Math.hypot(x1 - x0, y1 - y0);
  return [
    x0 + (x1 - x0) * part - ((y1 - y0) / long) * off,
    y0 + (y1 - y0) * part + ((x1 - x0) / long) * off,
  ];
}

/** The shadows reach so far from the middle, with those of what stands a little outside. */
const shadowsFrom = 34;

export class CrossingPlace {
  readonly object = new THREE.Group();
  /** Where the lights of the street lamps hang, for the gardens as they are turned now. */
  lamps: readonly Lamp[] = [];
  private readonly maps: GroundMaps = { field: { value: null }, paint: { value: null } };
  private readonly gardens = new THREE.Group();
  private readonly signs = new THREE.Group();
  private readonly lights: THREE.Vector3[] = [];
  private edge: THREE.Mesh | null = null;

  /** Builds what every crossing has. */
  static async build(crossing: Crossing): Promise<CrossingPlace> {
    const place = new CrossingPlace();
    await place.lay(crossing);
    await place.plant();
    return place;
  }

  /** The edge of the forest, which one does not see from above. */
  surround(): void {
    if (this.edge !== null) return;
    this.edge = horizon();
    this.object.add(this.edge);
  }

  /** The paint and the signs of a crossing, with the gardens turned as it says. */
  async become(crossing: Crossing): Promise<void> {
    const paint = await paintMap(crossing);
    const posts = await signPosts(crossing);
    // Everything changes in the same picture.
    this.maps.paint.value?.dispose();
    this.maps.paint.value = paint;
    this.signs.traverse((part) => {
      if (part instanceof THREE.Mesh) (part.geometry as THREE.BufferGeometry).dispose();
      if (part instanceof THREE.InstancedMesh) part.dispose();
    });
    this.signs.clear();
    this.signs.add(posts);
    this.gardens.rotation.z = crossing.turned * quarter;
    this.gardens.updateMatrixWorld();
    this.lamps = this.lights.map((light): Lamp => {
      const { x, y, z } = light.clone().applyMatrix4(this.gardens.matrixWorld);
      return [x, y, z];
    });
  }

  private async lay(crossing: Crossing): Promise<void> {
    makeNoise();
    await rest();
    this.maps.field.value = await fieldMap(crossing);
    const shape = plane();
    const road = new THREE.Mesh(shape, groundMaterial(this.maps, false));
    const land = new THREE.Mesh(shape, groundMaterial(this.maps, true));
    land.position.z = 0.12;
    // What stands on the ground is drawn first and the ground under it last, so
    // that no point is worked out that something else hides.
    land.renderOrder = 2;
    road.renderOrder = 3;
    road.receiveShadow = land.receiveShadow = true;
    await rest();
    const kerb = throwsShadow(kerbs(crossing));
    await rest();
    const forest = new Greenery(shadowsFrom);
    plantFar(crossing, forest);
    await rest();
    this.object.add(road, land, kerb, await forest.object());
    this.object.add(this.gardens, this.signs);
  }

  /** The houses with their gardens, the street lamps and the flag. */
  private async plant(): Promise<void> {
    const town = new Town(shadowsFrom);
    const green = new Greenery(shadowsFrom);
    for (const house of houses) {
      await rest();
      town.house(...house);
    }
    town.fence(picket);
    const [x, y, high] = [9.6, 11.2, 8.6];
    town.pole(x, y, high);
    this.gardens.add(flag(x, y, high));
    for (const [east, north, turn] of lampPosts) {
      this.lights.push(new THREE.Vector3(...town.lamp(east, north, turn)));
    }
    for (const [index, { from, to, high: tall = 1.15 }] of hedges.entries()) {
      await rest();
      town.hedge(from, to, tall, thick);
      green.hedge(from, to, tall, thick, index + 1);
    }
    for (const [kind, seed, east, north, size] of trees) {
      await rest();
      green.tree({ kind, seed, x: east, y: north, size, turn: east * 3.7 + north });
    }
    await rest();
    green.grass(2600, besideGarden);
    await rest();
    this.gardens.add(town.object());
    await rest();
    this.gardens.add(await green.object());
  }
}
