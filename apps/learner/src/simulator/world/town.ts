// What is built round a crossing: the houses, the fence, the street lamps and
// the flag. Their pieces are gathered by what they are made of, so that all of
// them take only a few drawings.
import type { Point } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { noiseMap } from './ground';
import { random } from './random';
import { shared, throwsShadow } from './shared';
import { drawing } from './signs';
import { Pile, casterOf, type Look } from './solid';

/** A wall or a roof: its material draws a pattern on it, and it has a colour of its own. */
interface Surface {
  readonly material: THREE.Material;
  readonly colour: string;
}
type Stuff = Look | Surface;

/** A material whose pattern is drawn in metres, with the snow and the rain that lie on it. */
function patterned(key: string, roughness: number, pattern: string): THREE.Material {
  const material = new THREE.MeshStandardMaterial({ roughness, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      noiseTex: { value: noiseMap() },
      snow: shared.snow,
      wet: shared.wet,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vM; varying vec3 vWN;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvM = uv; vWN = normalize(mat3(modelMatrix) * normal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vM; varying vec3 vWN; uniform sampler2D noiseTex; uniform float snow, wet; vec2 tilt = vec2(0.0);',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
${pattern}
{ float sn = smoothstep(0.35, 0.75, vWN.z) * smoothstep(0.15, 0.6, snow); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.96), sn); tilt *= 1.0 - 0.8 * sn; diffuseColor.rgb *= mix(1.0, 0.78, wet * (1.0 - sn)); }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `{ vec3 wn = normalize(vWN), tu = normalize(abs(wn.z) > 0.95 ? vec3(1.0, 0.0, 0.0) : cross(vec3(0.0, 0.0, 1.0), wn)), tv = cross(wn, tu); wn = normalize(wn + tu * tilt.x + tv * tilt.y); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`,
      );
  };
  material.customProgramCacheKey = () => key;
  return material;
}
/** Wooden boards that stand, with a narrow board over each joint. */
const boards = patterned(
  'boards',
  0.86,
  `float k = vM.x / 0.19, f = fract(k), aw = fwidth(k), id = floor(k); vec4 q = texture2D(noiseTex, vec2(vM.x * 0.9, vM.y * 0.06)), q2 = texture2D(noiseTex, vec2(id * 0.173, vM.y * 0.021)); float e1 = smoothstep(0.0, 0.02 + aw, abs(f - 0.36)), e2 = smoothstep(0.0, 0.02 + aw, abs(f - 0.64)), fade = clamp(1.4 - aw * 5.0, 0.0, 1.0); diffuseColor.rgb *= (0.84 + 0.22 * q.a) * (0.9 + 0.2 * q2.r) * mix(1.0, 0.42 + 0.58 * min(e1, e2), fade); tilt.x = fade * 0.55 * ((1.0 - smoothstep(0.0, 0.05, abs(f - 0.34))) * -1.0 + (1.0 - smoothstep(0.0, 0.05, abs(f - 0.66)))); diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 0.7, vM.y));`,
);
/** Curved roof tiles in rows. */
const tiles = patterned(
  'tiles',
  0.78,
  `float ku = vM.x / 0.235, kv = vM.y / 0.34, aw = max(fwidth(ku), fwidth(kv)), fade = clamp(1.5 - aw * 3.0, 0.0, 1.0), fu = fract(ku), fv = fract(kv); vec4 q = texture2D(noiseTex, vec2(floor(ku) * 0.137, floor(kv) * 0.211)), q2 = texture2D(noiseTex, vM * 0.31), q3 = texture2D(noiseTex, vM * 0.05); float wave = sin(fu * 6.2832); diffuseColor.rgb *= (0.78 + 0.34 * q.r) * (0.86 + 0.24 * q2.a) * mix(1.0, 0.80 + 0.2 * wave, fade) * mix(1.0, smoothstep(0.0, 0.16, fv) * 0.5 + 0.5, fade); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.18, 0.12), smoothstep(0.6, 0.8, q3.r) * 0.35); tilt = fade * vec2(-cos(fu * 6.2832) * 0.6, fv < 0.12 ? -0.35 : 0.1);`,
);
const plaster = patterned(
  'plaster',
  0.92,
  `vec4 q = texture2D(noiseTex, vM * 0.7), q2 = texture2D(noiseTex, vM * 0.05), q3 = texture2D(noiseTex, vec2(vM.x * 0.4, vM.y * 0.02)); diffuseColor.rgb *= (0.9 + 0.14 * q.a) * (0.92 + 0.16 * q2.r) * (0.95 + 0.1 * q3.r) * mix(0.75, 1.0, smoothstep(0.0, 0.9, vM.y)); tilt = (q.gb - 0.5) * 0.25;`,
);
const bricks = patterned(
  'bricks',
  0.9,
  `float row = vM.y / 0.075, r0 = floor(row), ku = vM.x / 0.25 + mod(r0, 2.0) * 0.5, aw = max(fwidth(row), fwidth(ku)), fade = clamp(1.4 - aw * 2.6, 0.0, 1.0); vec2 f = vec2(fract(ku), fract(row)); vec4 q = texture2D(noiseTex, vec2(floor(ku) * 0.071, r0 * 0.113)); float mortar = 1.0 - smoothstep(0.03, 0.06 + aw, min(f.x, 1.0 - f.x) * 3.0) * smoothstep(0.05, 0.12 + aw, min(f.y, 1.0 - f.y)); diffuseColor.rgb *= 0.72 + 0.5 * q.r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.40, 0.37), mortar * fade * 0.8);`,
);

/** Two rooms behind the windows, with their curtains. */
function rooms(): THREE.Texture {
  const [context, texture] = drawing(512, 256);
  texture.anisotropy = 4;
  const fill = (style: string | CanvasGradient, ...box: [number, number, number, number]): void => {
    context.fillStyle = style;
    context.fillRect(...box);
  };
  for (const room of [0, 1]) {
    context.save();
    context.translate(room * 256, 0);
    const wall = context.createLinearGradient(0, 0, 0, 256);
    wall.addColorStop(0, '#6b5a44');
    wall.addColorStop(0.7, '#8c7252');
    wall.addColorStop(1, '#4e3f2e');
    fill(wall, 0, 0, 256, 256);
    if (room === 1) {
      // A lamp from the ceiling.
      context.fillStyle = 'rgba(255,226,170,.9)';
      context.beginPath();
      context.moveTo(108, 70);
      context.lineTo(148, 70);
      context.lineTo(166, 112);
      context.lineTo(90, 112);
      context.fill();
      fill('#3d3022', 126, 0, 3, 70);
    } else {
      // A chair, and a plant in its pot.
      fill('#31281e', 150, 120, 80, 100);
      context.fillStyle = '#58714a';
      for (let leaf = 0; leaf < 26; leaf += 1) {
        const [x, y] = [70 + Math.sin(leaf * 7) * 32, 200 - (leaf % 9) * 11];
        context.beginPath();
        context.ellipse(x, y, 5, 15, leaf, 0, 7);
        context.fill();
      }
      fill('#e4ded2', 52, 205, 38, 34);
    }
    for (const right of [false, true]) {
      const x = (from: number): number => (right ? 256 - from : from);
      const folds = context.createLinearGradient(right ? 210 : 0, 0, right ? 256 : 46, 0);
      for (let fold = 0; fold <= 8; fold += 1) {
        folds.addColorStop(fold / 8, fold % 2 === 0 ? '#f6f2ea' : '#d9d3c6');
      }
      context.fillStyle = folds;
      context.beginPath();
      context.moveTo(x(0), 0);
      context.lineTo(x(60), 0);
      context.quadraticCurveTo(x(46), 130, x(32), 256);
      context.lineTo(x(0), 256);
      context.fill();
    }
    context.restore();
  }
  return texture;
}
let glass: THREE.MeshPhysicalMaterial | null = null;
/** The glass of every window, with the rooms behind it. */
function pane(): THREE.MeshPhysicalMaterial {
  if (glass === null) {
    const map = rooms();
    glass = new THREE.MeshPhysicalMaterial({
      map,
      color: '#59616a',
      emissiveMap: map,
      emissive: '#ffb35c',
      emissiveIntensity: 0,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
    });
  }
  return glass;
}
const lampGlass = new THREE.MeshStandardMaterial({
  color: '#f3f4f2',
  emissive: '#ffd9a0',
  emissiveIntensity: 0,
  roughness: 0.4,
});
/** Lights the lamps in the houses and in the street, as far as it is dark. */
export function lightHouses(dark: number): void {
  const windows = pane();
  windows.emissiveIntensity = 1.5 * dark;
  windows.color.set(dark > 0.5 ? '#2a2c30' : '#59616a');
  lampGlass.emissiveIntensity = 7 * dark;
}

const white: Look = { colour: '#eceae4', rough: 0.62, bare: true };
const metal: Look = { colour: '#5c6166', rough: 0.45, metal: 0.7, bare: true };
const lampMetal: Look = { colour: '#3d4247', rough: 0.5, metal: 0.55, bare: true };
const hedge: Look = { colour: '#1d2a12', rough: 1, bare: true };
const stone: Surface = { material: plaster, colour: '#9a9890' };
const chimney: Surface = { material: bricks, colour: '#8b5a46' };
const lampHead: Surface = { material: lampGlass, colour: '#ffffff' };
const panes: Surface = { material: pane(), colour: '#ffffff' };
/** What each house has in its own colour. */
const wall: Surface = { material: boards, colour: '#ffffff' };
const cover: Surface = { material: tiles, colour: '#ffffff' };
const leaf: Look = { colour: '#ffffff', rough: 0.5, bare: true };

type Corner = readonly [x: number, y: number, z: number];
/** Where a piece is on its pattern: its left, lower, right and upper edge, in metres. */
type OnPattern = readonly [left: number, low: number, right: number, high: number];
/** The points of all pieces of one stuff, the way that each one faces and where it is on the pattern. */
interface Pieces {
  readonly places: number[];
  readonly ways: number[];
  readonly spots: number[];
  readonly corners: number[];
}

/** What a house looks like. */
export interface HouseLook {
  readonly colour: string;
  readonly roof: string;
  readonly seed: number;
  /** How wide it is, in metres. */
  readonly wide?: number;
}

/** Everything of one or more things that stand together, by what it is made of. */
type Stock = Map<Stuff, Pieces>;

/**
 * The sides of a box, against the clock from outside. A corner is a number whose
 * bits say whether it is to the east, to the north and up.
 */
const boxSides = [
  ['u', [4, 5, 7, 6]],
  ['d', [2, 3, 1, 0]],
  ['s', [0, 1, 5, 4]],
  ['n', [3, 2, 6, 7]],
  ['e', [1, 3, 7, 5]],
  ['w', [2, 0, 4, 6]],
] as const;

const [edge, up, facing] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

export class Town {
  private stock: Stock = new Map();
  /** Each shape of a house, by how wide it is, as it stands in the middle. */
  private readonly houses = new Map<number, Stock>();
  /** Where the thing stands that is built now, and which side of it is being built. */
  private readonly ground = new THREE.Matrix4();
  private readonly here = new THREE.Matrix4();
  /** What throws shadows is at most so far from the middle to each side, in metres. */
  private readonly shadowsFrom: number;

  constructor(shadowsFrom: number) {
    this.shadowsFrom = shadowsFrom;
  }

  /** Begins something new at a place on the ground, turned by an angle. */
  private stand(x: number, y: number, z: number, turn: number): void {
    this.ground.makeRotationZ(turn).setPosition(x, y, z);
    this.here.copy(this.ground);
  }

  /** Goes to a place in what is being built, turned by an angle. */
  private to(x: number, y: number, z: number, turn: number): void {
    this.here.makeRotationZ(turn).setPosition(x, y, z).premultiply(this.ground);
  }

  private piecesOf(stuff: Stuff): Pieces {
    let pieces = this.stock.get(stuff);
    if (pieces === undefined) {
      pieces = { places: [], ways: [], spots: [], corners: [] };
      this.stock.set(stuff, pieces);
    }
    return pieces;
  }

  /** A flat piece with its corners against the clock, seen from the side that it faces. */
  private flat(stuff: Stuff, corners: readonly Corner[], spots: readonly Point[]): void {
    const { places, ways, spots: on, corners: index } = this.piecesOf(stuff);
    const first = places.length / 3;
    const [a, b, c] = corners as readonly [Corner, Corner, Corner];
    edge.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    up.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    facing.crossVectors(edge, up).transformDirection(this.here);
    corners.forEach((corner, number) => {
      edge.set(corner[0], corner[1], corner[2]).applyMatrix4(this.here);
      places.push(edge.x, edge.y, edge.z);
      ways.push(facing.x, facing.y, facing.z);
      on.push(spots[number]![0], spots[number]![1]);
      if (number > 1) index.push(first, first + number - 1, first + number);
    });
  }

  private quad(
    stuff: Stuff,
    a: Corner,
    b: Corner,
    c: Corner,
    d: Corner,
    [left, low, right, high]: OnPattern = [
      0,
      0,
      Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]),
    ],
  ): void {
    this.flat(
      stuff,
      [a, b, c, d],
      [
        [left, low],
        [right, low],
        [right, high],
        [left, high],
      ],
    );
  }

  /** A box between two corners, without the sides that `without` names: up, down, south, north, east and west. */
  private box(stuff: Stuff, low: Corner, high: Corner, without = ''): void {
    const corner = (bits: number): Corner => [
      ((bits & 1) === 0 ? low : high)[0],
      ((bits & 2) === 0 ? low : high)[1],
      ((bits & 4) === 0 ? low : high)[2],
    ];
    for (const [side, [a, b, c, d]] of boxSides) {
      if (without.includes(side)) continue;
      this.quad(stuff, corner(a), corner(b), corner(c), corner(d));
    }
  }

  /** Pieces that are made already, at the place where we are now. */
  private put(stuff: Stuff, pieces: Pieces): void {
    const { places, ways, spots, corners } = this.piecesOf(stuff);
    const first = places.length / 3;
    const m = this.here.elements;
    for (let at = 0; at < pieces.places.length; at += 3) {
      const x = pieces.places[at]!;
      const y = pieces.places[at + 1]!;
      const z = pieces.places[at + 2]!;
      places.push(
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
      );
      const a = pieces.ways[at]!;
      const b = pieces.ways[at + 1]!;
      const c = pieces.ways[at + 2]!;
      ways.push(
        m[0] * a + m[4] * b + m[8] * c,
        m[1] * a + m[5] * b + m[9] * c,
        m[2] * a + m[6] * b + m[10] * c,
      );
    }
    for (const spot of pieces.spots) spots.push(spot);
    for (const corner of pieces.corners) corners.push(first + corner);
  }

  /** Any shape, at the place where we are now. */
  private shape(stuff: Stuff, geometry: THREE.BufferGeometry): void {
    const points = geometry.getAttribute('position').count;
    this.put(stuff, {
      places: Array.from(geometry.getAttribute('position').array),
      ways: Array.from(geometry.getAttribute('normal').array),
      spots: Array.from(geometry.getAttribute('uv').array),
      corners: Array.from(geometry.getIndex()?.array ?? Array(points).keys()),
    });
  }

  /** A round pipe through points. */
  private pipe(stuff: Stuff, through: readonly Corner[], radius: number, sides = 8): void {
    const line = new THREE.CatmullRomCurve3(
      through.map((point) => new THREE.Vector3(...point)),
      false,
      'centripetal',
    );
    // A straight pipe is one piece.
    const pieces = through.length === 2 ? 1 : (through.length - 1) * 6;
    this.shape(stuff, new THREE.TubeGeometry(line, pieces, radius, sides, false));
  }

  /** A window on a wall that faces -y: its middle at x and z, on the plane y, with one of the two rooms behind it. */
  private window(
    [x, y, z]: Corner,
    [wide, high]: readonly [wide: number, high: number],
    room: 0 | 1,
  ): void {
    const [w, h, frame] = [wide / 2, high / 2, 0.09];
    this.quad(
      panes,
      [x - w, y - 0.012, z - h],
      [x + w, y - 0.012, z - h],
      [x + w, y - 0.012, z + h],
      [x - w, y - 0.012, z + h],
      [room * 0.5 + 0.01, 0.02, room * 0.5 + 0.49, 0.98],
    );
    for (const [x0, x1, z0, z1, deep] of [
      [-w - frame, w + frame, h, h + frame + 0.02, 0.055],
      [-w - frame - 0.03, w + frame + 0.03, -h - frame * 0.8, -h, 0.085],
      [-w - frame, -w, -h, h, 0.05],
      [w, w + frame, -h, h, 0.05],
    ] as const) {
      this.box(white, [x + x0, y - deep, z + z0], [x + x1, y + 0.02, z + z1], 'n');
    }
    this.box(white, [x - 0.022, y - 0.034, z - h], [x + 0.022, y, z + h], 'nud');
    const bar = z + high * 0.16;
    this.box(white, [x - w, y - 0.03, bar - 0.018], [x + w, y, bar + 0.018], 'n');
  }

  /** A wooden house of a storey and a half, in its own colours. */
  house({ colour, roof, seed, wide = 9.2 }: HouseLook, x: number, y: number, turn: number): void {
    const shape = this.houses.get(wide) ?? this.houseShape(wide);
    const own = new Map<Stuff, Stuff>([
      [wall, { ...wall, colour }],
      [cover, { ...cover, colour: roof }],
      [leaf, { ...leaf, colour: random(seed)() < 0.5 ? '#2f4a46' : '#28415c' }],
    ]);
    this.stand(x, y, 0.1, turn);
    for (const [stuff, pieces] of shape) this.put(own.get(stuff) ?? stuff, pieces);
  }

  /** Builds the shape of the houses of this width, once for all of them. */
  private houseShape(wide: number): Stock {
    const { stock } = this;
    const shape: Stock = new Map();
    this.stock = shape;
    this.build(wide);
    this.stock = stock;
    this.houses.set(wide, shape);
    return shape;
  }

  /** The shape of a house in the middle of the place. Its front faces -y. */
  private build(wide: number): void {
    const [w, d, foot, high] = [wide / 2, 3.6, 0.38, 3];
    const top = foot + high;
    const pitch = 0.74;
    const rise = d * Math.tan(pitch);
    const size = { w, d, foot, top, rise };
    const front = (half: 0 | 1): void => {
      this.to(0, 0, 0, half * Math.PI);
    };
    this.stand(0, 0, 0, 0);
    this.box(stone, [-w - 0.05, -d - 0.05, -0.1], [w + 0.05, d + 0.05, foot], 'd');
    for (const half of [0, 1] as const) {
      front(half);
      this.quad(wall, [-w, -d, foot], [w, -d, foot], [w, -d, top], [-w, -d, top]);
      this.posts(w, d, foot, top);
      this.box(white, [-w - 0.4, -d - 0.06, top - 0.16], [w + 0.4, -d + 0.02, top + 0.02], 'n');
      this.roof(size, pitch);
      this.to(0, 0, 0, (half + 0.5) * Math.PI);
      this.gable(size);
    }
    front(0);
    this.pipe(
      cover,
      [
        [-w - 0.42, 0, top + rise + 0.1],
        [w + 0.42, 0, top + rise + 0.1],
      ],
      0.1,
      10,
    );
    const [flue, over] = [-w * 0.42, top + rise + 0.75];
    this.box(chimney, [flue - 0.36, -0.3, top + rise * 0.5], [flue + 0.36, 0.42, over], 'd');
    this.box(metal, [flue - 0.42, -0.36, over], [flue + 0.42, 0.48, over + 0.09]);
    this.window([-w * 0.62, -d, foot + 1.55], [1.15, 1.3], 0);
    this.window([w * 0.62, -d, foot + 1.55], [1.15, 1.3], 1);
    this.door(size);
    front(1);
    this.window([-w * 0.6, -d, foot + 1.55], [1.15, 1.3], 1);
    this.window([0, -d, foot + 1.55], [1.15, 1.3], 0);
    this.window([w * 0.6, -d, foot + 1.55], [1.15, 1.3], 1);
  }

  /** The white boards that stand at both ends of a wall. */
  private posts(half: number, out: number, foot: number, top: number): void {
    this.box(white, [-half - 0.03, -out - 0.035, foot], [-half + 0.13, -out + 0.02, top], 'n');
    this.box(white, [half - 0.13, -out - 0.035, foot], [half + 0.03, -out + 0.02, top], 'n');
  }

  /** The end of a house, up to the ridge. */
  private gable({ w, d, foot, top, rise }: HouseSize): void {
    this.quad(wall, [-d, -w, foot], [d, -w, foot], [d, -w, top], [-d, -w, top]);
    this.flat(
      wall,
      [
        [-d, -w, top],
        [d, -w, top],
        [0, -w, top + rise],
      ],
      [
        [0, top - foot],
        [2 * d, top - foot],
        [d, top - foot + rise],
      ],
    );
    this.posts(d, w, foot, top);
    this.window([-d * 0.45, -w, foot + 1.55], [1.05, 1.25], 1);
    this.window([d * 0.45, -w, foot + 1.55], [1.05, 1.25], 0);
    this.window([0, -w, top + rise * 0.36], [0.95, 1.05], 1);
  }

  /** One side of the roof, with the boards under its edges, the gutter and the pipe down from it. */
  private roof({ w, d, top, rise }: HouseSize, pitch: number): void {
    const [half, out] = [w + 0.42, -d - 0.5];
    const eaves = top - 0.5 * Math.tan(pitch) + 0.1;
    const ridge = top + rise + 0.1;
    const long = Math.hypot(d + 0.5, ridge - eaves);
    this.quad(
      cover,
      [-half, out, eaves],
      [half, out, eaves],
      [half, 0, ridge],
      [-half, 0, ridge],
      [0, 0, 2 * half, long],
    );
    this.quad(
      white,
      [-half, 0, ridge - 0.14],
      [half, 0, ridge - 0.14],
      [half, out, eaves - 0.14],
      [-half, out, eaves - 0.14],
    );
    this.quad(
      white,
      [-half, out, eaves - 0.16],
      [half, out, eaves - 0.16],
      [half, out, eaves],
      [-half, out, eaves],
    );
    for (const way of [-1, 1]) {
      const [inner, outer] = [way * half, way * (half + 0.035)];
      const side: readonly [Corner, Corner, Corner, Corner] = [
        [outer, out - 0.02, eaves - 0.2],
        [outer, 0, ridge - 0.2],
        [outer, 0, ridge + 0.035],
        [outer, out - 0.02, eaves + 0.035],
      ];
      const above: typeof side = [
        [inner, out, eaves + 0.035],
        [outer, out, eaves + 0.035],
        [outer, 0, ridge + 0.035],
        [inner, 0, ridge + 0.035],
      ];
      for (const [a, b, c, e] of [side, above]) {
        if (way > 0) this.quad(white, a, b, c, e);
        else this.quad(white, b, a, e, c);
      }
    }
    this.pipe(
      metal,
      [
        [-half, out - 0.05, eaves - 0.04],
        [half, out - 0.05, eaves - 0.04],
      ],
      0.055,
    );
    this.pipe(
      metal,
      [
        [w + 0.12, out - 0.04, eaves - 0.05],
        [w + 0.1, -d - 0.12, eaves - 0.4],
        [w + 0.08, -d - 0.09, 1.2],
        [w + 0.08, -d - 0.09, 0.15],
      ],
      0.035,
    );
  }

  /** The door with its steps, and the small roof over them. */
  private door({ d, foot }: HouseSize): void {
    const x = 0.2;
    this.box(white, [x - 0.62, -d - 0.05, foot], [x + 0.62, -d + 0.02, foot + 2.22], 'n');
    this.box(leaf, [x - 0.48, -d - 0.075, foot], [x + 0.48, -d, foot + 2.08], 'n');
    this.quad(
      panes,
      [x - 0.24, -d - 0.08, foot + 1.35],
      [x + 0.24, -d - 0.08, foot + 1.35],
      [x + 0.24, -d - 0.08, foot + 1.88],
      [x - 0.24, -d - 0.08, foot + 1.88],
      [0.02, 0.1, 0.48, 0.9],
    );
    this.box(metal, [x + 0.33, -d - 0.12, foot + 0.98], [x + 0.43, -d - 0.075, foot + 1.01]);
    for (const step of [0, 1]) {
      const [half, out] = [0.85 + step * 0.12, 1.25 + step * 0.32];
      this.box(stone, [x - half, -d - out, -0.05], [x + half, -d, foot - step * 0.17], 'nd');
    }
    const [low, out, high] = [foot + 2.35, -d - 1.4, 0.62];
    const long = Math.hypot(1.1, high);
    for (const way of [-1, 1]) {
      const post = x + way * 0.86;
      this.box(white, [post - 0.05, -d - 1.2, foot], [post + 0.05, -d - 1.1, low], 'ud');
      const [front, back]: [Corner, Corner] = [
        [x + way * 1.1, out, low],
        [x + way * 1.1, -d, low],
      ];
      const [ridge, end]: [Corner, Corner] = [
        [x, out, low + high],
        [x, -d, low + high],
      ];
      if (way > 0) this.quad(cover, front, back, end, ridge, [0, 0, 1.4, long]);
      else this.quad(cover, back, front, ridge, end, [0, 0, 1.4, long]);
    }
    this.flat(
      wall,
      [
        [x - 1, out + 0.04, low],
        [x + 1, out + 0.04, low],
        [x, out + 0.04, low + high - 0.05],
      ],
      [
        [0, 0],
        [2, 0],
        [1, 0.6],
      ],
    );
    this.box(white, [x - 1.1, out - 0.01, low - 0.12], [x + 1.1, out + 0.09, low + 0.02]);
  }

  /** A white fence of pickets along points. */
  fence(points: readonly Point[]): void {
    const [high, half] = [0.95, 0.04];
    const outline = new THREE.Shape(
      (
        [
          [-half, 0],
          [half, 0],
          [half, high - 0.05],
          [0, high],
          [-half, high - 0.05],
        ] as const
      ).map(([across, above]) => new THREE.Vector2(across, above)),
    );
    const picket = new THREE.ExtrudeGeometry(outline, { depth: 0.02, bevelEnabled: false });
    picket.rotateX(Math.PI / 2);
    for (const [index, [x, y]] of points.slice(1).entries()) {
      const [x0, y0] = points[index]!;
      const long = Math.hypot(x - x0, y - y0);
      this.stand(x0, y0, 0.1, Math.atan2(y - y0, x - x0));
      for (const z of [0.3, 0.72]) this.box(white, [0, 0, z - 0.035], [long, 0.035, z + 0.035]);
      const posts = Math.round(long / 2.2);
      for (let post = 0; post <= posts; post += 1) {
        const at = (post * long) / posts;
        this.box(white, [at - 0.045, -0.01, 0], [at + 0.045, 0.08, high + 0.04]);
      }
      const pickets = Math.round(long / 0.135);
      for (let number = 0; number <= pickets; number += 1) {
        this.to((number * long) / pickets, 0, 0.04, 0);
        this.shape(white, picket);
      }
    }
  }

  /** The dark inside of a hedge between two points, which its leaves stand round. */
  hedge([x0, y0]: Point, [x1, y1]: Point, high: number, thick: number): void {
    const half = thick * 0.36;
    const long = Math.hypot(x1 - x0, y1 - y0);
    this.stand(x0, y0, 0, Math.atan2(y1 - y0, x1 - x0));
    this.box(hedge, [-half, -half, 0], [long + half, half, high * 0.9], 'd');
  }

  /** A street lamp that leans out over the road, along x before it is turned. Gives where its light hangs. */
  lamp(x: number, y: number, turn: number): Corner {
    const high = 5.6;
    this.stand(x, y, 0, turn);
    this.pipe(
      lampMetal,
      [
        [0, 0, 0],
        [0, 0, 0.9],
      ],
      0.085,
      12,
    );
    this.pipe(
      lampMetal,
      [
        [0, 0, 0.8],
        [0, 0, high * 0.6],
        [0, 0, high - 0.55],
        [0.12, 0, high - 0.14],
        [0.5, 0, high],
        [1.05, 0, high + 0.03],
      ],
      0.048,
      10,
    );
    this.box(lampMetal, [0.95, -0.13, high - 0.03], [1.62, 0.13, high + 0.075]);
    this.box(lampHead, [1.05, -0.1, high - 0.05], [1.55, 0.1, high - 0.028]);
    return [x + Math.cos(turn) * 1.3, y + Math.sin(turn) * 1.3, high - 0.06];
  }

  /** A pole for a flag. */
  pole(x: number, y: number, high: number): void {
    this.stand(x, y, 0, 0);
    this.pipe(
      white,
      [
        [0, 0, 0],
        [0, 0, high],
      ],
      0.05,
      10,
    );
  }

  /** Everything that has been built, and what throws its shadows. */
  object(): THREE.Group {
    const all = new THREE.Group();
    const plain = new Pile();
    const surfaces = new Map<THREE.Material, [Surface, Pieces][]>();
    const shapes: THREE.BufferGeometry[] = [];
    for (const [stuff, pieces] of this.stock) {
      if ('material' in stuff) {
        surfaces.set(stuff.material, [...(surfaces.get(stuff.material) ?? []), [stuff, pieces]]);
      } else {
        const shape = new THREE.BufferGeometry();
        shape.setAttribute('position', new THREE.Float32BufferAttribute(pieces.places, 3));
        shape.setAttribute('normal', new THREE.Float32BufferAttribute(pieces.ways, 3));
        shape.setIndex(pieces.corners);
        plain.add(shape, stuff);
      }
    }
    const solid = plain.mesh();
    all.add(solid);
    shapes.push(solid.geometry);
    for (const [material, parts] of surfaces) {
      const mesh = new THREE.Mesh(together(parts), material);
      mesh.receiveShadow = true;
      all.add(mesh);
      shapes.push(mesh.geometry);
    }
    all.add(casterOf(shapes, this.shadowsFrom));
    return all;
  }
}

/** How large a house is: half its width and depth, and how high its foot, its walls and its roof go. */
interface HouseSize {
  readonly w: number;
  readonly d: number;
  readonly foot: number;
  readonly top: number;
  readonly rise: number;
}

/** The pieces of one material as one shape, each with its own colour. */
function together(parts: readonly [Surface, Pieces][]): THREE.BufferGeometry {
  const colour = new THREE.Color();
  const all: Pieces & { readonly tones: number[] } = {
    places: [],
    ways: [],
    spots: [],
    corners: [],
    tones: [],
  };
  for (const [surface, { places, ways, spots, corners }] of parts) {
    const first = all.places.length / 3;
    for (const value of places) all.places.push(value);
    for (const value of ways) all.ways.push(value);
    for (const value of spots) all.spots.push(value);
    for (const point of corners) all.corners.push(first + point);
    colour.set(surface.colour);
    for (let point = 0; point < places.length / 3; point += 1) {
      all.tones.push(colour.r, colour.g, colour.b);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(all.places, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(all.ways, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(all.spots, 2));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(all.tones, 3));
  shape.setIndex(all.corners);
  return shape;
}

/** The flag in the wind, on a pole of that height. */
export function flag(x: number, y: number, high: number): THREE.Mesh {
  const [context, texture] = drawing(320, 200);
  context.fillStyle = '#00538f';
  context.fillRect(0, 0, 320, 200);
  context.fillStyle = '#f7c600';
  context.fillRect(100, 0, 40, 200);
  context.fillRect(0, 80, 320, 40);
  const cloth = new THREE.PlaneGeometry(2.4, 1.5, 18, 6);
  cloth.rotateX(Math.PI / 2);
  cloth.translate(1.25, 0, 0);
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = shared.clock;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float clock;')
      .replace(
        '#include <beginnormal_vertex>',
        'float ph = position.x * 3.1 - clock * 4.6, k = smoothstep(0.0, 1.6, position.x); vec3 objectNormal = normalize(vec3(-cos(ph) * 0.42 * k, -1.0, 0.0));',
      )
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed = position; transformed.y += sin(ph) * 0.14 * k + 0.03 * sin(clock * 2.1 + position.z * 2.0) * k; transformed.z -= 0.09 * position.x * position.x * 0.35;',
      );
  };
  const mesh = throwsShadow(new THREE.Mesh(cloth, material));
  mesh.position.set(x, y, high - 0.9);
  mesh.rotation.z = -0.5;
  return mesh;
}
