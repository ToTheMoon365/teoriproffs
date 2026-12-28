// What people have built beside the country road: the farm at the end of its
// road, the station at the first railway, and the village with its church. The
// road (surroundings.ts) gets all of it piece by piece.
import { railways, sideRoads, village, type LongRoad, type Point } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { Greenery } from '../green';
import type { Lamp } from '../lamps';
import { rest } from '../rest';
import type { Part } from '../road-ground';
import { flag, type HouseLook } from '../town';

import { Buildings } from './buildings';
import { pieceAt } from './fields';
import { layPath, layYard } from './ground';
import type { LoneTree } from './landscape';
import { endsBefore, paths } from './villagers';

const houses = {
  red: { colour: '#8c2b20', roof: '#3b3735' },
  yellow: { colour: '#d9a441', roof: '#8a3f2c' },
  white: { colour: '#e9e4d6', roof: '#43403f' },
  dark: { colour: '#7f281e', roof: '#7c3a2a' },
  blue: { colour: '#5b7684', roof: '#3b3735' },
  sand: { colour: '#cfc7b2', roof: '#8a3f2c' },
} as const;
type Colours = keyof typeof houses;

/** A house beside the road: how far along it, how far to the left of its line, how wide it is, and how far it is turned from facing the road. */
interface Lot {
  readonly s: number;
  readonly d: number;
  readonly look: Colours;
  readonly wide?: number;
  readonly turn?: number;
  /** What its garden has towards the road. */
  readonly edge?: 'hedge' | 'fence';
}

/** The village: the houses beside the road, and a row behind them. */
const lots: readonly Lot[] = [
  { s: 2928, d: -15.5, look: 'red', edge: 'hedge' },
  { s: 2957, d: -17.5, look: 'yellow', wide: 8.4, edge: 'fence' },
  { s: 2987, d: -15, look: 'white', wide: 10.4, edge: 'hedge' },
  { s: 3018, d: -18, look: 'dark', edge: 'hedge' },
  { s: 3048, d: -15.5, look: 'blue', wide: 8.4, edge: 'fence' },
  { s: 3080, d: -18, look: 'yellow', wide: 11, edge: 'hedge' },
  { s: 3112, d: -16, look: 'red', edge: 'hedge' },
  { s: 3143, d: -17.5, look: 'sand', wide: 8.4, edge: 'hedge' },
  { s: 3174, d: -15.5, look: 'dark', edge: 'hedge' },
  { s: 3206, d: -17, look: 'white', edge: 'hedge' },
  { s: 3238, d: -16, look: 'red', edge: 'hedge' },
  { s: 2934, d: 20, look: 'white', wide: 8.4, edge: 'hedge' },
  { s: 2964, d: 21.5, look: 'red', edge: 'fence' },
  { s: 2995, d: 20, look: 'sand', wide: 10.4, edge: 'hedge' },
  { s: 3128, d: 20.5, look: 'yellow', edge: 'hedge' },
  { s: 3160, d: 21.5, look: 'blue', wide: 8.4, edge: 'hedge' },
  { s: 3192, d: 20, look: 'red', edge: 'hedge' },
  { s: 3224, d: 21, look: 'white', edge: 'hedge' },
  { s: 2944, d: -45, look: 'sand', turn: 0.2 },
  { s: 2980, d: -48, look: 'red', turn: -1.4 },
  { s: 3026, d: -46, look: 'blue', turn: 0.1, wide: 8.4 },
  { s: 3068, d: -49, look: 'dark', turn: -0.2 },
  { s: 3106, d: -46, look: 'white', turn: 1.5 },
  { s: 3152, d: -48, look: 'yellow', turn: 0.15 },
  { s: 3200, d: -47, look: 'red', turn: -0.1 },
  { s: 2950, d: 50, look: 'dark', turn: -0.2 },
  { s: 2988, d: 53, look: 'yellow', turn: 1.45, wide: 8.4 },
  { s: 3142, d: 51, look: 'red', turn: 0.2 },
  { s: 3186, d: 53, look: 'white', turn: -1.5 },
];
/** The church with the wall round its yard, and how far it is between two street lamps. */
const church = { s: 3063, d: 47, from: 3029, to: 3102, near: 13.5, far: 70 } as const;
const lampEvery = 33;
/** How far from the line of the road the gardens end, and where the street lamps stand, to the right and to the left. */
const front = { right: -6.4, left: 10, lamps: -4.4 };
/** The driveway of a house: how wide it is, and how far beside the middle of the house. */
const drive = { wide: 3.4, beside: 9.6 };
/** The paths for those who walk are laid in pieces that are so long and reach over each other a little, in metres. */
const walked = { each: 40, over: 0.5 };

/** The trees in the gardens, round the church, at the farm and at the station. */
export function plantedTrees(): LoneTree[] {
  const trees: LoneTree[] = [];
  const plant = (kind: LoneTree['kind'], s: number, d: number, size: number): void => {
    trees.push({ kind, s, d, size });
  };
  lots.forEach(({ s, d }, index) => {
    const behind = Math.sign(d) * 10.5;
    const size = 0.62 + ((index * 7) % 5) * 0.06;
    plant(index % 3 === 0 ? 'birch' : 'broad', s - 9, d + behind * 0.85, size);
    if (index % 2 === 0) plant('bush', s + 3.4, d - Math.sign(d) * 6, 0.8);
    if (index % 3 === 1) plant('broad', s + 6, d + behind, size * 0.9);
  });
  for (let s = church.from + 5; s < church.to; s += 11) {
    plant('broad', s, church.far - 2.5, 1.05);
    if (Math.abs(s - church.s + 8) > 9) plant('birch', s, church.near + 3.5, 0.74);
  }
  // An old tree by the farm house, and birches along the road to it.
  plant('broad', 1374, -86, 1.25);
  plant('broad', 1437, -118, 1.1);
  for (let d = -20; d > -84; d -= 12.5) {
    plant('birch', sideRoads.farm.at - 6.4, d, 0.86);
    plant('birch', sideRoads.farm.at + 6.4, d - 6, 0.82);
  }
  plant('broad', 1902, 42, 1);
  plant('birch', 1909, 84, 0.95);
  plant('birch', 1905, 92, 0.85);
  return trees;
}

/** Everything of the three places, piece after piece of the road, and where their lamps hang. */
export interface Places {
  readonly things: readonly (readonly [piece: number, thing: THREE.Object3D])[];
  readonly lamps: readonly Lamp[];
}

/** Builds the three places. `yardAt` gives the part of the ground for a place along the road. */
export async function buildPlaces(road: LongRoad, yardAt: (s: number) => Part): Promise<Places> {
  const { line } = road;
  const lamps: Lamp[] = [];
  const [towns, greens] = [new Map<number, Buildings>(), new Map<number, Greenery>()];
  const townAt = (s: number): Buildings => {
    const town = towns.get(pieceAt(s)) ?? new Buildings(Infinity);
    towns.set(pieceAt(s), town);
    return town;
  };
  const greenAt = (s: number): Greenery => {
    const green = greens.get(pieceAt(s)) ?? new Greenery(0);
    greens.set(pieceAt(s), green);
    return green;
  };
  const at = (s: number, d: number): Point => {
    const { x, y } = line.at(s, d);
    return [x, y];
  };
  const angleAt = (s: number): number => line.at(s).angle;
  const yard = (s: number, d: number, long: number, wide: number, turn = 0): void => {
    layYard(yardAt(s), at(s, d), [long, wide], angleAt(s) + turn);
  };
  /** A path from the road and out to a place on its side. */
  const path = (s: number, way: number, d: number, wide: number): void => {
    const { left, right } = road.asphalt[0]!;
    layPath(yardAt(s), at(s, way > 0 ? left(s) + 0.3 : right(s) - 0.3), at(s, d), wide);
  };
  const house = (
    { s, d, look, wide = 9.2, turn = 0 }: Lot,
    seed: number,
    more: Partial<HouseLook> = {},
  ): void => {
    // Its front faces the road.
    const faces = angleAt(s) + (d > 0 ? 0 : Math.PI) + turn;
    townAt(s).house({ ...houses[look], seed, wide, ...more }, ...at(s, d), faces);
  };
  const hedge = (s0: number, d0: number, s1: number, d1: number, seed: number): void => {
    const [from, to] = [at(s0, d0), at(s1, d1)];
    townAt(s0).hedge(from, to, 1.15, 0.75);
    greenAt(s0).hedge(from, to, 1.15, 0.75, seed);
  };

  lots.forEach((lot, index) => {
    const { s, d, wide = 9.2, edge } = lot;
    house(lot, index);
    if (edge === undefined) return;
    const way = Math.sign(d);
    const line0 = way < 0 ? front.right : front.left;
    const beside = s + drive.beside;
    path(beside, way, d + way * 2, drive.wide);
    const [from, to] = [s - wide / 2 - 5.2, beside - drive.wide / 2 - 0.4];
    if (edge === 'hedge') {
      hedge(from, line0, to, line0, index);
      hedge(from, line0 + way * 0.6, from, d + way * 7, index + 40);
    } else {
      const points = [at(from, d + way * 7), at(from, line0), at(to, line0)];
      townAt(s).fence(points);
    }
  });
  await rest();

  const ends = line.length - endsBefore;
  for (let s = village.from + paths.begins; s < ends - 2; s += walked.each) {
    const to = Math.min(s + walked.each + walked.over, ends);
    for (const d of [paths.right, paths.left]) {
      layPath(yardAt(s), at(s, d), at(to, d), paths.wide, false);
    }
  }

  // The church in its yard, with an opening in the wall before its path.
  const { s, d, from, to, near, far } = church;
  townAt(s).church(...at(s, d), angleAt(s));
  const gate = s - 17.5;
  path(gate, 1, d + 2, 3.2);
  const wall = [
    [gate - 2, near],
    [from, near],
    [from, far],
    [to, far],
    [to, near],
    [gate + 2, near],
  ] as const;
  townAt(s).wall(wall.map(([along, aside]) => at(along, aside)));
  const pole = at(2977, 27);
  townAt(2977).pole(...pole, 9.5);
  const flies = flag(...pole, 9.5);
  for (let along = village.from + 14; along < line.length - 20; along += lampEvery) {
    lamps.push(townAt(along).lamp(...at(along, front.lamps), angleAt(along) + Math.PI / 2));
  }
  await rest();

  // The farm: its house, its barns and its silo round a yard of gravel.
  const farm = sideRoads.farm.at;
  yard(farm + 6, -108, 52, 34);
  house({ s: farm - 21, d: -97, look: 'white', turn: -Math.PI / 2, wide: 10.4 }, 3);
  const farmTown = townAt(farm);
  farmTown.barn(...at(farm + 16, -128), angleAt(farm) + Math.PI, 27);
  farmTown.barn(...at(farm + 40, -104), angleAt(farm) - Math.PI / 2, 17, 8.4);
  farmTown.silo(...at(farm - 5.5, -128));
  farmTown.silo(...at(farm - 10.4, -127), 9);
  await rest();

  // The station: its yellow house, and a platform along the rails.
  const rails = railways.barriers.at;
  const station = rails + 15.5;
  house({ s: station, d: 56, look: 'yellow', turn: -Math.PI / 2, wide: 14 }, 5);
  yard(station + 14, 56, 13, 46);
  yard(sideRoads.station.at - 5, 66, 9, 8);
  lamps.push(
    ...townAt(station).platform(...at(rails + 1.7, 72), angleAt(rails) - Math.PI / 2, 84, 4.4),
  );
  await rest();

  const things: [number, THREE.Object3D][] = [[pieceAt(2977), flies]];
  for (const [piece, town] of towns) {
    for (const part of [...town.object().children]) things.push([piece, part]);
    await rest();
  }
  for (const [piece, green] of greens) {
    for (const part of [...(await green.object()).children]) things.push([piece, part]);
  }
  return { things, lamps };
}
