// The land beside the country road: where its forest stands and where it is
// open, what grows in its fields, and which trees stand alone. It only knows
// places, and draws nothing.
//
// A place beside the road is `s` metres along it and `out` metres from its
// asphalt on one side.
import {
  countryRoad,
  forestAt,
  mix,
  offRoad,
  railways,
  sharpBend,
  sideRoads,
  smooth,
  village,
  wild,
  type Point,
  type SideRoad,
  type Stretch,
} from '@teoriproffs/simulator';

import type { TreeKind } from '../green';
import { random } from '../random';

export type Side = 'left' | 'right';
export const sides = ['left', 'right'] as const satisfies readonly Side[];

/** How far to the left of the line of the road a place is that is so far out on a side, in metres. */
export function leftOf(side: Side, s: number, out: number): number {
  const strip = countryRoad().asphalt[0]!;
  return side === 'left' ? strip.left(s) + out : strip.right(s) - out;
}

/** How far out the deeper forest stands: where it is close to the road, behind the fields, round the railway without lights and behind the village, in metres. */
const forest = { close: 34, fields: 100, open: 285, village: 112 } as const;
/** Behind the station and round the farm there is more room, from where to where along the road, in metres. */
const rooms = {
  left: { from: 1790, to: 1965, soft: 60, more: 34 },
  right: { from: 1325, to: 1480, soft: 40, more: 66 },
} as const;

/** How far out the edge of the deeper forest is at a place, in metres. */
function forestEdge(side: Side, s: number): number {
  const railway = railways.open.at;
  const isOpen = smooth(wild.to, railway - 160, s) * (1 - smooth(railway + 190, village.from, s));
  const behind = s > railway ? forest.village : forest.fields;
  const room = rooms[side];
  const more =
    room.more *
    smooth(room.from, room.from + room.soft, s) *
    (1 - smooth(room.to - 25, room.to, s));
  // A field is never as straight as a ruler.
  const sways = 9 * Math.sin(s / 83 + (side === 'left' ? 0 : 2)) + 5 * Math.sin(s / 31 + 1);
  return mix(forest.close, mix(behind + sways + more, forest.open, isOpen), 1 - forestAt(s));
}

/**
 * Beside a side road through the forest: how far from its asphalt the edge of the
 * deeper forest is, and its trees before that edge, which one drives past after a
 * turn. They stand from so far out to so far out from the road, so far from each
 * other and so far from the asphalt, in metres.
 */
const besideSideRoad: {
  readonly edge: number;
  readonly out: Stretch;
  readonly every: number;
  readonly off: Stretch;
} = { edge: 14.5, out: [13, 92], every: 3.6, off: [7.6, 12.2] };

/** Where a road or a railway goes out through the forest: from how far before its middle to how far after it, and how far out one sees along it, in metres. */
interface Opening {
  readonly at: number;
  readonly half: number;
  readonly to: number;
}

/** The side roads through the forest on a side. */
const throughForest = (side: Side): readonly SideRoad[] =>
  Object.values(sideRoads).filter(
    (one) => one.side === side && one.long + 14 > forestEdge(side, one.at),
  );

/** The openings in the forest on a side, in order along the road. */
export function openingsOn(side: Side): readonly Opening[] {
  return [
    ...Object.values(railways).map(({ at }): Opening => ({ at, half: 14, to: 335 })),
    ...throughForest(side).map(({ at, half, long }): Opening => ({
      at,
      half: half + besideSideRoad.edge,
      to: long + 14,
    })),
  ].sort((one, other) => one.at - other.at);
}

/** How far it is between two points of the edge of the forest, in metres. */
const every = 10;

/** The edge of the deeper forest on a side, from the start of the road to its end. At an opening it goes out along it and comes back. */
export function forestLine(side: Side): Point[] {
  const { length } = countryRoad().line;
  const openings = openingsOn(side);
  const line: Point[] = [];
  for (let s = 0; s <= length; s += every) {
    if (openings.some(({ at, half }) => Math.abs(s - at) <= half)) continue;
    line.push([s, forestEdge(side, s)]);
  }
  for (const { at, half, to } of openings) {
    const [before, after] = [at - half, at + half];
    const [near, back] = [forestEdge(side, before), forestEdge(side, after)];
    const count = Math.ceil((to - Math.min(near, back)) / 40);
    const outwards = Array.from({ length: count + 1 }, (_, step) => step / count);
    const goes = [
      ...outwards.map((part): Point => [before, mix(near, to, part)]),
      ...outwards.map((part): Point => [after, mix(to, back, part)]),
    ];
    const next = line.findIndex(([s]) => s > after);
    line.splice(next < 0 ? line.length : next, 0, ...goes);
  }
  return line;
}

/** How far out the land goes on a side: a little behind the edge of the forest, and all the way out along an opening. */
export function landOut(side: Side, s: number): number {
  const through = openingsOn(side)
    .filter(({ at, half }) => Math.abs(s - at) <= half + 1)
    .map(({ to }) => to);
  return Math.max(forestEdge(side, s), ...through) + 6;
}

/** The deeper forest is laid in squares with the same trees: how wide each of them is, and how far it is from one to the next, in metres. */
export const square = { wide: 24, next: 21.5 } as const;
/** How far behind the edge of the forest the first row of them has its middle, how far out from the asphalt the last one has it, or how far behind the edge where the forest begins far out, in metres. */
const rows = { first: 8, out: 72, behind: 40 } as const;
/** Before and in the sharp bend one looks straight into the forest from above, so there it goes on, so far before and after it and so far out, in metres. */
const bend = { round: 40, out: 160 } as const;
const isInBend = (s: number): boolean =>
  s > sharpBend.from - bend.round && s < sharpBend.to + bend.round;

/** A square of the deeper forest: how far along the road it is, where its middle is in the world, and how it is turned. */
export interface Square {
  readonly s: number;
  readonly at: Point;
  readonly turn: number;
}

/** The deeper forest, as far as one sees it from above: row behind row from its edge. */
export function deepForest(): Square[] {
  const { line } = countryRoad();
  const chance = random(31);
  const road = Array.from({ length: Math.ceil(line.length / 10) }, (_, index) =>
    line.at(index * 10, 0),
  );
  const all: Square[] = [];
  const { wide, next } = square;
  for (const side of sides) {
    const openings = openingsOn(side);
    /** Whether the forest has room for a square there, so many metres out from the asphalt. */
    const hasRoom = (s: number, out: number): boolean =>
      s <= line.length &&
      out <= Math.max(isInBend(s) ? bend.out : rows.out, forestEdge(side, s) + rows.behind) &&
      !openings.some(({ at, half, to }) => Math.abs(s - at) < half + wide / 2 - 2 && out < to);
    for (let row = 0; row * next < bend.out; row += 1) {
      const outAt = (s: number): number => forestEdge(side, s) + rows.first + row * next;
      let last: ReturnType<typeof line.at> | undefined;
      for (let s = 0; s <= line.length; s += 2) {
        if (!hasRoom(s, outAt(s))) continue;
        const d = leftOf(side, s, outAt(s));
        const place = line.at(s, d);
        const { x, y, angle } = place;
        // The last one before an opening stands close to the one before it, so that the row has no gap there.
        const needs = hasRoom(s + 2, outAt(s + 2)) ? next : next / 4;
        if (last !== undefined && Math.hypot(x - last.x, y - last.y) < needs) continue;
        // In a bend the forest of one part of the road does not stand on another part of it.
        if (road.some((one) => Math.hypot(x - one.x, y - one.y) < Math.abs(d) - 4)) continue;
        last = place;
        // No two that stand beside each other are turned alike.
        all.push({ s, at: [x, y], turn: angle + (Math.floor(chance() * 4) * Math.PI) / 2 });
      }
    }
  }
  return all;
}

/** What a field grows: rape in bloom, green wheat, or grass that is cut, with its bales. */
export type Crop = 'rape' | 'wheat' | 'meadow';

/** A field beside the road, from its nearest edge to its farthest one, in metres from the asphalt. */
export interface Field {
  readonly side: Side;
  readonly along: Stretch;
  readonly crop: Crop;
  readonly near?: number;
  /** How far out it goes. Without it the field goes to the forest. */
  readonly far?: number;
}

export const fields: readonly Field[] = [
  { side: 'right', along: [985, 1150], crop: 'wheat' },
  { side: 'right', along: [1162, 1352], crop: 'meadow' },
  { side: 'right', along: [1486, 1690], crop: 'rape' },
  { side: 'right', along: [1702, 1858], crop: 'wheat' },
  { side: 'left', along: [1000, 1210], crop: 'rape' },
  { side: 'left', along: [1222, 1420], crop: 'wheat' },
  { side: 'left', along: [1432, 1620], crop: 'meadow' },
  { side: 'left', along: [1632, 1775], crop: 'rape' },
  { side: 'right', along: [2395, 2540], crop: 'meadow', far: 215 },
  { side: 'right', along: [2582, 2790], crop: 'wheat', far: 215 },
  { side: 'left', along: [2400, 2540], crop: 'wheat', far: 230 },
  { side: 'left', along: [2582, 2760], crop: 'meadow', far: 230 },
];
/** How far from the asphalt a field begins, and how far before the forest it ends, in metres. */
const fieldEdge = { near: 8.5, far: 13 };

/** From how far out to how far out a field goes at a place along it. */
export const fieldAt = ({ side, near, far }: Field, s: number): Stretch => [
  near ?? fieldEdge.near,
  far ?? forestEdge(side, s) - fieldEdge.far,
];

/** A tree that stands where it was planted, and not in the forest. */
export interface LoneTree {
  readonly kind: TreeKind;
  readonly s: number;
  readonly d: number;
  readonly size: number;
}

/** Where nothing grows by itself: by the railways, at the farm, the station and in the village, in metres along the road and out from it. */
const cleared: readonly { side?: Side; along: Stretch; out?: Stretch }[] = [
  ...Object.values(railways).map(({ at }) => ({ along: [at - 11, at + 11] as const })),
  { side: 'right', along: [1355, 1482] },
  { side: 'left', along: [1866, 1945], out: [0, 110] },
  { along: [village.from - 30, village.to + 30], out: [0, 92] },
];

/** Whether a tree may stand at a place by itself. */
export function mayGrow(side: Side, s: number, out: number): boolean {
  if (offRoad(countryRoad(), s, leftOf(side, s, out)) < 6) return false;
  return !cleared.some(
    ({ side: own = side, along: [from, to], out: [near, far] = [0, 400] }) =>
      own === side && s > from && s < to && out > near && out < far,
  );
}

/** Whether a place is in a field, or so near its edge. */
const isInField = (side: Side, s: number, out: number, edge = 2): boolean =>
  fields.some((field) => {
    const { along } = field;
    if (field.side !== side || s < along[0] - edge || s > along[1] + edge) return false;
    const [near, far] = fieldAt(field, s);
    return out > near - edge && out < far + edge;
  });

/** The trees before the edge of the forest behind the fields, and those that stand alone between the road and a field. */
export function loneTrees(): LoneTree[] {
  const chance = random(41);
  const trees: LoneTree[] = [];
  const plant = (side: Side, kind: TreeKind, s: number, out: number, size: number): void => {
    const d = leftOf(side, s, out);
    const isClose = trees.some((one) => Math.hypot(one.s - s, one.d - d) < 4.6);
    if (isClose || isInField(side, s, out, 1) || !mayGrow(side, s, out)) return;
    trees.push({ kind, s, d, size });
  };
  const { length } = countryRoad().line;
  for (const side of sides) {
    for (const { at, half } of throughForest(side)) {
      const { out: stands, every: next, off } = besideSideRoad;
      for (const way of [-1, 1]) {
        for (let out = stands[0]; out < stands[1]; out += next * (0.7 + 0.6 * chance())) {
          const kind = chance();
          plant(
            side,
            kind < 0.5 ? 'spruce' : kind < 0.72 ? 'birch' : kind < 0.9 ? 'broad' : 'bush',
            at + way * (half + mix(off[0], off[1], chance())),
            out,
            0.85 + chance() * 0.45,
          );
        }
      }
    }
    // The forest does not begin with a wall: some of its trees stand before it.
    for (let s = 830; s < length; s += 2.2) {
      if (forestAt(s) > 0.8) continue;
      const place = s + chance() * 2;
      const out = forestEdge(side, place) - 1.5 - chance() ** 1.6 * 11;
      const kind = chance();
      plant(
        side,
        kind < 0.42 ? 'spruce' : kind < 0.68 ? 'birch' : kind < 0.86 ? 'broad' : 'bush',
        place,
        out,
        0.8 + chance() * 0.5,
      );
    }
    // A birch or a bush now and then in the grass beside the road.
    for (let s = 965; s < village.from - 60; s += 26 + chance() * 44) {
      if (forestAt(s) > 0.3) continue;
      const kind = chance();
      plant(
        side,
        kind < 0.5 ? 'birch' : kind < 0.72 ? 'broad' : 'bush',
        s,
        6.1 + chance() * 1.3,
        kind < 0.72 ? 0.72 + chance() * 0.3 : 0.9 + chance() * 0.4,
      );
    }
  }
  return trees;
}
