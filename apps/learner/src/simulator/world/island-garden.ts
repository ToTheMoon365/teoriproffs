// What stands on a small world (island.ts): the houses, the trees and the flag
// of the app's own world, as small as toys, so that the road stays the largest.
import * as THREE from 'three';

import type { AnyPlace } from '@teoriproffs/simulator';

import { Greenery, type TreeKind } from './green';
import { random } from './random';
import { flag, Town } from './town';

/** How large the houses and what grows are, of how large they really are. */
const [homes, plants] = [0.52, 0.62];
/** Everything throws a shadow, however far from the middle it is. */
const everywhere = 200;

const walls = { red: '#8c2b20', yellow: '#d9a441', white: '#e9e4d6', blue: '#5b7684' } as const;
const roofs = { black: '#3b3735', red: '#8a3f2c' } as const;
/** The house behind the crossing and the one to its left, which every other look has trees in place of. */
const houses = [
  [walls.red, roofs.black, walls.yellow, roofs.red],
  [walls.white, roofs.black, walls.red, roofs.red],
  [walls.blue, roofs.black, walls.red, roofs.black],
  [walls.red, roofs.red, walls.white, roofs.black],
  [walls.yellow, roofs.black, walls.blue, roofs.red],
  [walls.red, roofs.black, walls.white, roofs.red],
] as const;
const trees = ['broad', 'birch', 'spruce'] as const;

interface Garden {
  readonly kind: NonNullable<AnyPlace['kind']>;
  readonly radius: number;
  readonly look: number;
  /** How far a point is from the road and its pavement, in metres. */
  readonly free: (x: number, y: number) => number;
  /** Whether something at a point would stand before the road. */
  readonly before: (x: number, y: number) => boolean;
  /** Where the middle of a roundabout is, seen from the middle of the small world. */
  readonly ring: readonly [number, number];
}

/** Everything is built as large as it is, and stands there smaller. */
async function smaller(
  scale: number,
  build: (town: Town, green: Greenery) => void,
): Promise<THREE.Group> {
  const [town, green] = [new Town(everywhere), new Greenery(everywhere)];
  build(town, green);
  const group = new THREE.Group();
  group.add(town.object(), await green.object());
  group.scale.setScalar(scale);
  return group;
}

/** Plants a tree at a place in the measures of the small world. */
const plant = (
  green: Greenery,
  kind: TreeKind,
  seed: number,
  [x, y]: readonly [number, number],
  size: number,
): void => {
  green.tree({ kind, seed, x: x / plants, y: y / plants, size, turn: x * 3 + y });
};

/** Two corners of a crossing with a house or trees, and two with bushes, over which one sees the road. */
async function atCrossing({ radius, look }: Garden): Promise<THREE.Group> {
  const all = new THREE.Group();
  const [wall, roof, otherWall, otherRoof] = houses[look % houses.length]!;
  const wood = look % 3 === 1;
  all.add(
    await smaller(homes, (town) => {
      const seed = look + 1;
      const home = { colour: wall, roof, seed, wide: 8.2 };
      town.house(home, 9.4 / homes, 9.5 / homes, 0);
      if (wood) return;
      const other = { colour: otherWall, roof: otherRoof, seed: seed + 3, wide: 7.4 };
      town.house(other, -9.5 / homes, 9.4 / homes, look % 2 === 0 ? 0 : Math.PI / 2);
    }),
    await smaller(plants, (town, green) => {
      const [first, second, third] = [0, 1, 2].map((more) => trees[(look + more) % 3]!);
      plant(green, first!, 1, [13.3, 7.1], 0.8);
      plant(green, 'bush', 1, [7.2, 7.4], 0.8);
      if (wood) {
        plant(green, second!, 2, [-9.4, 9.2], 1);
        plant(green, third!, 1, [-12.4, 7.6], 0.85);
        plant(green, 'bush', 1, [-7.4, 12], 1.1);
      } else {
        plant(green, second!, 1, [-7.4, 13.2], 0.75);
        plant(green, 'bush', 3, [-7.3, 7.3], 0.8);
      }
      plant(green, 'bush', 1, [12.2, -7.6], 1.1);
      plant(green, 'bush', 2, [8, -10.6], 0.95);
      plant(green, 'bush', 3, [10.6, -9.6], 0.8);
      plant(green, 'bush', 2, [-12.4, -7.7], 1);
      plant(green, 'bush', 1, [-8, -11.6], 1.1);
      plant(green, 'bush', 3, [-9.8, -9.6], 0.75);
      green.grass(500, (chance) => {
        for (;;) {
          const [x, y] = [(chance() * 2 - 1) * radius, (chance() * 2 - 1) * radius];
          const corner = Math.min(Math.abs(x), Math.abs(y)) > 6.7;
          if (corner && Math.hypot(x, y) < radius - 0.5) return [x / plants, y / plants];
        }
      });
      if (look % 2 === 0) town.pole(7 / plants, 13 / plants, 9);
      else plant(green, 'bush', 2, [7.3, 13.2], 1);
    }),
  );
  if (look % 2 === 0) {
    const [flies, holder] = [flag(7 / plants, 13 / plants, 9), new THREE.Group()];
    holder.add(flies);
    holder.scale.setScalar(plants);
    all.add(holder);
  }
  return all;
}

/** What grows on the island of a roundabout: its size, and where it stands from the middle. */
const onRing = [
  ['birch', 1, -1.6, 1.8, 0.85],
  ['birch', 2, 2.2, 0.6, 0.75],
  ['bush', 1, 0.4, -2.6, 0.9],
  ['bush', 2, -3.2, -1, 0.8],
  ['bush', 3, 3.4, -2, 0.7],
] as const;

/** Trees and bushes where no road is, and birches on the island of a roundabout. */
function besideRoad({ kind, radius, look, free, before, ring }: Garden): Promise<THREE.Group> {
  const chance = random(look + 11);
  const anywhere = (some: () => number, within: number): [number, number] => {
    const [angle, far] = [some() * 2 * Math.PI, Math.sqrt(some()) * within];
    return [Math.cos(angle) * far, Math.sin(angle) * far];
  };
  return smaller(plants, (_, green) => {
    if (kind === 'roundabout') {
      const [x0, y0] = ring;
      for (const [tree, seed, x, y, size] of onRing) {
        // Nothing stands half outside the small world.
        if (Math.hypot(x + x0, y + y0) > radius - 1.6) continue;
        plant(green, tree, seed, [x + x0, y + y0], size);
      }
      // The grass of an island that is only a part of the piece would hang in the air beside it.
      if (x0 === 0 && y0 === 0) {
        green.grass(500, (some) => {
          const [x, y] = anywhere(some, 6.6);
          return [x / plants, y / plants];
        });
      }
    }
    const stand: [x: number, y: number, room: number][] = [];
    for (let tries = 0; tries < 4000 && stand.length < 70; tries += 1) {
      const [x, y] = anywhere(chance, radius - 1.1);
      const room = free(x, y);
      if (room < 2.2 || stand.some(([x1, y1, r]) => Math.hypot(x - x1, y - y1) < r)) continue;
      const low = room < 3 || before(x, y);
      const tree = low ? 'bush' : trees[Math.floor(chance() * 2.99)]!;
      const seed = 1 + Math.floor(chance() * (low ? 3 : 2));
      plant(green, tree, seed, [x, y], (low ? 0.8 : 0.72) + chance() * 0.4);
      stand.push([x, y, low ? 1.9 : 3.2]);
    }
    green.grass(700, (some) => {
      for (let tries = 0; ; tries += 1) {
        const [x, y] = anywhere(some, radius - 0.5);
        if (free(x, y) > 0.5 || tries > 200) return [x / plants, y / plants];
      }
    });
  });
}

export const gardenOf = (garden: Garden): Promise<THREE.Group> =>
  garden.kind === 'crossing' ? atCrossing(garden) : besideRoad(garden);
