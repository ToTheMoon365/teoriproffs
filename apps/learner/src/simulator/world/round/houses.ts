// The houses in the film of a round (EP-024). The open map has the corners of
// each house, how many storeys it has and sometimes its roof. The rest is made
// up: the colours, the windows and the doors. They grow out of the map around
// the car, each house as one piece.
import * as THREE from 'three';

import type { FilmHouse } from '../../../driving/film/scene';
import { shadowLayer } from '../shared';

import { material, rgb, shadowOf } from './seen';

type Corner = readonly [x: number, y: number, z: number];
type Flat = readonly (readonly [x: number, y: number])[];

/** What the shader draws on a side of a house. */
const kinds = { plain: 0, home: 1, flats: 2, tiles: 3, roof: 4 } as const;

const walls: Readonly<Record<FilmHouse['use'], readonly string[]>> = {
  home: ['#a8503f', '#e8c98a', '#f0eadf', '#cfd4d6', '#aebfca', '#b7bfa6', '#d9a882', '#efe3c8'],
  flats: ['#dcc79c', '#b8735c', '#d5d3cd', '#efe9dd', '#cdb9a0', '#c9d0d4'],
  other: ['#c8ccd0', '#bda98f', '#dedad0', '#a9b3ba'],
  shed: ['#a8503f', '#d8d5cc', '#8d8072', '#bfb39d'],
};
const tiles = ['#b8604a', '#a9523f', '#5a6068', '#6d5a52', '#c0705a'];
const felt = ['#9aa0a5', '#8b9196', '#a7a49c'];
const trim = '#f4f1ea';

/** How high a storey is, in metres. */
const storey = 2.9;
/** How far a roof reaches out over the walls, and how far in the slope of one with many corners goes, in metres. */
const eaves = { out: 0.45, thick: 0.2, in: 2.1, up: 1.5 };

/** How far a house reaches at most that grows as one, in metres. */
const mostAsOne = 26;

/** Gathers the sides of the houses near each other. */
class Sides {
  readonly places: number[] = [];
  readonly faces: number[] = [];
  readonly tints: number[] = [];
  readonly own: number[] = [];
  readonly spots: number[] = [];
  private house = { x: 0, y: 0, seed: 0, reach: 0 };
  private readonly colour = new THREE.Color();

  /** All that comes now belongs to a house: its middle, a number of its own and how far it reaches. */
  begin(house: { x: number; y: number; seed: number; reach: number }): void {
    this.house = house;
  }

  /** A side with three or four corners, against the clock as one sees it. Its size says how many windows it has. */
  add(corners: readonly Corner[], colour: string, kind: number, wide = 0, high = 0): void {
    const [a, b, c] = [corners[0]!, corners[1]!, corners[2]!];
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const face = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const long = Math.max(Math.hypot(...face), 1e-6);
    const { r, g, b: blue } = this.colour.setStyle(colour, THREE.LinearSRGBColorSpace);
    const four: readonly (readonly [number, number])[] = [
      [0, 0],
      [wide, 0],
      [wide, high],
      [0, high],
    ];
    for (const i of corners.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) {
      this.places.push(...corners[i]!);
      this.faces.push(...face.map((part) => Math.round((part / long) * 127)), 0);
      this.tints.push(Math.round(r * 255), Math.round(g * 255), Math.round(blue * 255), kind);
      // A house grows as one, and a long block from one end to the other.
      const { x, y, seed, reach } = this.house;
      const [ownX, ownY] = reach > mostAsOne ? corners[i]! : [x, y];
      this.own.push(ownX, ownY, seed, reach > mostAsOne ? 2 : reach);
      this.spots.push(...four[i]!, wide, high);
    }
  }

  shape(): THREE.BufferGeometry {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(this.places, 3));
    const faces = new THREE.InterleavedBuffer(Int8Array.from(this.faces), 4);
    shape.setAttribute('normal', new THREE.InterleavedBufferAttribute(faces, 3, 0, true));
    shape.setAttribute('tint', new THREE.BufferAttribute(Uint8Array.from(this.tints), 4, false));
    shape.setAttribute('own', new THREE.Float32BufferAttribute(this.own, 4));
    shape.setAttribute('spots', new THREE.Float32BufferAttribute(this.spots, 4));
    return shape;
  }
}

/** A number of its own for each house, from where it stands. */
const chance = (x: number, y: number, salt: number): number => {
  const all = Math.sin(x * 12.9898 + y * 78.233 + salt * 37.719) * 43_758.5453;
  return all - Math.floor(all);
};
const pick = (list: readonly string[], part: number): string =>
  list[Math.floor(part * list.length)]!;

/** The box around a house along its longest side: its middle, the way of its longer side, and half of each side. */
function boxOf(line: Flat) {
  let [longest, angle] = [0, 0];
  line.forEach(([x, y], i) => {
    const [nextX, nextY] = line[(i + 1) % line.length]!;
    const long = Math.hypot(nextX - x, nextY - y);
    if (long > longest) [longest, angle] = [long, Math.atan2(nextY - y, nextX - x)];
  });
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const along = line.map(([x, y]) => x * cos + y * sin);
  const across = line.map(([x, y]) => y * cos - x * sin);
  const [a, b, c, d] = [
    Math.min(...along),
    Math.max(...along),
    Math.min(...across),
    Math.max(...across),
  ];
  const [u, v] = [(a + b) / 2, (c + d) / 2];
  const turned = d - c > b - a;
  return {
    x: u * cos - v * sin,
    y: u * sin + v * cos,
    way: turned ? ([-sin, cos] as const) : ([cos, sin] as const),
    long: (turned ? d - c : b - a) / 2,
    wide: (turned ? b - a : d - c) / 2,
  };
}

/** The same line some metres farther in, or nothing when the house is too narrow for that. */
function inside(line: Flat, metres: number): Flat | undefined {
  const size = areaOf(line);
  const made = line.map(([x, y], i) => {
    const [beforeX, beforeY] = line[(i + line.length - 1) % line.length]!;
    const [nextX, nextY] = line[(i + 1) % line.length]!;
    const [one, other] = [
      Math.max(Math.hypot(x - beforeX, y - beforeY), 1e-6),
      Math.max(Math.hypot(nextX - x, nextY - y), 1e-6),
    ];
    const [ax, ay] = [(x - beforeX) / one, (y - beforeY) / one];
    const [bx, by] = [(nextX - x) / other, (nextY - y) / other];
    // Halfway between the two sides, as far in as both of them want.
    const [nx, ny] = [-ay - by, ax + bx];
    const reach = metres / Math.max(1 + ax * bx + ay * by, 0.3);
    return [x + nx * reach, y + ny * reach] as const;
  });
  const left = areaOf(made);
  return left > size * 0.12 && left < size ? made : undefined;
}

function areaOf(line: Flat): number {
  return line.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = line[(i + 1) % line.length]!;
    return sum + (x * nextY - nextX * y) / 2;
  }, 0);
}

function build(sides: Sides, { use, roof, storeys, line: numbers }: FilmHouse): void {
  let line: Flat = Array.from(
    { length: numbers.length / 2 },
    (_, i) => [numbers[2 * i]!, numbers[2 * i + 1]!] as const,
  );
  if (line.length < 3) return;
  if (areaOf(line) < 0) line = [...line].reverse();
  const size = areaOf(line);
  const box = boxOf(line);
  const { x, y } = box;
  const isSmall = use === 'home' || use === 'shed';
  const high =
    use === 'shed'
      ? 2.5
      : use === 'other'
        ? storeys * 3.4 + 1
        : storeys * storey + (isSmall ? 0.5 : 1);
  sides.begin({ x, y, seed: chance(x, y, 1), reach: Math.hypot(box.long, box.wide) });
  const wall = pick(walls[use], chance(x, y, 2));
  const kind = use === 'shed' ? kinds.plain : isSmall ? kinds.home : kinds.flats;
  line.forEach(([ax, ay], i) => {
    const [bx, by] = line[(i + 1) % line.length]!;
    const wide = Math.hypot(bx - ax, by - ay);
    sides.add(
      [
        [ax, ay, 0],
        [bx, by, 0],
        [bx, by, high],
        [ax, ay, high],
      ],
      wall,
      wide < 1.6 ? kinds.plain : kind,
      wide,
      high,
    );
  });

  const isBox = size > 0.84 * 4 * box.long * box.wide;
  if (isBox && (roof === 'gabled' || (roof !== 'flat' && isSmall && box.wide < 8))) {
    gable(
      sides,
      box,
      high,
      wall,
      use === 'shed' ? pick([...tiles, ...felt], chance(x, y, 3)) : pick(tiles, chance(x, y, 3)),
    );
    if (use === 'home') chimney(sides, box, high);
    return;
  }
  const isSloping = isSmall || roof === 'hipped' || roof === 'gabled';
  const top = pick(isSloping && box.long < 25 ? tiles : felt, chance(x, y, 3));
  const [within, up] = isSloping ? [eaves.in, eaves.up] : [0.35, 0.12];
  const inner = inside(line, within) ?? inside(line, within / 3);
  if (inner === undefined) {
    cover(sides, line, high, top);
    return;
  }
  line.forEach(([ax, ay], i) => {
    const next = (i + 1) % line.length;
    const [bx, by] = line[next]!;
    const [cx, cy] = inner[next]!;
    const [dx, dy] = inner[i]!;
    sides.add(
      [
        [ax, ay, high],
        [bx, by, high],
        [cx, cy, high + up],
        [dx, dy, high + up],
      ],
      isSloping ? top : trim,
      isSloping ? kinds.tiles : kinds.plain,
      Math.hypot(bx - ax, by - ay),
      Math.hypot(within, up),
    );
  });
  cover(sides, inner, high + up, top);
}

/** A level roof over a line. */
function cover(sides: Sides, line: Flat, high: number, colour: string): void {
  const contour = line.map(([x, y]) => new THREE.Vector2(x, y));
  for (const corners of THREE.ShapeUtils.triangulateShape(contour, [])) {
    sides.add(
      corners.map((corner) => [...line[corner]!, high] as const),
      colour,
      kinds.roof,
    );
  }
}

type Box = ReturnType<typeof boxOf>;
/** Where a place is that lies so far along the longer side of a house, and so far across it. */
const on =
  ({ x, y, way: [cos, sin] }: Box) =>
  (along: number, across: number, z: number): Corner => [
    x + along * cos - across * sin,
    y + along * sin + across * cos,
    z,
  ];

/** A roof with a ridge along the house, which reaches out over the walls. */
function gable(sides: Sides, box: Box, high: number, wall: string, colour: string): void {
  const at = on(box);
  const { long, wide } = box;
  const up = Math.min(wide * 0.72, 3.4);
  const ridge = high + up;
  const [end, side] = [long + eaves.out, wide + eaves.out];
  const low = high - (eaves.out * up) / wide;
  for (const way of [1, -1]) {
    sides.add(
      [
        at(way * long, -way * wide, high),
        at(way * long, way * wide, high),
        at(way * long, 0, ridge),
      ],
      wall,
      kinds.plain,
    );
    const slope = Math.hypot(side, ridge - low);
    const [a, b] = [at(way * end, -way * side, low), at(-way * end, -way * side, low)];
    const [c, d] = [at(-way * end, 0, ridge), at(way * end, 0, ridge)];
    const above = ([x, y, z]: Corner): Corner => [x, y, z + eaves.thick];
    // Its tiles, its edge over the wall, and its two ends.
    sides.add([b, a, d, c].map(above), colour, kinds.tiles, 2 * end, slope);
    sides.add([b, a, above(a), above(b)], trim, kinds.plain);
    sides.add([a, d, above(d), above(a)], trim, kinds.plain);
    sides.add([c, b, above(b), above(c)], trim, kinds.plain);
  }
}

function chimney(sides: Sides, box: Box, high: number): void {
  const at = on(box);
  const [middle, r] = [box.long * 0.35, 0.36];
  const [from, to] = [high + 0.5, high + Math.min(box.wide * 0.72, 3.4) + 0.95];
  const spots = [
    [middle - r, -r],
    [middle + r, -r],
    [middle + r, r],
    [middle - r, r],
  ] as const;
  spots.forEach(([a, b], i) => {
    const [c, d] = spots[(i + 1) % 4]!;
    sides.add([at(a, b, from), at(c, d, from), at(c, d, to), at(a, b, to)], '#9a5a48', kinds.plain);
  });
  sides.add(
    spots.map(([a, b]) => at(a, b, to)),
    '#4c4a49',
    kinds.plain,
  );
}

const head = `attribute vec4 tint; attribute vec4 own; attribute vec4 spots;
varying vec3 vWay, vPlace; varying vec4 vTint, vSpots; varying float vSeed, vUp;`;
const point = `float up = pops(standing(own.xy)) * clears(own.xy, own.w);
  place = up < 0.01 ? vec3(0.0, 0.0, -1e5) : vec3(position.xy, position.z * up);`;

const look = material(
  {
    head,
    faces: true,
    point: `${point}
  vWay = normalize(vec3(normal.xy, normal.z / max(up, 0.05))); vPlace = place;
  vTint = vec4(tint.rgb / 255.0, tint.a); vSpots = spots; vSeed = own.z; vUp = up;`,
    paint: `vec3 colour = vTint.rgb; int kind = int(vTint.a + 0.5);
  float soft = max(length(fwidth(vSpots.xy)), 0.001), shine = 0.0;
  if (kind == 1 || kind == 2) {
    // The windows of each storey, with a door in the wall of a home.
    bool home = kind == 1;
    float high = home ? 2.9 : 2.95, apart = home ? 3.1 : 2.7, count = max(1.0, floor((vSpots.z - 0.6) / apart));
    vec2 cell = vec2(vSpots.z / count, high), at = vec2(vSpots.x, vSpots.y - 0.25), which = floor(at / cell);
    vec2 from = at - (which + vec2(0.5, 0.56)) * cell;
    vec2 size = home ? vec2(0.6, 0.6) : vec2(0.64, 0.6);
    float own = fract(sin(dot(which, vec2(12.9, 78.2)) + vSeed * 91.7) * 43758.5);
    bool door = home && which.y < 0.5 && which.x == floor(count * 0.5) && vSeed * vSpots.z > 4.0;
    if (door) { size = vec2(0.52, 1.05); from.y += 0.42; }
    vec2 edge = abs(from) - size;
    float frame = 1.0 - smoothstep(0.12 - soft, 0.12 + soft, max(edge.x, edge.y));
    float glass = 1.0 - smoothstep(-soft, soft, max(edge.x, edge.y));
    float fits = step((which.y + 1.0) * high, vSpots.w + 0.3) * step(0.0, at.y) * (1.0 - smoothstep(0.7, 1.6, soft));
    vec3 pane = door ? mix(${rgb('#5b4a3f')}, ${rgb('#3f5d56')}, own) : mix(${rgb('#46555f')}, ${rgb('#9fb2bd')}, clamp(0.25 + from.y * 0.55 + 0.4 * own, 0.0, 1.0));
    colour = mix(colour, ${rgb('#f7f5f0')}, frame * fits);
    colour = mix(colour, pane, glass * fits); shine = door ? 0.0 : glass * fits;
    // The wall is darker down by the ground.
    colour *= mix(0.86, 1.0, smoothstep(0.0, 1.6, vSpots.y));
  } else if (kind == 3) {
    float row = abs(fract(vSpots.y / 0.42) - 0.5);
    colour *= 1.0 - 0.16 * smoothstep(0.30, 0.5, row) * (1.0 - smoothstep(0.1, 0.35, soft));
  }
  float sun = max(dot(normalize(vWay), sunWay), 0.0) * getShadowMask();
  gl_FragColor = vec4(mix(lit(colour, normalize(vWay), sun), colour * 1.08, shine * 0.6), 1.0);`,
  },
  false,
);
const shadow = shadowOf(head, point);

/** The houses lie in squares of so many metres, so that the phone draws only those that it sees. */
const square = 260;

export class Houses {
  readonly object = new THREE.Group();
  private readonly squares: {
    readonly mesh: THREE.Mesh;
    readonly x: number;
    readonly y: number;
  }[] = [];

  constructor(all: readonly FilmHouse[]) {
    const near = new Map<string, FilmHouse[]>();
    for (const house of all) {
      const [x, y] = [house.line[0] ?? 0, house.line[1] ?? 0].map((at) => Math.floor(at / square));
      const key = `${String(x)} ${String(y)}`;
      const there = near.get(key);
      if (there === undefined) near.set(key, [house]);
      else there.push(house);
    }
    for (const [key, houses] of near) {
      const sides = new Sides();
      for (const house of houses) build(sides, house);
      if (sides.places.length === 0) continue;
      const mesh = new THREE.Mesh(sides.shape(), look);
      mesh.customDepthMaterial = shadow;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.layers.enable(shadowLayer);
      const [x = 0, y = 0] = key.split(' ').map((at) => (Number(at) + 0.5) * square);
      this.squares.push({ mesh, x, y });
      this.object.add(mesh);
    }
  }

  /** Draws only the squares where a house stands up. */
  follow(x: number, y: number, reach: number): void {
    for (const { mesh, x: there, y: up } of this.squares) {
      mesh.visible = reach > 1 && Math.hypot(there - x, up - y) < reach + square;
    }
  }
}
