// A crossing and what stands round it. The roads, the gardens and the forest
// are the same in every crossing, so they are built once: from one situation to
// the next only the paint and the signs change, and the gardens turn a quarter
// or more.
import {
  roads,
  type Crossing,
  type Point,
  type Post,
  type PrioritySign,
  type StreetSign,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import { crossingPictures } from '../townSigns';
import { Gardens } from './gardens';
import { Greenery, type TreeKind } from './green';
import { paintMap, type GroundMaps } from './ground';
import type { Lamp } from './lamps';
import { layLand } from './land';
import { rest } from './rest';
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
/** How wide each sign is, in metres. */
const widths: Readonly<Record<PrioritySign, number>> = { B1: 0.9, B2: 0.9, B4: 0.75 };

/** The sign of each road that has one, on its pole towards who comes, those where one walks over the roads, and the names of the streets. */
const postsOf = ({
  signs,
  post,
  walkPosts,
  streetPost,
}: Crossing): Post<PrioritySign | 'B3' | StreetSign>[] => [
  ...roads.flatMap((road) => {
    const code = signs[road];
    return code === undefined
      ? []
      : [{ signs: [{ code, wide: widths[code] }], low: 2.1, ...post(road) }];
  }),
  ...walkPosts,
  streetPost,
];

export class CrossingPlace {
  readonly object = new THREE.Group();
  private readonly maps: GroundMaps = { field: { value: null }, paint: { value: null } };
  private readonly gardens = new Gardens();
  private readonly signs = new THREE.Group();
  picture: THREE.Texture | null = null;

  /** Builds what every crossing has. */
  static async build(crossing: Crossing): Promise<CrossingPlace> {
    const place = new CrossingPlace();
    place.object.add(...(await layLand(crossing, place.maps)), place.gardens.object, place.signs);
    await place.plant();
    return place;
  }

  get lamps(): readonly Lamp[] {
    return this.gardens.lamps;
  }

  /** The paint and the signs of a crossing, with the gardens turned as it says. */
  async become(crossing: Crossing): Promise<void> {
    const paint = await paintMap(crossing);
    const { object, picture } = await signPosts(postsOf(crossing), crossingPictures);
    // Everything changes in the same picture.
    this.maps.paint.value?.dispose();
    this.maps.paint.value = paint;
    this.signs.traverse((part) => {
      if (part instanceof THREE.Mesh) (part.geometry as THREE.BufferGeometry).dispose();
      if (part instanceof THREE.InstancedMesh) part.dispose();
    });
    this.signs.clear();
    this.signs.add(object);
    this.picture = picture;
    this.gardens.turn(crossing.turned);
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
    this.gardens.object.add(flag(x, y, high));
    for (const [east, north, turn] of lampPosts) {
      this.gardens.hang(...town.lamp(east, north, turn));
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
    this.gardens.object.add(town.object());
    await rest();
    this.gardens.object.add(await green.object());
  }
}
