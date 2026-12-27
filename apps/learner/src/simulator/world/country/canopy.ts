// The deeper forest beside the country road, as one sees it from above. From the
// road the trees at its edge hide it, so it is only drawn from above
// (pieces.ts): squares with the same trees, row behind row.
import * as THREE from 'three';

import { simplified } from '../forest';
import { Greenery, type TreeKind } from '../green';
import { random } from '../random';
import { Pile, solidMesh, type Look } from '../solid';

import { pieceAt } from './fields';
import { deepForest, square, type Square } from './landscape';

/** How many trees stand along each side of a square. */
const inRow = 4;
/** How far away the trees stand while they are gathered. What stands in the same direction becomes one drawing. */
const gathered = 200;

/** The trees: the kind, the number that it grows from, and how many of a hundred are like it. */
const trees: readonly (readonly [kind: TreeKind, seed: number, share: number])[] = [
  ['spruce', 1, 32],
  ['spruce', 2, 28],
  ['birch', 1, 20],
  ['broad', 1, 20],
];
/** How many of the cards with leaves a tree keeps, of 1, and how much larger each of them is. */
const simple = { keeps: 0.26, grows: 1.8 };
/** What one sees between them. */
const floor: Look = { colour: '#3a3d30', rough: 0.96 };

/** The leaves of the trees of one square, round its middle. */
async function treesOfSquare(): Promise<THREE.Mesh> {
  const chance = random(29);
  const all = new Greenery(0);
  const { wide } = square;
  const each = wide / inRow;
  for (let place = 0; place < inRow * inRow; place += 1) {
    const [x, y] = [place % inRow, Math.floor(place / inRow)].map(
      (one) => (one + 0.5 + (chance() - 0.5) * 0.7) * each,
    );
    let share = chance() * 100;
    const [kind, seed] = trees.find(([, , part]) => (share -= part) < 0) ?? trees[0]!;
    const [size, turn] = [1 + chance() * 0.32, chance() * 6.283];
    all.tree({ kind, seed, x: gathered + x!, y: y!, size, turn }, true);
  }
  const { children } = await all.object();
  const parts = children.filter((part): part is THREE.Mesh => part instanceof THREE.Mesh);
  const leaves = parts.find(({ geometry }) => geometry.hasAttribute('uv'));
  if (leaves === undefined) throw new Error('The forest has no leaves');
  const shape = simplified(leaves.geometry, simple);
  return new THREE.Mesh(shape.translate(-gathered - wide / 2, -wide / 2, 0), leaves.material);
}

/** The deeper forest, as what is drawn of it and the number of the piece of the road that it stands by. */
export async function deeperForest(): Promise<
  (readonly [piece: number, mesh: THREE.InstancedMesh])[]
> {
  const { geometry, material } = await treesOfSquare();
  const side = square.wide + 4;
  const ground = new Pile()
    .add(new THREE.PlaneGeometry(side, side).translate(0, 0, -0.4), floor)
    .shape();
  const place = new THREE.Matrix4();
  /** The same thing at the places of some squares. */
  const put = (mesh: THREE.InstancedMesh, squares: readonly Square[]): THREE.InstancedMesh => {
    squares.forEach(({ at: [x, y], turn }, index) => {
      mesh.setMatrixAt(index, place.makeRotationZ(turn).setPosition(x, y, -0.1));
    });
    mesh.computeBoundingSphere();
    return mesh;
  };
  const all = deepForest();
  const pieces = [...new Set(all.map(({ s }) => pieceAt(s)))];
  return [
    // Each square is a drawing of its own, so that a picture has only those that one sees.
    ...all.map(
      (one) =>
        [pieceAt(one.s), put(new THREE.InstancedMesh(geometry, material, 1), [one])] as const,
    ),
    ...pieces.map((piece) => {
      const squares = all.filter(({ s }) => pieceAt(s) === piece);
      return [piece, put(solidMesh(ground, squares.length), squares)] as const;
    }),
  ];
}
