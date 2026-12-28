// The forest along a road. Its trees are a few that stand at many places, and
// behind them is the edge of a deeper forest as a picture.
import { offRoad, type LongRoad, type Point, type Strip } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { Greenery, horizon, type TreeKind } from './green';
import { pieceLong, type Piece } from './pieces';
import { random } from './random';
import { rest } from './rest';

/** The trees that the forest is made of: the kind, the number that it grows from, and how many of a hundred are like it. */
const trees: readonly (readonly [kind: TreeKind, seed: number, share: number])[] = [
  ['spruce', 1, 30],
  ['spruce', 2, 25],
  ['birch', 1, 17],
  ['broad', 1, 16],
  ['bush', 2, 12],
];
/** How near the asphalt a tree may stand, how far into the forest one sees them, and how far apart they are, in metres. */
const [nearest, deepest, apart] = [11.5, 30, 3.7];
/** How many places are tried for each hundred metres of the road. */
const tries = 190;
/** Where the picture of the deeper forest stands, in metres from the asphalt, and how high it is. */
const wall = { out: 34, high: 15, every: 10, round: 1068 };

/** How many of the cards with leaves a tree keeps far away, of 1, and how much larger each of them is. A spruce shows its branches from farther away. */
const simple = {
  spruce: { keeps: 0.55, grows: 1.2 },
  leafy: { keeps: 0.3, grows: 1.6 },
} as const;

/** A tree as what is drawn of it: its leaves, and its wood when it has any. */
interface TreeShape {
  readonly leaves: THREE.Mesh;
  readonly wood?: THREE.Mesh | undefined;
}

async function shapeOf(kind: TreeKind, seed: number): Promise<TreeShape> {
  const one = new Greenery(0);
  one.tree({ kind, seed, x: 0, y: 0, size: 1 }, true);
  const { children } = await one.object();
  const parts = children.filter((part): part is THREE.Mesh => part instanceof THREE.Mesh);
  // The leaves have places in a picture, and the wood has none.
  const [leaves, wood] = [true, false].map((is) =>
    parts.find(({ geometry }) => geometry.hasAttribute('uv') === is),
  );
  if (leaves === undefined) throw new Error(`A tree has no leaves: ${kind}`);
  return { leaves, wood };
}

/** The leaves of a tree as one sees them from far away: some of its cards, and larger ones. */
export function simplified(
  shape: THREE.BufferGeometry,
  { keeps, grows }: { readonly keeps: number; readonly grows: number },
): THREE.BufferGeometry {
  const kept: number[] = [];
  for (let card = 0; card < shape.getAttribute('position').count / 4; card += 1) {
    // The golden ratio takes them from everywhere in the tree.
    if ((card * 0.618034) % 1 < keeps) kept.push(card);
  }
  /** The values of the kept cards, of which each point has so many. */
  const only = (values: THREE.TypedArray, each: number): THREE.TypedArray => {
    const all = values.slice(0, kept.length * each * 4);
    kept.forEach((card, index) => {
      all.set(values.subarray(card * each * 4, (card + 1) * each * 4), index * each * 4);
    });
    return all;
  };
  const less = new THREE.BufferGeometry();
  const shared = new Map<THREE.InterleavedBuffer, THREE.InterleavedBuffer>();
  for (const [name, from] of Object.entries(shape.attributes)) {
    const { itemSize, normalized } = from;
    if (from instanceof THREE.InterleavedBufferAttribute) {
      const { data, offset } = from;
      const own =
        shared.get(data) ?? new THREE.InterleavedBuffer(only(data.array, data.stride), data.stride);
      shared.set(data, own);
      less.setAttribute(
        name,
        new THREE.InterleavedBufferAttribute(own, itemSize, offset, normalized),
      );
    } else {
      const all = only(from.array, itemSize);
      less.setAttribute(name, new THREE.BufferAttribute(all, itemSize, normalized));
    }
  }
  const places = less.getAttribute('position');
  for (let point = 0; point < places.count; point += 4) {
    for (let axis = 0; axis < 3; axis += 1) {
      const corners = [0, 1, 2, 3].map((corner) => places.getComponent(point + corner, axis));
      const middle = corners.reduce((sum, value) => sum + value, 0) / 4;
      corners.forEach((value, corner) => {
        places.setComponent(point + corner, axis, middle + (value - middle) * grows);
      });
    }
  }
  less.setIndex(kept.flatMap((_, card) => [0, 1, 2, 0, 2, 3].map((corner) => card * 4 + corner)));
  return less;
}

/** A stretch of land beside the asphalt, from the right to the left of the road's line, and whether it is a meadow between two roads. */
type Field = readonly [from: number, to: number, isMeadow: boolean];

/** The fields beside the strips of asphalt that are there, from the right: outside them, and between two with room for trees. */
function fieldsOf(strips: readonly Strip[], s: number): Field[] {
  const [first, last] = [strips[0]!, strips.at(-1)!];
  const gaps = strips.slice(1).flatMap((strip, index): Field[] => {
    const [from, to] = [strips[index]!.left(s), strip.right(s)];
    return to - from > 2 * nearest + 2 ? [[from, to, true]] : [];
  });
  return [
    [first.right(s) - deepest, first.right(s), false],
    ...gaps,
    [last.left(s), last.left(s) + deepest, false],
  ];
}

/** In a meadow between two roads some small groves stand, so that one sees from the one road to the other. */
const isGrove = (s: number, d: number): boolean => Math.sin(s / 9 + 2) + Math.cos(d / 7) > 1.25;

/** A tree at a place: its kind, how far along the road it stands and how far to the left of its line, and how large it is. */
interface Tree {
  readonly kind: TreeKind;
  readonly s: number;
  readonly d: number;
  readonly size: number;
}

/** Where the forest of a road grows, when it does not stand beside all of it. */
export interface Woods {
  /** Whether one of the trees along the road stands there. `lot` is a number of its own from 0 to 1. */
  readonly grows: (s: number, d: number, lot: number) => boolean;
  /** The trees that stand elsewhere. */
  readonly trees: readonly Tree[];
  /** The edges of the deeper forest, each as points along the road and to the left of its line. */
  readonly edges: readonly (readonly Point[])[];
}

/** Where a road has its trees, for each piece of it: the number of the tree, and how it stands there. */
function plantAlong(
  road: LongRoad,
  stretches: readonly (readonly Strip[])[],
  woods?: Woods,
): THREE.Matrix4[][][] {
  const chance = random(17);
  const count = Math.ceil(road.line.length / pieceLong);
  const turned = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 0, 1);
  return Array.from({ length: count }, (_, piece) => {
    const all: THREE.Matrix4[][] = trees.map(() => []);
    const taken: (readonly [x: number, y: number])[] = [];
    const plant = (kind: number, [x, y]: Point, size: number): void => {
      turned.setFromAxisAngle(up, chance() * 6.283);
      all[kind]!.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, y, -0.1),
          turned,
          new THREE.Vector3(size, size, size),
        ),
      );
    };
    for (let index = 0; index < tries; index += 1) {
      const s = (piece + chance()) * pieceLong;
      const strips = stretches.find(([strip]) => s >= strip!.from && s <= strip!.to);
      if (strips === undefined) continue;
      const fields = fieldsOf(strips, s);
      const [from, to, isMeadow] = fields[Math.floor(chance() * fields.length)]!;
      const d = from + chance() * (to - from);
      const off = offRoad(road, s, d);
      // The edge of the forest is thick, and one sees fewer of the trees behind it.
      const isDeep = !isMeadow && (off > deepest || (off > 19 && chance() < 0.45));
      if (off < nearest || isDeep || (isMeadow && !isGrove(s, d))) continue;
      if (woods?.grows(s, d, chance()) === false) continue;
      const { x, y } = road.line.at(s, d);
      if (taken.some(([x1, y1]) => Math.hypot(x - x1, y - y1) < apart)) continue;
      taken.push([x, y]);
      // The spruces come first in the list, and none of them stands in a meadow.
      let share = isMeadow ? 55 + chance() * 45 : chance() * 100;
      const kind = Math.max(
        0,
        trees.findIndex(([, , each]) => (share -= each) < 0),
      );
      plant(kind, [x, y], 0.82 + chance() * 0.42);
    }
    for (const { kind, s, d, size } of woods?.trees ?? []) {
      if (Math.floor(s / pieceLong) !== piece) continue;
      const { x, y } = road.line.at(s, d);
      const alike = trees.flatMap(([each], index) => (each === kind ? [index] : []));
      plant(alike[Math.floor(chance() * alike.length)]!, [x, y], size);
    }
    return all;
  });
}

/** The edges of the deeper forest where a road says itself where they are, piece after piece. */
function ownWalls(
  { line }: LongRoad,
  edges: readonly (readonly Point[])[],
  material: THREE.Material,
): THREE.Mesh[] {
  const { high, round } = wall;
  type Lists = readonly [places: number[], spots: number[], corners: number[]];
  const all = Array.from({ length: Math.ceil(line.length / pieceLong) }, (): Lists => [[], [], []]);
  for (const edge of edges) {
    let along = 0;
    edge.slice(1).forEach(([s1, d1], index) => {
      const [s0, d0] = edge[index]!;
      const [from, to] = [line.at(s0, d0), line.at(s1, d1)];
      const [places, spots, corners] = all[Math.floor((s0 + s1) / 2 / pieceLong)] ?? all.at(-1)!;
      const first = places.length / 3;
      const next = along + Math.hypot(to.x - from.x, to.y - from.y);
      for (const [{ x, y }, part] of [
        [from, along / round],
        [to, next / round],
      ] as const) {
        places.push(x, y, -0.4, x, y, high - 0.4);
        spots.push(part, 0, part, 1);
      }
      corners.push(first, first + 2, first + 1, first + 1, first + 2, first + 3);
      along = next;
    });
  }
  return all.map((lists) => wallOf(lists, material));
}

/** A wall of the picture of the forest, from its points, where they are in the picture, and its corners. */
function wallOf(
  [places, spots, corners]: readonly [places: number[], spots: number[], corners: number[]],
  material: THREE.Material,
): THREE.Mesh {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  const up = Array.from({ length: places.length / 3 }, () => [0, 0, 1]).flat();
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(spots, 2));
  shape.setIndex(corners);
  return new THREE.Mesh(shape, material);
}

/** The edge of the deeper forest along one side of the road, piece after piece. */
function walls(
  road: LongRoad,
  stretches: readonly (readonly Strip[])[],
  side: 'left' | 'right',
  material: THREE.Material,
): THREE.Mesh[] {
  const { every, out, high, round } = wall;
  const sign = side === 'left' ? 1 : -1;
  const count = Math.round(road.line.length / every);
  /** How far out the asphalt goes there. A road that only crosses the slip roads is left out. */
  const edges = Array.from({ length: count + 1 }, (_, index) => {
    const s = index * every;
    const all = stretches
      .filter(([strip]) => s >= strip!.from && s <= strip!.to)
      .flatMap((strips) => strips.flatMap(({ pieces }) => pieces))
      .filter(({ from, to }) => to - from > 50);
    return Math.max(...all.map((piece) => sign * piece[side](s)));
  });
  const over = (values: readonly number[], span: number, of: (near: number[]) => number) =>
    values.map((_, index) => of(values.slice(Math.max(0, index - span), index + span + 1)));
  // Round a slip road the forest stands farther out, and comes back softly.
  const far = over(
    over(edges, 6, (near) => Math.max(...near)),
    6,
    (near) => near.reduce((sum, value) => sum + value, 0) / near.length,
  );
  const step = pieceLong / every;
  return Array.from({ length: Math.ceil(count / step) }, (_, piece) => {
    const [places, spots, corners]: [number[], number[], number[]] = [[], [], []];
    const last = Math.min((piece + 1) * step, count);
    for (let index = piece * step; index <= last; index += 1) {
      const { x, y } = road.line.at(index * every, sign * (far[index]! + out));
      places.push(x, y, -0.4, x, y, high - 0.4);
      const part = (index * every) / round;
      spots.push(part, 0, part, 1);
      const at = 2 * (index - piece * step);
      if (index < last) corners.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
    }
    return wallOf([places, spots, corners], material);
  });
}

/** One tree at many places. */
function many({ geometry, material }: THREE.Mesh, places: readonly THREE.Matrix4[]): THREE.Mesh {
  const all = new THREE.InstancedMesh(geometry, material, places.length);
  places.forEach((place, index) => {
    all.setMatrixAt(index, place);
  });
  all.computeBoundingSphere();
  return all;
}

/** The forest on both sides of a road, piece after piece, or where its woods say. */
export async function forestAlong(
  road: LongRoad,
  stretches: readonly (readonly Strip[])[],
  woods?: Woods,
): Promise<Omit<Piece, 'at'>[]> {
  const shapes: (TreeShape & { readonly simple: THREE.Mesh })[] = [];
  for (const [kind, seed] of trees) {
    const shape = await shapeOf(kind, seed);
    const { geometry, material } = shape.leaves;
    const less = simplified(geometry, simple[kind === 'spruce' ? 'spruce' : 'leafy']);
    shapes.push({ ...shape, simple: new THREE.Mesh(less, material) });
    await rest();
  }
  const material = horizon().material as THREE.Material;
  material.side = THREE.DoubleSide;
  const [deeper, own] =
    woods === undefined
      ? [(['left', 'right'] as const).map((side) => walls(road, stretches, side, material)), []]
      : [[], ownWalls(road, woods.edges, material)];
  const pieces: Omit<Piece, 'at'>[] = [];
  for (const [index, planted] of plantAlong(road, stretches, woods).entries()) {
    const of = (part: (shape: (typeof shapes)[number]) => THREE.Mesh | undefined): THREE.Mesh[] =>
      planted.flatMap((places, kind) => {
        const mesh = part(shapes[kind]!);
        return mesh === undefined || places.length === 0 ? [] : [many(mesh, places)];
      });
    pieces.push({
      all: [...deeper.map((one) => one[index]!), ...of(({ wood }) => wood)],
      near: of(({ leaves }) => leaves),
      far: of(({ simple: leaves }) => leaves),
      // From above one would see that a picture is flat, and such a road has trees behind it.
      low: own.slice(index, index + 1),
    });
    await rest();
  }
  return pieces;
}
