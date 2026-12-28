// The trees in the film of a round (EP-024): those that the open map has, and
// more of them in its woods, where it draws only the edge. Each is one round
// crown on a trunk, or a spruce, and no two look the same.
import * as THREE from 'three';

import type { FilmPatch } from '../../../driving/film/scene';
import { shadowLayer } from '../shared';

import { isWithin } from './parked';
import { material, rgb, shadowOf } from './seen';

/** How many trees the phone draws at most, near the middle of the picture with all their leaves and farther away as plain balls. */
const most = { near: 170, far: 1000 };
/** How far from the middle a tree has all its leaves, and how far the car goes before the film looks for the nearest again, in metres. */
const leafy = 62;
const again = 8;
/** How far apart the trees of a wood stand, in metres, and how many there are at most. */
const wood = { apart: 7.5, most: 9000 };
/** On bare land there is a tree in so many of the squares of so many metres, at most so far from the way and at least so far from a road. */
const bare = { apart: 17, reach: 120, free: 11, part: 0.42 };
/** Four numbers for each tree: where it stands, how high it is, and one of its own. */
const each = 4;

const head = `attribute vec4 trees; attribute float crown; attribute vec3 leaves;
varying vec3 vWay, vTint; varying float vHigh, vDeep;`;
/** A crown is a ball that the tree bends into its own form. */
const point = `float up = pops(standing(trees.xy)) * clears(trees.xy, 2.0), own = trees.w;
  bool spruce = own > 1.0; own = fract(own);
  float turn = own * 40.0; mat2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  vec3 ball = vec3(spin * position.xy, position.z), bent;
  if (crown < 0.5) bent = vec3(ball.xy * 0.032, position.z * 0.42);
  else if (spruce) {
    float high = position.z * 0.5 + 0.5, layers = 1.0 + 0.16 * sin(high * 24.0 + own * 9.0);
    bent = vec3(normalize(ball.xy + 1e-4) * 0.23 * pow(1.0 - high, 0.85) * smoothstep(0.0, 0.07, high) * layers, 0.10 + 0.90 * high);
  } else {
    bent = vec3(ball.xy * mix(0.28, 0.37, own), 0.62 + ball.z * 0.38);
  }
  place = up < 0.01 ? vec3(0.0, 0.0, -1e5) : vec3(trees.xy, 0.0) + bent * trees.z * vec3(min(up, 1.0), min(up, 1.0), up);`;

const look = material(
  {
    head,
    point: `${point}
  vec3 leaf = vec3(spin * leaves.xy, leaves.z);
  vWay = spruce ? normalize(vec3(ball.xy, 0.55) + 0.5 * leaf) : normalize(leaf + 0.55 * normalize(ball)); vHigh = bent.z;
  vDeep = crown < 0.5 ? 1.0 : smoothstep(0.80, 1.06, length(position));
  vec3 green = own < 0.33 ? mix(${rgb('#6f9a48')}, ${rgb('#86ad55')}, own * 3.0) : own < 0.7 ? mix(${rgb('#86ad55')}, ${rgb('#5f8c45')}, (own - 0.33) * 2.7) : mix(${rgb('#9ab55c')}, ${rgb('#7aa24c')}, (own - 0.7) * 3.3);
  if (spruce) green = mix(${rgb('#456f4a')}, ${rgb('#547d4d')}, own);
  vTint = crown < 0.5 ? ${rgb('#7a6250')} : green;`,
    paint: `vec3 way = normalize(vWay);
  // The sun goes softly round a crown, and little light comes in under it.
  float sun = pow(clamp(dot(way, sunWay) * 0.62 + 0.38, 0.0, 1.0), 1.4);
  vec3 colour = vTint * mix(0.80, 1.06, smoothstep(0.2, 0.95, vHigh)) * mix(0.72, 1.04, vDeep);
  gl_FragColor = vec4(lit(colour, way, sun * 0.95), 1.0);`,
  },
  false,
);
const shadow = shadowOf(head, point);

/**
 * A crown and a trunk, both a metre high and wide. A crown is a cloud of round
 * tufts: from its middle one sees the farthest of them each way.
 */
function treeShape(detail: number): THREE.InstancedBufferGeometry {
  const crown = new THREE.IcosahedronGeometry(1, detail);
  const at = crown.getAttribute('position');
  const [places, leaves, isCrown]: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i < at.count; i += 1) {
    const way = new THREE.Vector3().fromBufferAttribute(at, i).normalize();
    let [far, tuft] = [0, tufts[0]!];
    for (const one of tufts) {
      const along = one.middle.dot(way);
      const room = one.size ** 2 - one.middle.lengthSq() + along ** 2;
      const reach = room > 0 ? along + Math.sqrt(room) : 0;
      if (reach > far) [far, tuft] = [reach, one];
    }
    const spot = way.multiplyScalar(far);
    places.push(...spot.toArray());
    leaves.push(...spot.clone().sub(tuft.middle).normalize().toArray());
    isCrown.push(1);
  }
  const trunk = new THREE.CylinderGeometry(0.8, 1.2, 1, 7, 1, true)
    .rotateX(Math.PI / 2)
    .translate(0, 0, 0.5)
    .toNonIndexed();
  places.push(...trunk.getAttribute('position').array);
  leaves.push(...trunk.getAttribute('normal').array);
  isCrown.push(...Array.from({ length: trunk.getAttribute('position').count }, () => 0));
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  shape.setAttribute('leaves', new THREE.Float32BufferAttribute(leaves, 3));
  shape.setAttribute('crown', new THREE.Float32BufferAttribute(isCrown, 1));
  return shape;
}

/** The tufts of a crown, evenly over a ball and each a little different, and one in the middle. */
const tufts = Array.from({ length: 23 }, (_, i) => {
  if (i === 0) return { middle: new THREE.Vector3(), size: 0.72 };
  const high = 1 - (2 * (i - 0.5)) / 22;
  const [turn, flat] = [i * 2.39996, Math.sqrt(1 - high * high)];
  const own = (Math.sin(i * 91.7) + 1) / 2;
  return {
    middle: new THREE.Vector3(Math.cos(turn) * flat, Math.sin(turn) * flat, high).multiplyScalar(
      0.58 + 0.1 * own,
    ),
    size: 0.36 + 0.09 * (1 - own),
  };
});

/** A number between 0 and 1 for a place, the same each time. */
const chance = (x: number, y: number): number => {
  const all = Math.sin(x * 127.1 + y * 311.7) * 43_758.5453;
  return all - Math.floor(all);
};

/** Trees that are drawn at once, with as many leaves as one sees from there. */
class Grove {
  readonly object: THREE.Mesh;
  private readonly spots: THREE.InstancedBufferAttribute;
  private readonly shape: THREE.InstancedBufferGeometry;
  private count = 0;

  constructor(detail: number, most: number) {
    this.shape = treeShape(detail);
    this.spots = new THREE.InstancedBufferAttribute(new Float32Array(most * each), each);
    this.spots.setUsage(THREE.DynamicDrawUsage);
    this.shape.setAttribute('trees', this.spots);
    this.object = new THREE.Mesh(this.shape, look);
    this.object.customDepthMaterial = shadow;
    this.object.castShadow = true;
    this.object.layers.enable(shadowLayer);
    this.object.frustumCulled = false;
  }

  begin(): void {
    this.count = 0;
  }

  /** Takes in a tree, unless there are too many already. */
  add(tree: Float32Array): void {
    if ((this.count + 1) * each > this.spots.array.length) return;
    this.spots.array.set(tree, this.count * each);
    this.count += 1;
  }

  end(): void {
    this.shape.instanceCount = this.count;
    this.spots.needsUpdate = true;
  }
}

export class Trees {
  readonly object = new THREE.Group();
  private readonly all: Float32Array;
  private readonly near = new Grove(4, most.near);
  private readonly far = new Grove(2, most.far);
  private last: readonly [x: number, y: number, reach: number] = [Infinity, 0, 0];

  /** The trees of the map, the woods to fill, and how far a place is from the nearest road or house. */
  constructor(
    trees: readonly number[],
    patches: readonly FilmPatch[],
    away: (x: number, y: number) => number,
    around: readonly number[],
  ) {
    const all: number[] = [];
    for (let i = 0; i + 1 < trees.length; i += 2) {
      const [x, y] = [trees[i]!, trees[i + 1]!];
      const own = chance(x, y);
      // A few of those along the streets are spruces too.
      all.push(x, y, 5.5 + 5.5 * chance(y, x), own * 0.99 + (chance(x + 3, y) > 0.88 ? 1 : 0));
    }
    for (const { kind, line } of patches) {
      if (kind === 'forest') all.push(...woodOf(line, away, wood.most - all.length / each));
    }
    all.push(...strewn(around, patches, away));
    this.all = Float32Array.from(all);
    this.object.add(this.near.object, this.far.object);
  }

  /** Takes the trees near a place, when it is far enough from the last one. */
  follow(x: number, y: number, reach: number): void {
    this.object.visible = reach > 1;
    if (!this.object.visible) return;
    const [lastX, lastY, before] = this.last;
    if (Math.hypot(x - lastX, y - lastY) < again && Math.abs(reach - before) < again) return;
    this.last = [x, y, reach];
    const { all, near, far } = this;
    const [leaves, within] = [leafy ** 2, (reach + again) ** 2];
    near.begin();
    far.begin();
    for (let i = 0; i < all.length; i += each) {
      const [dx, dy] = [all[i]! - x, all[i + 1]! - y];
      const away = dx * dx + dy * dy;
      if (away < within) (away < leaves ? near : far).add(all.subarray(i, i + each));
    }
    near.end();
    far.end();
  }
}

/** Fills a wood with trees, more or less in rows that nobody sees. */
function woodOf(
  line: readonly number[],
  away: (x: number, y: number) => number,
  left: number,
): number[] {
  const xs = line.filter((_, i) => i % 2 === 0);
  const ys = line.filter((_, i) => i % 2 === 1);
  const made: number[] = [];
  const { apart } = wood;
  const from = (values: readonly number[]) => Math.floor(Math.min(...values) / apart);
  const to = (values: readonly number[]) => Math.ceil(Math.max(...values) / apart);
  for (let i = from(xs); i <= to(xs); i += 1) {
    for (let j = from(ys); j <= to(ys) && made.length / each < left; j += 1) {
      const x = (i + 0.8 * (chance(i, j) - 0.5)) * apart;
      const y = (j + 0.8 * (chance(j, i + 5) - 0.5)) * apart;
      if (!isWithin(xs, ys, x, y) || away(x, y) < 5) continue;
      made.push(
        x,
        y,
        8 + 6 * chance(x, y),
        chance(y, x) * 0.99 + (chance(i + 9, j) > 0.45 ? 1 : 0),
      );
    }
  }
  return made;
}

/** A few trees on the bare land along the way, well away from the roads, so that none is in the way of what one could see there. */
function strewn(
  around: readonly number[],
  patches: readonly FilmPatch[],
  away: (x: number, y: number) => number,
): number[] {
  const { apart, reach, free, part } = bare;
  const open = patches
    .filter(({ kind }) => kind !== 'grass' && kind !== 'rock')
    .map(({ line }) => ({
      xs: line.filter((_, i) => i % 2 === 0),
      ys: line.filter((_, i) => i % 2 === 1),
    }));
  const seen = new Set<string>();
  const made: number[] = [];
  for (let k = 0; k + 1 < around.length; k += 2) {
    const [middleX, middleY] = [around[k]! / apart, around[k + 1]! / apart];
    const cells = Math.ceil(reach / apart);
    for (let i = Math.floor(middleX) - cells; i <= middleX + cells; i += 1) {
      for (let j = Math.floor(middleY) - cells; j <= middleY + cells; j += 1) {
        const key = `${String(i)} ${String(j)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (chance(i + 3, j - 7) > part) continue;
        const [x, y] = [(i + chance(i, j)) * apart, (j + chance(j, i + 5)) * apart];
        if (away(x, y) < free || open.some(({ xs, ys }) => isWithin(xs, ys, x, y))) continue;
        made.push(
          x,
          y,
          5 + 5 * chance(x, y),
          chance(y, x) * 0.99 + (chance(i + 9, j) > 0.7 ? 1 : 0),
        );
      }
    }
  }
  return made;
}
