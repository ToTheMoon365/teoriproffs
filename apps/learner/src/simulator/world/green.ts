// The trees, the hedges, the grass and the edge of the forest. Each tree grows
// from a number of its own. What stands in the same direction is one drawing,
// so that what is out of sight costs nothing.
import { clamp, mix, type Point } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { noiseMap } from './ground';
import { leafMaterial, tiles, type Tile } from './leaves';
import { random } from './random';
import { rest } from './rest';
import { shared, throwsShadow } from './shared';
import { drawing } from './signs';
import { linear } from './solid';

const hsl = (hue: number, saturation: number, light: number): string =>
  `hsl(${String(hue)},${String(saturation)}%,${String(light)}%)`;

/** The bark, where `own` is a place on its own tree. The white one is that of a birch. */
function barkMaterial(): THREE.Material {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.92 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.noiseTex = { value: noiseMap() };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec4 tint; attribute vec3 own; varying vec4 vTint; varying vec3 vOwn;\n${linear}`,
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvTint = vec4(linear(tint.rgb), tint.a); vOwn = own;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vTint; varying vec3 vOwn; uniform sampler2D noiseTex;',
      )
      .replace(
        '#include <color_fragment>',
        `float an = atan(vOwn.y, vOwn.x); diffuseColor.rgb = vTint.rgb;
if (vTint.a > 0.5) { vec4 q = texture2D(noiseTex, vec2(an * 0.12, vOwn.z * 0.9)), w = texture2D(noiseTex, vec2(an * 0.05, vOwn.z * 0.21)); float mk = smoothstep(0.60, 0.66, q.r) * smoothstep(0.42, 0.6, w.r) + smoothstep(0.7, 0.0, vOwn.z) * smoothstep(0.35, 0.6, q.a); diffuseColor.rgb = mix(diffuseColor.rgb * (0.86 + 0.2 * w.r), vec3(0.045, 0.04, 0.036), clamp(mk, 0.0, 1.0)); }
else { vec4 q = texture2D(noiseTex, vec2(an * 0.5, vOwn.z * 0.16)); diffuseColor.rgb *= 0.55 + 0.9 * q.a * q.r * 1.6; }`,
      );
  };
  return material;
}

type Vector = THREE.Vector3;
type Tint = readonly [red: number, green: number, blue: number];
const at = (x: number, y: number, z: number): Vector => new THREE.Vector3(x, y, z);
const upwards = at(0, 0, 1);

/** A card with leaves on it: its middle, half of its two sides, the way that its light comes from, how much light reaches it, its tint and how much it sways. */
interface Card {
  readonly middle: Vector;
  readonly across: Vector;
  readonly along: Vector;
  readonly facing: Vector;
  readonly open: number;
  readonly tint: Tint;
  readonly tile: Tile;
  readonly sway: number;
}

/** From where to where each tile goes in the picture, as whole numbers, a little inside its edges. */
const rims = Object.fromEntries(
  Object.entries(tiles).map(([tile, corner]) => [
    tile,
    corner.map((from) => [from + 0.004, from + 0.496].map((part) => Math.round(part * 65_535))),
  ]),
) as unknown as Readonly<Record<Tile, readonly [Point, Point]>>;

/**
 * Cards as the graphics chip reads them, with four points each. There are some
 * fifty thousand of them, so nothing in here makes a list for each one.
 */
class Cards {
  count = 0;
  places = new Float32Array(12 * 256);
  lights = new Int8Array(16 * 256);
  spots = new Uint16Array(8 * 256);
  tints = new Uint8Array(16 * 256);

  /** Makes room for so many cards in all. */
  room(count: number): void {
    if (this.places.length >= count * 12) return;
    const most = Math.max(count, (this.places.length / 12) * 2);
    const { places, lights, spots, tints } = this;
    this.places = new Float32Array(12 * most);
    this.places.set(places);
    this.lights = new Int8Array(16 * most);
    this.lights.set(lights);
    this.spots = new Uint16Array(8 * most);
    this.spots.set(spots);
    this.tints = new Uint8Array(16 * most);
    this.tints.set(tints);
  }

  add({ middle, across, along, facing, open, tint, tile, sway }: Card): void {
    this.room(this.count + 1);
    const { places, lights, spots, tints } = this;
    const [aside, down] = rims[tile];
    for (let corner = 0; corner < 4; corner += 1) {
      const point = this.count * 4 + corner;
      const i = corner === 1 || corner === 2 ? 1 : -1;
      const j = corner > 1 ? 1 : -1;
      places[point * 3] = middle.x + across.x * i + along.x * j;
      places[point * 3 + 1] = middle.y + across.y * i + along.y * j;
      places[point * 3 + 2] = middle.z + across.z * i + along.z * j;
      lights[point * 4] = Math.round(facing.x * 127);
      lights[point * 4 + 1] = Math.round(facing.y * 127);
      lights[point * 4 + 2] = Math.round(facing.z * 127);
      lights[point * 4 + 3] = Math.round(open * 127);
      spots[point * 2] = aside[i < 0 ? 0 : 1];
      spots[point * 2 + 1] = down[j < 0 ? 1 : 0];
      for (let part = 0; part < 3; part += 1) {
        tints[point * 4 + part] = Math.min(Math.round(tint[part]! * 127.5), 255);
      }
      tints[point * 4 + 3] = Math.min(Math.round(sway * 127.5), 255);
    }
    this.count += 1;
  }

  /** Adds all the cards of a tree where it stands. */
  plant(tree: Cards, { x, y, size, turn = 0 }: TreeAt): void {
    this.room(this.count + tree.count);
    const { places, lights } = this;
    const { places: own, lights: ownLights } = tree;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const first = this.count * 4;
    for (let point = 0; point < tree.count * 4; point += 1) {
      const from = point * 3;
      const to = (first + point) * 3;
      const px = own[from]! * size;
      const py = own[from + 1]! * size;
      places[to] = x + px * cos - py * sin;
      places[to + 1] = y + px * sin + py * cos;
      places[to + 2] = 0.1 + own[from + 2]! * size;
      const lit = point * 4;
      const put = (first + point) * 4;
      const nx = ownLights[lit]!;
      const ny = ownLights[lit + 1]!;
      lights[put] = Math.round(nx * cos - ny * sin);
      lights[put + 1] = Math.round(nx * sin + ny * cos);
      lights[put + 2] = ownLights[lit + 2]!;
      lights[put + 3] = ownLights[lit + 3]!;
    }
    this.spots.set(tree.spots.subarray(0, tree.count * 8), first * 2);
    this.tints.set(tree.tints.subarray(0, tree.count * 16), first * 4);
    this.count += tree.count;
  }

  mesh(material: THREE.Material): THREE.Mesh {
    const { count } = this;
    const shape = new THREE.BufferGeometry();
    const light = new THREE.InterleavedBuffer(this.lights.slice(0, count * 16), 4);
    const set = (name: string, values: Float32Array | Uint16Array | Uint8Array, size: number) =>
      shape.setAttribute(
        name,
        new THREE.BufferAttribute(
          values.slice(0, count * 4 * size),
          size,
          !(values instanceof Float32Array),
        ),
      );
    set('position', this.places, 3);
    set('uv', this.spots, 2);
    set('tint', this.tints, 4);
    shape.setAttribute('normal', new THREE.InterleavedBufferAttribute(light, 3, 0, true));
    shape.setAttribute('open', new THREE.InterleavedBufferAttribute(light, 1, 3, true));
    const index = new (count * 4 < 65_536 ? Uint16Array : Uint32Array)(count * 6);
    const corners = [0, 1, 2, 0, 2, 3];
    for (let at = 0; at < index.length; at += 1) {
      index[at] = Math.floor(at / 6) * 4 + corners[at % 6]!;
    }
    shape.setIndex(new THREE.BufferAttribute(index, 1));
    const mesh = new THREE.Mesh(shape, material);
    mesh.receiveShadow = true;
    return mesh;
  }
}

/** The trunks and the branches: round pieces of wood. */
class Wood {
  readonly places: number[] = [];
  readonly ways: number[] = [];
  /** Where each point is on its own tree. */
  readonly own: number[] = [];
  readonly tints: number[] = [];
  readonly corners: number[] = [];

  /** A piece of wood along points, thinner towards its end. */
  branch(line: readonly Vector[], [thick, thin]: readonly [number, number], sides: number): void {
    const first = this.places.length / 3;
    const [aside, over, along] = [at(0, 0, 0), at(0, 0, 0), at(0, 0, 0)];
    for (const [index, point] of line.entries()) {
      const next = line[Math.min(line.length - 1, index + 1)]!;
      along.subVectors(next, line[Math.max(0, index - 1)]!).normalize();
      if (index === 0) {
        aside.crossVectors(along, Math.abs(along.z) < 0.9 ? upwards : at(1, 0, 0)).normalize();
      } else aside.addScaledVector(along, -aside.dot(along)).normalize();
      over.crossVectors(along, aside);
      const radius = mix(thick, thin, index / (line.length - 1)) * (index === 0 ? 1.25 : 1);
      for (let side = 0; side <= sides; side += 1) {
        const angle = (2 * Math.PI * side) / sides;
        const way = over
          .clone()
          .multiplyScalar(Math.sin(angle))
          .addScaledVector(aside, Math.cos(angle));
        this.ways.push(way.x, way.y, way.z);
        way.multiplyScalar(radius).add(point);
        this.places.push(way.x, way.y, way.z);
      }
    }
    for (let ring = 0; ring < line.length - 1; ring += 1) {
      for (let side = 0; side < sides; side += 1) {
        const a = first + ring * (sides + 1) + side;
        const b = a + sides + 1;
        this.corners.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  /** Adds the wood of a tree where it stands. */
  plant(tree: Wood, { kind, x, y, size, turn = 0 }: TreeAt): void {
    const first = this.places.length / 3;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const hex = new THREE.Color(bark[kind]).getHex();
    for (let point = 0; point < tree.places.length; point += 3) {
      const px = tree.places[point]!;
      const py = tree.places[point + 1]!;
      const pz = tree.places[point + 2]!;
      const nx = tree.ways[point]!;
      const ny = tree.ways[point + 1]!;
      this.places.push(
        x + (px * cos - py * sin) * size,
        y + (px * sin + py * cos) * size,
        0.1 + pz * size,
      );
      this.ways.push(nx * cos - ny * sin, nx * sin + ny * cos, tree.ways[point + 2]!);
      this.own.push(px, py, pz);
      this.tints.push(hex >> 16, (hex >> 8) & 255, hex & 255, kind === 'birch' ? 255 : 0);
    }
    for (const corner of tree.corners) this.corners.push(first + corner);
  }

  mesh(material: THREE.Material): THREE.Mesh {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(this.places, 3));
    shape.setAttribute('normal', new THREE.Float32BufferAttribute(this.ways, 3));
    shape.setAttribute('own', new THREE.Float32BufferAttribute(this.own, 3));
    shape.setAttribute('tint', new THREE.Uint8BufferAttribute(this.tints, 4, true));
    shape.setIndex(this.corners);
    const mesh = new THREE.Mesh(shape, material);
    mesh.receiveShadow = true;
    return mesh;
  }
}

export type TreeKind = 'broad' | 'birch' | 'spruce' | 'bush';
/** Where a tree stands, how large it is and which way it is turned. */
export interface TreeAt {
  readonly kind: TreeKind;
  /** The number that it grows from. */
  readonly seed: number;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly turn?: number;
}
const bark: Readonly<Record<TreeKind, string>> = {
  broad: '#5f5347',
  birch: '#dcd8cf',
  spruce: '#5a4436',
  bush: '#5f5347',
};

/** One tree. */
interface Tree {
  readonly wood: Wood;
  readonly leaves: Cards;
}
type Between = (from: number, to: number) => number;

/** A spruce: rows of branches round its trunk, longer towards the ground. One far away has fewer. */
function spruce(far: boolean, between: Between): Tree {
  const { wood, leaves } = { wood: new Wood(), leaves: new Cards() };
  const high = between(9.5, 12.5);
  wood.branch([at(0, 0, -0.1), at(0.02, 0.01, high * 0.5), at(0, 0, high)], [0.17, 0.02], 7);
  const rows = far ? 19 : 34;
  for (let row = 0; row < rows; row += 1) {
    const part = row / (rows - 1);
    const z = 0.7 + (high - 0.95) * part ** 0.92;
    const reach = (2.35 * (1 - part) ** 0.86 + 0.16) * between(0.86, 1.1);
    const count = Math.round(mix(far ? 8 : 11, far ? 4 : 5, part));
    const start = between(0, 6.28);
    for (let branch = 0; branch < count; branch += 1) {
      const angle = start + (2 * Math.PI * branch) / count + between(-0.2, 0.2);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const long = reach * between(0.84, 1.12);
      const along = at(cos, sin, mix(-0.34, 0.12, part) + between(-0.07, 0.07)).normalize();
      const middle = along
        .clone()
        .multiplyScalar(long / 2)
        .add(at(0, 0, z));
      const bright = between(0.82, 1.2);
      const tint: Tint = [1.12 * bright, 1.24 * bright, 1.1 * bright];
      leaves.add({
        middle,
        across: along.clone().multiplyScalar(long / 2),
        along: at(-sin, cos, 0).multiplyScalar(long * 0.36),
        facing: at(cos * 0.75, sin * 0.75, 0.72).normalize(),
        open: mix(0.42, 1, clamp(part * 0.6 + 0.35, 0, 1)),
        tint,
        tile: 'spruce',
        sway: 0.5,
      });
      // The twigs that hang from the branch.
      leaves.add({
        middle: middle.clone().add(at(0, 0, -long * 0.1)),
        across: along.clone().multiplyScalar(long / 2.1),
        along: at(-sin * 0.45, cos * 0.45, -0.9)
          .normalize()
          .multiplyScalar(long * 0.26),
        facing: at(cos, sin, 0.1).normalize(),
        open: 0.45,
        tint: [0.8 * tint[0], 0.8 * tint[1], 0.8 * tint[2]],
        tile: 'spruce',
        sway: 0.6,
      });
    }
  }
  leaves.add({
    middle: at(0, 0, high - 0.05),
    across: at(0, 0, 0.42),
    along: at(0.16, 0, 0),
    facing: upwards,
    open: 1,
    tint: [1, 1.1, 1],
    tile: 'spruce',
    sway: 0.6,
  });
  return { wood, leaves };
}

/** What the trees with leaves differ in: how many balls of leaves they have, how many cards those have, and their sizes in metres. */
const crowns = {
  broad: { clumps: 17, cards: 44, ball: 1.16, card: 0.56, trunk: 0.19, branch: 0.075 },
  birch: { clumps: 15, cards: 40, ball: 0.86, card: 0.52, trunk: 0.14, branch: 0.045 },
  bush: { clumps: 7, cards: 26, ball: 0.5, card: 0.3, trunk: 0, branch: 0 },
} as const;

/** A tree with leaves, or a bush: balls of leaves round a trunk. One far away has fewer and larger cards. */
function leafy(kind: keyof typeof crowns, far: boolean, between: Between): Tree {
  const { wood, leaves } = { wood: new Wood(), leaves: new Cards() };
  const look = crowns[kind];
  const [birch, bush] = [kind === 'birch', kind === 'bush'];
  const high = bush ? between(1, 1.6) : birch ? between(8.5, 11) : between(7.2, 9.2);
  const low = bush ? 0.1 : birch ? high * 0.24 : high * 0.27;
  const crown = bush ? between(0.8, 1.15) : birch ? between(1.9, 2.4) : between(2.5, 3.1);
  const [middle, half] = [(high + low) / 2, (high - low) / 2];
  const lean = at(between(-0.35, 0.35), between(-0.35, 0.35), 0);
  const trunk = (part: number): Vector =>
    at(lean.x * part * part, lean.y * part * part, high * 0.94 * part);
  if (!bush) {
    wood.branch(
      [at(0, 0, -0.1), ...[0.15, 0.35, 0.6, 0.8, 1].map(trunk)],
      [look.trunk, 0.025],
      far ? 5 : 9,
    );
  }
  const shift = at(lean.x * 0.5, lean.y * 0.5, 0);
  for (let clump = 0; clump < look.clumps; clump += 1) {
    const rise = Math.asin(clamp(1 - (2 * (clump + 0.5)) / look.clumps, -1, 1));
    const angle = clump * 2.39996 + between(-0.4, 0.4);
    // A birch is narrow at its top.
    const narrow = birch ? Math.max(0.35, 1 - 0.55 * Math.max(0, Math.sin(rise))) : 1;
    const out = Math.cos(rise) * crown * (clump === 0 ? 0.1 : between(0.52, 0.74)) * narrow;
    const heart = at(
      Math.cos(angle) * out,
      Math.sin(angle) * out,
      middle + Math.sin(rise) * half * between(0.74, 0.84),
    ).add(shift);
    const ball = look.ball * between(0.82, 1.18);
    // The branches of the trees far away are hidden in their leaves.
    if (!bush && !far) {
      const from = trunk(clamp((heart.z / high) * 0.72 - 0.02, 0.18, 0.9));
      const bend = from
        .clone()
        .lerp(heart, 0.55)
        .add(at(0, 0, -0.12));
      wood.branch([from, bend, heart], [look.branch, 0.014], 5);
    }
    const count = Math.round(look.cards * (far ? 0.42 : 1));
    const clumpBright = between(0.86, 1.14);
    for (let card = 0; card < count; card += 1) {
      const down = Math.acos(1 - (2 * (card + 0.5)) / count);
      const round = card * 2.39996 + clump;
      const outwards = at(
        Math.sin(down) * Math.cos(round),
        Math.sin(down) * Math.sin(round),
        Math.cos(down),
      );
      const place = heart.clone().addScaledVector(outwards, ball * between(0.62, 1.02));
      const from = place.clone().sub(shift);
      from.z = (place.z - middle) * (crown / half) * 0.9;
      const deep = clamp(from.length() / (crown * 1.05), 0, 1);
      const facing = from
        .normalize()
        .lerp(outwards, 0.55)
        .add(at(0, 0, 0.18))
        .normalize();
      const size = look.card * (far ? 1.42 : 1) * between(0.8, 1.25);
      const open = clamp(0.16 + 0.74 * deep ** 2.2 + 0.24 * outwards.z, 0.1, 1);
      const bright = clumpBright * between(0.86, 1.14);
      if (birch) {
        const turn = between(0, 6.28);
        leaves.add({
          middle: place.add(at(0, 0, -0.12)),
          across: at(Math.cos(turn), Math.sin(turn), between(-0.1, 0.1))
            .normalize()
            .multiplyScalar(size * 0.92),
          along: at(between(-0.25, 0.25), between(-0.25, 0.25), 1)
            .normalize()
            .multiplyScalar(size * 1.12),
          facing,
          open,
          tint: [1.08 * bright, 1.1 * bright, 0.86 * bright],
          tile: 'birch',
          sway: 1.4,
        });
        continue;
      }
      const wild = at(between(-1, 1), between(-1, 1), between(-1, 1));
      const [across, along] = sidesOf(
        outwards.clone().lerp(wild, 0.42).normalize(),
        between(0, 6.28),
        size,
      );
      leaves.add({
        middle: place,
        across,
        along,
        facing,
        open,
        tint: [bright, bright, 0.92 * bright],
        tile: 'broad',
        sway: bush ? 0.4 : 1,
      });
    }
  }
  return { wood, leaves };
}

/** Half of the two sides of a card that looks one way, turned round that way by an angle. */
function sidesOf(way: Vector, turn: number, size: number): [across: Vector, along: Vector] {
  const u = at(0, 0, 0)
    .crossVectors(way, Math.abs(way.z) < 0.9 ? upwards : at(1, 0, 0))
    .normalize();
  const v = at(0, 0, 0).crossVectors(way, u);
  const [cos, sin] = [Math.cos(turn) * size, Math.sin(turn) * size];
  return [
    u.clone().multiplyScalar(cos).addScaledVector(v, sin),
    v.multiplyScalar(cos).addScaledVector(u, -sin),
  ];
}

/** A tree from its number, which is the same each time. */
function grow(kind: TreeKind, seed: number, far: boolean): Tree {
  const chance = random(seed * 7919 + 13);
  const between: Between = (from, to) => from + (to - from) * chance();
  return kind === 'spruce' ? spruce(far, between) : leafy(kind, far, between);
}

let trunks: THREE.Material | null = null;

/** Trees, hedges and grass, gathered by where they stand. */
export class Greenery {
  private readonly areas = new Map<string, Cards>();
  private readonly wood = { near: new Wood(), far: new Wood() };
  private readonly grown = new Map<string, Tree>();
  /** What throws shadows stands at most so far from the middle to each side, in metres. */
  private readonly shadowsFrom: number;

  constructor(shadowsFrom: number) {
    this.shadowsFrom = shadowsFrom;
  }

  /** The cards of an area: a quarter of the ground, or what throws shadows in it. */
  private area(name: string): Cards {
    const cards = this.areas.get(name) ?? new Cards();
    this.areas.set(name, cards);
    return cards;
  }
  private quarter(x: number, y: number): string {
    return `${x < 0 ? 'west' : 'east'} ${y < 0 ? 'south' : 'north'}`;
  }

  /** Plants a tree. Those far away are simpler, and are gathered by the way that one looks at them from the middle. */
  tree(tree: TreeAt, far = false): void {
    const { kind, seed, x, y } = tree;
    const name = `${kind} ${String(seed)} ${String(far)}`;
    const grown = this.grown.get(name) ?? grow(kind, seed, far);
    this.grown.set(name, grown);
    const shades = !far && Math.max(Math.abs(x), Math.abs(y)) < this.shadowsFrom;
    const sector = Math.floor((Math.atan2(y, x) / Math.PI) * 6);
    const area = far ? `far ${String(sector)}` : this.quarter(x, y);
    this.area(shades ? `${area} shades` : area).plant(grown.leaves, tree);
    this.wood[far ? 'far' : 'near'].plant(grown.wood, tree);
  }

  /** The leaves of a clipped hedge from one point to another. */
  hedge([x0, y0]: Point, [x1, y1]: Point, high: number, thick: number, seed: number): void {
    const cards = this.area(this.quarter((x0 + x1) / 2, (y0 + y1) / 2));
    const chance = random(seed);
    const from = at(x0, y0, 0);
    const way = at(x1 - x0, y1 - y0, 0);
    const long = way.length();
    way.normalize();
    const side = at(-way.y, way.x, 0);
    const shake = (much: number): Vector =>
      at((chance() - 0.5) * much, (chance() - 0.5) * much, (chance() - 0.5) * much);
    /** Leaves on one side of it, where `spot` gives a place. */
    const cover = (facing: Vector, count: number, spot: (a: number, b: number) => Vector): void => {
      for (let card = 0; card < count; card += 1) {
        const middle = spot(chance(), chance()).add(shake(0.05));
        const looks = facing.clone().add(shake(0.9)).normalize();
        const turn = chance() * 6.28;
        const [across, along] = sidesOf(looks, turn, 0.2 + chance() * 0.1);
        const bright = 0.78 + chance() * 0.4;
        cards.add({
          middle,
          across,
          along,
          facing: facing
            .clone()
            .add(at(0, 0, 0.25))
            .normalize(),
          open: clamp(0.35 + 0.6 * (middle.z / high), 0, 1),
          tint: [0.9 * bright, bright, 0.8 * bright],
          tile: 'broad',
          sway: 0.25,
        });
      }
    };
    const on = (part: number): Vector =>
      from.clone().addScaledVector(way, part * (long + 0.2) - 0.1);
    for (const facing of [side, side.clone().negate()]) {
      cover(facing, Math.round((long + 0.2) * high * 17), (a, b) =>
        on(a)
          .addScaledVector(facing, thick * 0.46)
          .setZ(0.06 + b * (high - 0.08)),
      );
    }
    cover(upwards, Math.round((long + 0.2) * thick * 17), (a, b) =>
      on(a)
        .addScaledVector(side, (b - 0.5) * thick)
        .setZ(high * 0.97),
    );
    for (const end of [-thick * 0.42, long + thick * 0.42]) {
      const facing = way.clone().multiplyScalar(Math.sign(end));
      cover(facing, Math.round(thick * high * 17), (a, b) =>
        from
          .clone()
          .addScaledVector(way, end)
          .addScaledVector(side, (a - 0.5) * thick)
          .setZ(b * high),
      );
    }
  }

  /** Tufts of grass where `place` puts them. */
  grass(count: number, place: (chance: () => number) => Point): void {
    const chance = random(5);
    for (let tuft = 0; tuft < count; tuft += 1) {
      const [x, y] = place(chance);
      const cards = this.area(this.quarter(x, y));
      const turn = chance() * 3.14;
      const half = 0.1 + chance() * 0.12;
      const high = 0.055 + chance() * 0.085;
      const bright = 0.72 + chance() * 0.42;
      for (const angle of [turn, turn + Math.PI / 2]) {
        cards.add({
          middle: at(x, y, 0.12 + high * 0.9),
          across: at(Math.cos(angle) * half, Math.sin(angle) * half, 0),
          along: at(0, 0, high),
          facing: upwards,
          open: 0.86,
          tint: [bright, bright, 0.8 * bright],
          tile: 'grass',
          sway: 0.35,
        });
      }
    }
  }

  /** Everything that has been planted. */
  async object(): Promise<THREE.Group> {
    const all = new THREE.Group();
    trunks ??= barkMaterial();
    for (const [name, cards] of this.areas) {
      const mesh = cards.mesh(leafMaterial);
      all.add(name.endsWith('shades') ? throwsShadow(mesh) : mesh);
      await rest();
    }
    for (const wood of [this.wood.near, this.wood.far]) {
      if (wood.places.length === 0) continue;
      const mesh = wood.mesh(trunks);
      all.add(wood === this.wood.near ? throwsShadow(mesh) : mesh);
    }
    return all;
  }
}

/** The edge of the forest far away, as one ring with a drawn picture. */
export function horizon(radius = 170, high = 17): THREE.Mesh {
  const [wide, tall] = [2048, 256];
  const [context, picture] = drawing(wide, tall);
  const chance = random(31);
  /** How high the forest is, which goes up and down round the ring. */
  const rise = (part: number): number =>
    0.5 +
    0.2 * Math.sin(part * 6.283 * 3 + 1) +
    0.14 * Math.sin(part * 6.283 * 7) +
    0.1 * Math.sin(part * 6.283 * 17 + 2);
  const spruceAt = (x: number, height: number, light: number): void => {
    context.fillStyle = hsl(
      128 + chance() * 24,
      20 + chance() * 12,
      light * (0.62 + 0.3 * chance()),
    );
    const width = height * 0.17;
    const rows = Array.from({ length: 9 }, (_, row) => row + 1);
    const half = (row: number): number => width * (row / 9) * (row % 2 === 1 ? 1.12 : 0.8);
    const down = (row: number): number => tall - height + (height * row) / 9;
    context.beginPath();
    context.moveTo(x, tall - height);
    for (const row of rows) context.lineTo(x + half(row), down(row));
    for (const row of rows.reverse()) context.lineTo(x - half(row), down(row));
    context.fill();
  };
  const leafyAt = (x: number, height: number, light: number): void => {
    context.fillStyle = hsl(
      84 + chance() * 26,
      28 + chance() * 14,
      light * (0.95 + 0.4 * chance()),
    );
    for (let ball = 0; ball < 11; ball += 1) {
      context.beginPath();
      context.arc(
        x + (chance() - 0.5) * height * 0.42,
        tall - height * (0.28 + 0.5 * chance()),
        height * (0.11 + 0.07 * chance()),
        0,
        7,
      );
      context.fill();
    }
    context.fillRect(x - height * 0.12, tall - height * 0.32, height * 0.24, height * 0.32);
  };
  // Three rows of trees, the farthest first. A tree at the end of the picture stands at its start too.
  for (const [size, light, count] of [
    [1, 31, 190],
    [0.8, 24, 230],
    [0.58, 18, 260],
  ] as const) {
    for (let tree = 0; tree < count; tree += 1) {
      const part = (tree + chance()) / count;
      const x = part * wide;
      const height = tall * size * (0.5 + 0.42 * rise(part)) * (0.72 + 0.32 * chance());
      const again = x < 60 ? [0, wide] : x > wide - 60 ? [0, -wide] : [0];
      for (const off of again) {
        if (chance() < 0.62) spruceAt(x + off, height, light);
        else leafyAt(x + off, height, light);
      }
    }
  }
  context.fillStyle = 'hsl(110,24%,11%)';
  context.fillRect(0, tall - 14, wide, 14);
  picture.wrapS = THREE.RepeatWrapping;
  picture.repeat.x = 3;
  picture.anisotropy = 4;
  const ring = new THREE.CylinderGeometry(radius, radius, high, 72, 1, true);
  ring.rotateX(Math.PI / 2);
  const normal = ring.getAttribute('normal');
  for (let point = 0; point < normal.count; point += 1) normal.setXYZ(point, 0, 0, 1);
  const material = new THREE.MeshStandardMaterial({
    map: picture,
    alphaTest: 0.4,
    side: THREE.BackSide,
    roughness: 1,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.snow = shared.snow;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float snow;')
      .replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.68, 0.75), snow * 0.55);',
      )
      .replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz); vec3 nonPerturbedNormal = normal;',
      );
  };
  const mesh = new THREE.Mesh(ring, material);
  mesh.position.z = high / 2 - 0.4;
  return mesh;
}
