// The fields beside the country road: the crop stands a little higher than the
// grass round it, and on a meadow that has been cut lie the bales.
import type { LongRoad } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { pieceLong } from '../pieces';
import { random } from '../random';
import { Part } from '../road-ground';
import type { Look } from '../solid';

import { layPatch, type Colours, type PatchKind, type PatchPoint } from './ground';
import { fieldAt, fields, leftOf, type Crop, type Field } from './landscape';

interface CropLook {
  readonly kind: PatchKind;
  readonly high: number;
  /** Its colours from above, and those of its stalks at the ground. */
  readonly top: Colours;
  readonly foot: Colours;
}

/** The fields in early summer: the rape is in bloom, and the wheat is still green. */
const crops: Readonly<Record<Crop, CropLook>> = {
  rape: { kind: 'crop', high: 0.95, top: ['#e8d21c', '#d2be1a'], foot: ['#41571f', '#384c1c'] },
  wheat: { kind: 'crop', high: 0.6, top: ['#6f9150', '#86a05a'], foot: ['#3d5a26', '#34501f'] },
  meadow: { kind: 'cut', high: 0.05, top: ['#7f9d3f', '#96aa50'], foot: ['#5f8a35', '#6f8f3c'] },
};

/** How far it is between two rows of points of a field, in metres. */
const between = 10;

/** Lays a field in the pieces of the road that it lies by. */
function layField({ line }: LongRoad, partOf: (s: number) => Part, field: Field): void {
  const { side, along, crop } = field;
  const { kind, high, top, foot } = crops[crop];
  const [start, end] = along;
  const halfLong = (end - start) / 2;
  const count = Math.round((end - start) / between);
  const rows = Array.from({ length: count + 1 }, (_, row) => {
    const s = start + ((end - start) * row) / count;
    const [near, far] = fieldAt(field, s);
    return { s, near, far };
  });
  type Row = (typeof rows)[number];
  /** A point of the field at a row: at its near edge or its far one, and at the ground or at the top. */
  const point = ({ s, near, far }: Row, part: number, isUp: boolean): PatchPoint => {
    const out = near + (far - near) * part;
    const { x, y } = line.at(s, leftOf(side, s, out));
    const halfWide = (far - near) / 2;
    return {
      at: [x, y, isUp ? high : 0],
      rim: [s - start - halfLong, out - near - halfWide, halfLong, halfWide],
      colours: isUp ? top : foot,
    };
  };
  const across = [0, 0.3, 1];
  for (const [index, to] of rows.slice(1).entries()) {
    const from = rows[index]!;
    const part = partOf((from.s + to.s) / 2);
    for (const [band, far] of across.slice(1).entries()) {
      const pair = [across[band]!, far];
      if (side === 'right') pair.reverse();
      layPatch(
        part,
        kind,
        [from, to].flatMap((row) => pair.map((at) => point(row, at, true))),
      );
    }
    // The stalks, as one sees them from the road.
    layPatch(
      part,
      kind,
      [from, to].flatMap((row) => [point(row, 0, false), point(row, 0, true)]),
    );
  }
  for (const row of [rows[0]!, rows.at(-1)!]) {
    for (const [band, far] of across.slice(1).entries()) {
      layPatch(
        partOf(Math.min(row.s, end - 1)),
        kind,
        [across[band]!, far].flatMap((at) => [point(row, at, false), point(row, at, true)]),
      );
    }
  }
}

/** Lays every field. `partOf` gives the part of the ground for a place along the road. */
export function layFields(road: LongRoad, partOf: (s: number) => Part): void {
  for (const field of fields) layField(road, partOf, field);
}

const wrapped: Look = { colour: '#e6e9e4', rough: 0.34, bare: true };
/** How wide a bale is and how long, in metres. */
const bale = { radius: 0.66, long: 1.22 };

/** A bale in its white plastic, and where it lies. */
export interface Lying {
  readonly s: number;
  readonly shape: THREE.BufferGeometry;
  readonly look: Look;
  readonly at: THREE.Matrix4;
}

/** The bales on the meadows, that lie where the machine left them. */
export function bales({ line }: LongRoad): Lying[] {
  const chance = random(29);
  const round = new THREE.CylinderGeometry(bale.radius, bale.radius, bale.long, 20);
  const edge = new THREE.TorusGeometry(bale.radius - 0.05, 0.05, 6, 20).rotateX(Math.PI / 2);
  const ends = [-1, 1].map((end) => edge.clone().translate(0, end * (bale.long / 2 - 0.02), 0));
  const all: Lying[] = [];
  for (const field of fields) {
    if (field.crop !== 'meadow') continue;
    const [from, to] = field.along;
    for (let s = from + 9; s < to - 6; s += 13 + chance() * 9) {
      const [near, far] = fieldAt(field, s);
      for (
        let out = near + 6 + chance() * 12;
        out < Math.min(far - 4, 95);
        out += 20 + chance() * 9
      ) {
        const { x, y } = line.at(s, leftOf(field.side, s, out));
        const at = new THREE.Matrix4()
          .makeRotationZ(chance() * Math.PI)
          .setPosition(x, y, bale.radius - 0.04);
        for (const shape of [round, ...ends]) all.push({ s, shape, look: wrapped, at });
      }
    }
  }
  return all;
}

/** The number of the piece of the road that a place lies in. */
export const pieceAt = (s: number): number => Math.floor(s / pieceLong);
