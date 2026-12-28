// What the country road has that a motorway has not: its fields and side roads,
// and the signs for those who come the other way. It gives them to the road
// (long-road.ts), piece after piece.
import {
  forestAt,
  offRoad,
  railsPlaces,
  railways,
  village,
  wild,
  type LongRoad,
  type Post,
} from '@teoriproffs/simulator';
import type * as THREE from 'three';

import { countryPictures } from '../../countrySigns';
import type { Woods } from '../forest';
import type { Surroundings } from '../long-road';
import { pieceLong } from '../pieces';
import { rest } from '../rest';
import { asphaltOfRoad, Part } from '../road-ground';
import { throwsShadow } from '../shared';
import { Pile } from '../solid';

import { deeperForest } from './canopy';
import { Herd } from './deer';
import { bales, layFields, pieceAt } from './fields';
import { countryLand, laySideRoad, patchMaterial } from './ground';
import { buildPlaces, plantedTrees } from './places';
import { RailwayCrossing, layBallast } from './railway';
import { forestLine, leftOf, loneTrees, mayGrow, sides, type Side } from './landscape';

/** The white posts along the edges stand so far from the side roads and the rails, in metres, and not in the village. */
const free = { road: 0.4, rails: 9 };

/** The parts of the ground by the piece of the road that they lie in. */
class Pieces {
  readonly parts: Part[] = [];
  private readonly road: LongRoad;

  constructor(road: LongRoad) {
    this.road = road;
  }

  readonly at = (s: number): Part => (this.parts[pieceAt(s)] ??= Part.along(this.road, s));

  /** What is drawn of each piece, with one material. */
  meshes(material: THREE.Material, high: number, order: number): [number, THREE.Mesh][] {
    return this.parts.flatMap((part, index): [number, THREE.Mesh][] =>
      part.empty ? [] : [[index, part.mesh(material, high, order)]],
    );
  }
}

/** The forest of the country road, and the trees that stand alone. */
function woodsAlong(road: LongRoad): Woods {
  const strip = road.asphalt[0]!;
  return {
    grows: (s, d, lot) => {
      const side: Side = d > 0 ? 'left' : 'right';
      const out = side === 'left' ? d - strip.left(s) : strip.right(s) - d;
      return lot < forestAt(s) && mayGrow(side, s, out);
    },
    trees: [...loneTrees(), ...plantedTrees()],
    edges: sides.map((side) => forestLine(side).map(([s, out]) => [s, leftOf(side, s, out)])),
  };
}

/** The signs for those who come the other way, and for those who come out of a side road. */
export function otherPosts({ line, sideRoads = [] }: LongRoad): Post<string>[] {
  const triangle = { wide: 1.1, low: 1.6 };
  /** A sign on the right of those who come towards the learner. */
  const towards = (s: number, code: string, wide: number, low: number, out = 1.5): Post<string> => {
    const { x, y, angle } = line.at(s, leftOf('left', s, out));
    return { signs: [{ code, wide }], low, at: [x, y], angle: angle + Math.PI };
  };
  const warned = 240;
  const rails = Object.values(railways).flatMap(({ at, barriers }) => [
    towards(at + railsPlaces.signal, 'A39', 1.2, 2.2, 1),
    towards(at + warned, barriers ? 'A35' : 'A36', triangle.wide, triangle.low),
    ...[3, 2, 1].map((left) => towards(at + (warned * left) / 3, `A38-${String(left)}`, 0.3, 0.6)),
  ]);
  const comesOut = sideRoads
    .filter(({ long }) => long > 100)
    .map(({ at, side, half }): Post<string> => {
      const way = side === 'right' ? 1 : -1;
      const { x, y, angle } = line.at(at + way * (half + 1.6), leftOf(side, at, 5.5));
      return {
        signs: [{ code: 'B1', wide: 0.9 }],
        low: 1.7,
        at: [x, y],
        angle: angle + (way * Math.PI) / 2,
      };
    });
  return [
    ...rails,
    ...comesOut,
    towards(village.from, 'E6', 2, 1.6, 2.1),
    towards(village.from - 0.1, 'C31 80', 0.8, 1.8, 0.6),
    towards(village.to, 'E5', 2, 1.6, 2.1),
    towards(village.to - 0.1, 'C31 50', 0.8, 1.8, 0.6),
  ];
}

/** Everything that the country road has of its own. */
export async function countrySurroundings(road: LongRoad): Promise<Surroundings> {
  const count = Math.ceil(road.line.length / pieceLong);
  const [things, above] = [0, 1].map(() =>
    Array.from({ length: count }, (): THREE.Object3D[] => []),
  ) as [THREE.Object3D[][], THREE.Object3D[][]];
  const put = (all: readonly (readonly [number, THREE.Object3D])[], to = things): void => {
    for (const [index, thing] of all) to[Math.min(index, count - 1)]!.push(thing);
  };

  const [patches, roads] = [new Pieces(road), new Pieces(road)];
  layFields(road, patches.at);
  await rest();
  const crossings = Object.values(railways).map((railway) => {
    layBallast(patches.at(railway.at), road, railway);
    const crossing = new RailwayCrossing(road, railway);
    put(crossing.objects.map((object) => [pieceAt(railway.at), object] as const));
    return { at: railway.at, crossing };
  });
  await rest();
  const places = await buildPlaces(road, patches.at);
  put(places.things);
  for (const one of road.sideRoads ?? []) laySideRoad(roads.at(one.at), road, one);
  put(patches.meshes(patchMaterial(), 0, 2));
  put(roads.meshes(asphaltOfRoad(), 0, 3));
  await rest();

  const piles: Pile[] = [];
  for (const { s, shape, look, at } of bales(road)) {
    (piles[pieceAt(s)] ??= new Pile()).add(shape, look, at);
  }
  put(piles.flatMap((pile, index) => [[index, throwsShadow(pile.mesh())] as const]));
  await rest();

  const herd = await Herd.build(road);
  put([[pieceAt(wild.at), herd.object]]);
  await rest();
  put(await deeperForest(), above);

  const isByRails = (s: number): boolean =>
    Object.values(railways).some(({ at }) => Math.abs(s - at) < free.rails);
  return {
    land: countryLand(road),
    woods: woodsAlong(road),
    hasPost: (s, d) =>
      (s < village.from || s > village.to) && offRoad(road, s, d) > free.road && !isByRails(s),
    pictures: countryPictures,
    posts: otherPosts(road),
    things,
    above,
    lamps: places.lamps,
    show: ({ rails, animals }, clock, high) => {
      const moves = crossings.map(({ at, crossing }) =>
        crossing.show(rails?.at === at ? rails : undefined, clock),
      );
      return [herd.show(animals, high), ...moves].some(Boolean);
    },
  };
}
