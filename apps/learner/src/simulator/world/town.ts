// What is built round a crossing: the houses, the fence, the street lamps and
// the flag. Their pieces are gathered by what they are made of, so that all of
// them take only a few drawings.
import type { Point } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { random } from './random';
import { drawing } from './signs';
import { Pile, casterOf, type Look } from './solid';
import { patterned, pictures, type Piece, type Surface } from './surfaces';

/** A wall or a roof has a pattern, and everything else is plain. */
type Stuff = Look | Surface;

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
/** What more than one kind of building is made of. */
export const white: Look = { colour: '#eceae4', rough: 0.62, bare: true };
export const metal: Look = { colour: '#5c6166', rough: 0.45, metal: 0.7, bare: true };
const lampMetal: Look = { colour: '#3d4247', rough: 0.5, metal: 0.55, bare: true };
const hedge: Look = { colour: '#1d2a12', rough: 1, bare: true };
const lampHead: Look = { colour: '#f3f4f2', rough: 0.4, bare: true, pattern: 'lamp' };
export const stone: Surface = { kind: 'plaster', colour: '#9a9890' };
const chimney: Surface = { kind: 'bricks', colour: '#8b5a46' };
const panes: Surface = { kind: 'pane', colour: '#59616a' };
/** What each house has in its own colour. */
const wall: Surface = { kind: 'boards', colour: '#ffffff' };
const cover: Surface = { kind: 'tiles', colour: '#ffffff' };
const leaf: Look = { colour: '#ffffff', rough: 0.5, bare: true };

export type Corner = readonly [x: number, y: number, z: number];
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
    pictures.rooms.value ??= rooms();
  }

  /** Begins something new at a place on the ground, turned by an angle. */
  protected stand(x: number, y: number, z: number, turn: number): void {
    this.ground.makeRotationZ(turn).setPosition(x, y, z);
    this.here.copy(this.ground);
  }

  /** Goes to a place in what is being built, turned by an angle. */
  protected to(x: number, y: number, z: number, turn: number): void {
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
  protected flat(stuff: Stuff, corners: readonly Corner[], spots: readonly Point[]): void {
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

  protected quad(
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
  protected box(stuff: Stuff, low: Corner, high: Corner, without = ''): void {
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
  protected shape(stuff: Stuff, geometry: THREE.BufferGeometry): void {
    const points = geometry.getAttribute('position').count;
    this.put(stuff, {
      places: Array.from(geometry.getAttribute('position').array),
      ways: Array.from(geometry.getAttribute('normal').array),
      spots: Array.from(geometry.getAttribute('uv').array),
      corners: Array.from(geometry.getIndex()?.array ?? Array(points).keys()),
    });
  }

  /** A round pipe through points. */
  protected pipe(stuff: Stuff, through: readonly Corner[], radius: number, sides = 8): void {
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
  protected window(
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
    const surfaces: Piece[] = [];
    for (const [stuff, pieces] of this.stock) {
      if ('kind' in stuff) surfaces.push({ surface: stuff, ...pieces });
      else {
        const shape = new THREE.BufferGeometry();
        shape.setAttribute('position', new THREE.Float32BufferAttribute(pieces.places, 3));
        shape.setAttribute('normal', new THREE.Float32BufferAttribute(pieces.ways, 3));
        shape.setIndex(pieces.corners);
        plain.add(shape, stuff);
      }
    }
    const [walls, others] = [patterned(surfaces), plain.mesh()];
    return all.add(walls, others, casterOf([walls.geometry, others.geometry], this.shadowsFrom));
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

/** The flag in the wind, on a pole of that height. */
export function flag(x: number, y: number, high: number): THREE.Group {
  const cloth = new Pile();
  // Its cross is yellow. In metres from the pole, and from the middle up.
  for (const [left, right] of [
    [0.05, 0.8],
    [0.8, 1.1],
    [1.1, 2.45],
  ] as const) {
    for (const [low, top] of [
      [-0.75, -0.15],
      [-0.15, 0.15],
      [0.15, 0.75],
    ] as const) {
      const yellow = left === 0.8 || low === -0.15;
      const [wide, tall] = [right - left, top - low];
      const field = new THREE.PlaneGeometry(wide, tall, Math.ceil(wide * 8), 2)
        .rotateX(Math.PI / 2)
        .translate(left + wide / 2, 0, low + tall / 2);
      cloth.addThin(field, {
        colour: yellow ? '#f7c600' : '#00538f',
        rough: 0.85,
        pattern: 'flag',
      });
    }
  }
  const [waves, all] = [cloth.mesh(), new THREE.Group()];
  // Its own shadow hangs still, and would lie on it in stripes.
  waves.receiveShadow = false;
  all.add(waves, casterOf([waves.geometry]));
  all.position.set(x, y, high - 0.9);
  all.rotation.z = -0.5;
  return all;
}
