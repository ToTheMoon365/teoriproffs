// The car parks in the film of a round (EP-024): their bays, and some cars that
// stand in them. The open map has only the edge of a car park and the ways
// between its rows, so the bays and the cars are made up, as the windows of the
// houses are.
import * as THREE from 'three';

import type { FilmPatch, FilmStreet } from '../../../driving/film/scene';
import type { Model, VehicleMeta } from '../models';
import { shadowLayer } from '../shared';
import { looks, paint, Pile, solidMesh } from '../solid';

import { bays } from './flat';

/** A bay, and the way between two rows, in metres. */
const sizes = { wide: 2.6, deep: 5, way: 6.2 };
/** How many of the bays have a car, and how many bays and cars the phone keeps at most. */
const filled = 0.6;
const most = { bays: 1500, cars: 60 };
const colours = ['#eceef0', '#23272d', '#8d959d', '#3b5f8f', '#a02c2a', '#c4c8cb'];

export interface Bay {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
}

export class Parked {
  readonly object = new THREE.Group();
  private readonly cars: readonly { readonly bay: Bay; readonly colour: number }[];
  private readonly meshes: readonly THREE.InstancedMesh[];
  private readonly at = new THREE.Matrix4();

  constructor(
    model: Model<VehicleMeta>,
    patches: readonly FilmPatch[],
    streets: readonly FilmStreet[],
  ) {
    const all = baysOf(patches, streets);
    this.cars = all.flatMap((bay) => {
      const own = chance(bay.x, bay.y);
      return own < filled ? [{ bay, colour: Math.floor((own / filled) * colours.length) }] : [];
    });
    this.meshes = colours.map((colour) => {
      const mesh = solidMesh(shapeOf(model, colour), most.cars);
      mesh.castShadow = true;
      mesh.layers.enable(shadowLayer);
      mesh.frustumCulled = false;
      mesh.count = 0;
      return mesh;
    });
    this.object.add(...this.meshes, bays(all, sizes));
  }

  /** Shows the cars near a place, each as high as the world around it has grown. */
  follow(x: number, y: number, reach: number): void {
    this.object.visible = reach > 1;
    if (!this.object.visible) return;
    const counts = colours.map(() => 0);
    const near = Math.min(reach, 95);
    for (const { bay, colour } of this.cars) {
      const away = Math.hypot(bay.x - x, bay.y - y);
      const count = counts[colour]!;
      if (away > near || count >= most.cars) continue;
      const size = Math.min((near - away) / (near * 0.3), 1);
      this.at
        .makeRotationZ(bay.angle)
        .scale(new THREE.Vector3(size, size, size))
        .setPosition(bay.x, bay.y, 0);
      this.meshes[colour]!.setMatrixAt(count, this.at);
      counts[colour] = count + 1;
    }
    this.meshes.forEach((mesh, colour) => {
      mesh.count = counts[colour]!;
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
}

function shapeOf({ parts, meta }: Model<VehicleMeta>, colour: string): THREE.BufferGeometry {
  const pile = new Pile();
  for (const { material, geometry, wheel } of parts) {
    if (material === 'caster') continue;
    const look = material === 'paint' ? paint(colour) : (looks[material] ?? looks.gloss!);
    if (wheel === undefined) pile.add(geometry, look);
    else {
      for (const [x, y] of meta.wheels) {
        const turned = new THREE.Matrix4().makeRotationZ(y < 0 ? Math.PI : 0);
        pile.add(geometry, look, turned.setPosition(x, y, meta.radius));
      }
    }
  }
  return pile.shape();
}

/** A number between 0 and 1 for a place, the same each time. */
const chance = (x: number, y: number): number => {
  const all = Math.sin(x * 41.3 + y * 289.1) * 43_758.5453;
  return all - Math.floor(all);
};

interface Lot {
  readonly xs: readonly number[];
  readonly ys: readonly number[];
}

/** Bays on both sides of each way through a car park, and in rows along its longest side where the map has no way. */
function baysOf(patches: readonly FilmPatch[], streets: readonly FilmStreet[]): readonly Bay[] {
  const away = awayFrom(streets);
  const lots: readonly Lot[] = patches
    .filter(({ kind }) => kind === 'parking')
    .map(({ line }) => ({
      xs: line.filter((_, i) => i % 2 === 0),
      ys: line.filter((_, i) => i % 2 === 1),
    }));
  const all: Bay[] = [];
  const taken = new Set<number>();
  const { wide, deep, way } = sizes;
  const add = (lot: Lot, x: number, y: number, angle: number): void => {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const spots = [-1, -0.5, 0, 0.5, 1].flatMap((a) =>
      [-1, 0, 1].map((b) => {
        const [along, across] = [(a * (deep - 0.3)) / 2, (b * (wide - 0.3)) / 2];
        return [x + along * cos - across * sin, y + along * sin + across * cos] as const;
      }),
    );
    if (all.length >= most.bays) return;
    if (spots.some(([a, b]) => away(a, b) < 0.2 || taken.has(fineKeyOf(a, b)))) return;
    if (!spots.every(([a, b]) => isWithin(lot.xs, lot.ys, a, b))) return;
    for (const [a, b] of spots) taken.add(fineKeyOf(a, b));
    // Some have backed in.
    all.push({ x, y, angle: chance(y, x) > 0.7 ? angle + Math.PI : angle });
  };
  const withWays = new Set<Lot>();
  for (const { size, wide: street, line } of streets) {
    if (size !== 'yard') continue;
    let left = wide;
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [x, y, nextX, nextY] = [line[i]!, line[i + 1]!, line[i + 2]!, line[i + 3]!];
      const long = Math.hypot(nextX - x, nextY - y);
      const angle = Math.atan2(nextY - y, nextX - x);
      for (; left < long; left += wide) {
        const [atX, atY] = [x + ((nextX - x) * left) / long, y + ((nextY - y) * left) / long];
        const lot = lots.find(({ xs, ys }) => isWithin(xs, ys, atX, atY));
        if (lot === undefined) continue;
        withWays.add(lot);
        for (const side of [1, -1]) {
          const aside = side * (street / 2 + deep / 2 + 0.5);
          const [bayX, bayY] = [atX - Math.sin(angle) * aside, atY + Math.cos(angle) * aside];
          add(lot, bayX, bayY, angle + (side * Math.PI) / 2);
        }
      }
      left -= long;
    }
  }
  for (const lot of lots) {
    if (withWays.has(lot)) continue;
    const { xs, ys } = lot;
    let [longest, turn] = [0, 0];
    xs.forEach((x, i) => {
      const [dx, dy] = [xs[(i + 1) % xs.length]! - x, ys[(i + 1) % ys.length]! - ys[i]!];
      if (Math.hypot(dx, dy) > longest) [longest, turn] = [Math.hypot(dx, dy), Math.atan2(dy, dx)];
    });
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const along = xs.map((x, i) => x * cos + ys[i]! * sin);
    const across = xs.map((x, i) => ys[i]! * cos - x * sin);
    const [left, right] = [Math.min(...along), Math.max(...along)];
    const [low, high] = [Math.min(...across), Math.max(...across)];
    for (let row = low + 0.2, i = 0; row + deep < high + 0.2; i += 1) {
      const v = row + deep / 2;
      for (let u = left + 0.2 + wide / 2; u < right; u += wide) {
        const nose = i % 2 === 0 ? 1 : -1;
        add(lot, u * cos - v * sin, u * sin + v * cos, turn + (nose * Math.PI) / 2);
      }
      row += i % 2 === 0 ? deep + way : deep;
    }
  }
  return all;
}

const fineKeyOf = (x: number, y: number) => Math.floor(x) * 1_000_003 + Math.floor(y);
/** The parts of the streets near a place, by squares of so many metres. */
const cell = 24;
const keyOf = (x: number, y: number) => Math.floor(x / cell) * 1_000_003 + Math.floor(y / cell);

/** Says how far a place is from the edge of the nearest street, or how far away none is. */
export function awayFrom(
  streets: readonly Pick<FilmStreet, 'line' | 'wide'>[],
): (x: number, y: number) => number {
  const near = new Map<number, (readonly [number, number, number, number, number])[]>();
  for (const { line, wide } of streets) {
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [x, y, nextX, nextY] = [line[i]!, line[i + 1]!, line[i + 2]!, line[i + 3]!];
      const part = [x, y, nextX, nextY, wide / 2] as const;
      const [left, right] = [Math.min(x, nextX) - cell, Math.max(x, nextX) + cell];
      const [low, high] = [Math.min(y, nextY) - cell, Math.max(y, nextY) + cell];
      for (let a = left; a < right + cell; a += cell) {
        for (let b = low; b < high + cell; b += cell) {
          const key = keyOf(a, b);
          const there = near.get(key);
          if (there === undefined) near.set(key, [part]);
          else there.push(part);
        }
      }
    }
  }
  return (x, y) => {
    let nearest = cell;
    for (const [ax, ay, bx, by, half] of near.get(keyOf(x, y)) ?? []) {
      const [dx, dy] = [bx - ax, by - ay];
      const long = Math.max(dx * dx + dy * dy, 1e-6);
      const part = Math.min(Math.max(((x - ax) * dx + (y - ay) * dy) / long, 0), 1);
      nearest = Math.min(nearest, Math.hypot(x - ax - dx * part, y - ay - dy * part) - half);
    }
    return nearest;
  };
}

export function isWithin(
  xs: readonly number[],
  ys: readonly number[],
  x: number,
  y: number,
): boolean {
  let within = false;
  for (let i = 0, j = xs.length - 1; i < xs.length; j = i, i += 1) {
    const [ax, ay, bx, by] = [xs[i]!, ys[i]!, xs[j]!, ys[j]!];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) within = !within;
  }
  return within;
}
