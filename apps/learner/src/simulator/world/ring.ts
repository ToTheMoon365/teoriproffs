// A roundabout and what stands round it, built once: every roundabout with one
// lane has the same roads, paint and signs, so from one situation to the next
// only the gardens turn a quarter or more.
import { roads, type Point, type Roundabout } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { ringPictures } from '../townSigns';
import { Gardens } from './gardens';
import { Greenery, type TreeKind } from './green';
import { paintMap, type GroundMaps } from './ground';
import type { Lamp } from './lamps';
import { layLand } from './land';
import { random } from './random';
import { rest } from './rest';
import { signPosts } from './signs';
import { Town, type HouseLook } from './town';

const quarter = Math.PI / 2;

/** The houses, one in each corner between two roads and one farther out beside each road. */
const looks: readonly HouseLook[] = [
  { colour: '#8c2b20', roof: '#3b3735', seed: 1 },
  { colour: '#e9e4d6', roof: '#43403f', seed: 2 },
  { colour: '#d9a441', roof: '#8a3f2c', seed: 3 },
  { colour: '#5b7684', roof: '#3b3735', seed: 4 },
  { colour: '#cfc7b2', roof: '#7c3a2a', seed: 5 },
  { colour: '#8c2b20', roof: '#8a3f2c', seed: 6 },
  { colour: '#7f281e', roof: '#7c3a2a', seed: 7 },
  { colour: '#d9a441', roof: '#3b3735', seed: 8, wide: 8.6 },
];
/** How far from the middle the houses of the corners stand, to each side, in metres. */
const corner = 21.2;
type Stands = readonly [look: HouseLook, x: number, y: number, turn: number];
const houses: readonly Stands[] = [
  [looks[0]!, corner, corner, 0],
  [looks[1]!, -corner, corner, 0],
  [looks[2]!, -corner, -corner, Math.PI],
  [looks[3]!, corner, -corner, Math.PI],
  [looks[4]!, 15.5, 47, quarter],
  [looks[5]!, -47, 16, 0],
  [looks[6]!, -15.5, -47, -quarter],
  [looks[7]!, 47, -16, Math.PI],
];

/** What grows on the island: the kind, its seed, the angle, how far out it stands as a part of the island, and its size. */
const onIsland: readonly (readonly [TreeKind, number, number, number, number])[] = [
  ['birch', 1, 1.1, 0.24, 0.72],
  ['birch', 2, 3.4, 0.3, 0.62],
  ['broad', 1, 5.2, 0.28, 0.5],
  ['bush', 1, 0.3, 0.62, 0.8],
  ['bush', 2, 2.2, 0.6, 0.72],
  ['bush', 3, 4.3, 0.62, 0.85],
  ['bush', 1, 5.9, 0.66, 0.66],
  ['bush', 2, 3.2, 0.7, 0.6],
];

/** Who drives comes from far out, so the shadows reach so far from the middle, in metres. */
const shadowsFrom = 56;

export class RingPlace {
  readonly object = new THREE.Group();
  picture: THREE.Texture | null = null;
  private readonly gardens = new Gardens();

  static async build(ring: Roundabout): Promise<RingPlace> {
    const place = new RingPlace();
    const maps: GroundMaps = { field: { value: null }, paint: { value: await paintMap(ring) } };
    const land = await layLand(ring, maps);
    const { object, picture } = await signPosts(ring.posts, ringPictures);
    place.picture = picture;
    place.object.add(...land, object, place.gardens.object);
    await place.plant(ring);
    return place;
  }

  get lamps(): readonly Lamp[] {
    return this.gardens.lamps;
  }

  /** The gardens turned as this roundabout says. */
  become({ turned }: Roundabout): void {
    this.gardens.turn(turned);
  }

  private async plant(ring: Roundabout): Promise<void> {
    const { outer, island, on } = ring;
    const town = new Town(shadowsFrom);
    const green = new Greenery(shadowsFrom);
    for (const house of houses) {
      await rest();
      town.house(...house);
    }
    // Three street lamps on each road, which lean out over it.
    for (const [number, road] of roads.entries()) {
      const out = (number - 1) * quarter;
      for (const [far, aside] of [
        [outer + 11.5, 9.6],
        [outer + 24, -4.8],
        [outer + 38, 4.6],
      ] as const) {
        const lean = out - Math.sign(aside) * quarter;
        this.gardens.hang(...town.lamp(...on(road, far, aside), lean));
      }
    }
    for (const [kind, seed, angle, part, size] of onIsland) {
      await rest();
      const [x, y] = [Math.cos(angle) * island * part, Math.sin(angle) * island * part];
      green.tree({ kind, seed, x, y, size, turn: angle * 3 });
    }
    for (const tree of treesRound(ring)) {
      await rest();
      green.tree(tree);
    }
    green.grass(900, (chance): Point => {
      const angle = chance() * 2 * Math.PI;
      const far = Math.sqrt(chance()) * (island - 0.3);
      return [Math.cos(angle) * far, Math.sin(angle) * far];
    });
    await rest();
    this.gardens.object.add(town.object());
    await rest();
    this.gardens.object.add(await green.object());
  }
}

/** The trees round a roundabout: anywhere but on its roads, at its houses and close to each other. */
function treesRound({ road, outer }: Roundabout): Parameters<Greenery['tree']>[0][] {
  const chance = random(4);
  const trees: Parameters<Greenery['tree']>[0][] = [];
  for (let tries = 0; tries < 900 && trees.length < 46; tries += 1) {
    const angle = chance() * 2 * Math.PI;
    const far = outer + 8.5 + chance() * 36;
    const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far];
    const near = (others: readonly Point[], least: number): boolean =>
      others.some(([x1, y1]) => Math.hypot(x - x1, y - y1) < least);
    if (road(x, y) < 5.6) continue;
    if (
      near(
        houses.map(([, x1, y1]): Point => [x1, y1]),
        7.8,
      )
    )
      continue;
    if (
      near(
        trees.map((tree): Point => [tree.x, tree.y]),
        4.4,
      )
    )
      continue;
    const kind = chance();
    trees.push({
      kind: kind < 0.3 ? 'birch' : kind < 0.62 ? 'broad' : kind < 0.84 ? 'spruce' : 'bush',
      seed: 1 + Math.floor(chance() * 2),
      x,
      y,
      size: 0.85 + chance() * 0.3,
      turn: chance() * 6,
    });
  }
  return trees;
}
