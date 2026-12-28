// The ground of a long road: its asphalt with the paint, and the land beside
// it. A map of it all would be too large for a phone. Instead each point of the
// mesh knows how far along the road it is and how far to the left, and where
// the edges, the lanes and the lines are there, and the shader draws them as
// sharp as the screen from any distance.
import {
  stretchesOf,
  type Along,
  type Lane,
  type LongRoad,
  type Strip,
  type Stripe,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import { groundOf, type GroundReads } from './ground';
import { pieceLong } from './pieces';
import { rest } from './rest';

/** How far it is between two rows of points, in metres. */
const between = 5;
/**
 * The noise of the ground fits itself after so many metres, in each of its
 * sizes. Places are counted from the nearest such point, because the graphics
 * chip loses the last digits of a large number.
 */
const fits = 1000;

/** How many lines of paint and how many lanes a strip of asphalt has at most. */
const [mostStripes, mostLanes] = [6, 4];
/** Where a line or a lane is that is not there. */
const nowhere = 900;
/** How the lines are broken: the length of a piece, and from the start of one to the next. A whole line has no pieces. */
const patterns: readonly (readonly [long: number, every: number])[] = [
  [1, 1],
  [3, 12],
  [9, 12],
  [1, 3],
];

/** How far out from the road the land is drawn, and where on the way there it has points, in metres. */
const outwards = [0, 16, 90] as const;
/**
 * Between two roads there is a meadow and no forest: the land counts no more
 * metres out from the asphalt there. Where the other road begins, the forest
 * ends softly before it: so many metres more for each metre along the road.
 */
const meadow = { out: 8, softly: 0.12 };

const reads: GroundReads = {
  name: 'long ',
  uniforms: {},
  vertex: {
    declares: `attribute vec4 spot; attribute vec4 lanes; attribute vec4 lineA; attribute vec4 lineB; attribute vec4 lineC; attribute vec4 chevron;
varying vec4 vSpot, vLanes, vLineA, vLineB, vLineC, vChevron;`,
    // The places are counted from the middle of their own part of the world.
    hands:
      'vWorld = position; vSpot = spot; vLanes = lanes; vLineA = lineA; vLineB = lineB; vLineC = lineC; vChevron = chevron;',
  },
  fragment: `varying vec4 vSpot, vLanes, vLineA, vLineB, vLineC, vChevron;
float worn(float middle) { float off = abs(abs(vSpot.y - middle) - 0.82); return smoothstep(0.52, 0.0, off); }
vec4 gmap(vec2 p) { float d = -min(vSpot.z, vSpot.w); vec4 w = vec4(worn(vLanes.x), worn(vLanes.y), worn(vLanes.z), worn(vLanes.w)); return vec4(d, max(max(w.x, w.y), max(w.z, w.w)), 0.0, 0.0); }
// How much of a point of the picture is inside a line that is so wide.
float inside(float off, float half_, float point) { return clamp((min(off + 0.5 * point, half_) - max(off - 0.5 * point, -half_)) / point, 0.0, 1.0); }
float upTo(float s, vec2 piece) { return floor(s / piece.y) * piece.x + min(mod(s, piece.y), piece.x); }
vec2 pieceOf(float kind) { return kind < 0.5 ? vec2(1.0) : kind < 1.5 ? vec2(3.0, 12.0) : kind < 2.5 ? vec2(9.0, 12.0) : vec2(1.0, 3.0); }
// A line across a lane is there from edge to edge of that lane: 4 is the lane of the learner, and 5 that of the others.
float across(vec2 its, float kind, vec2 point) { return inside(vSpot.x - its.x, its.y - kind, point.x) * inside(vSpot.y - (kind < 4.5 ? -0.1 : 3.75), 1.725, point.y); }
float line(vec2 its, vec2 point) { float kind = floor(its.y); if (kind > 3.5) return across(its, kind, point); vec2 piece = pieceOf(kind); float along = (upTo(vSpot.x + 0.5 * point.x, piece) - upTo(vSpot.x - 0.5 * point.x, piece)) / point.x; return inside(vSpot.y - its.x, its.y - kind, point.y) * along; }
float painted(vec2 p) { vec2 point = max(fwidth(vSpot.xy), vec2(0.001));
float sum = line(vLineA.xy, point) + line(vLineA.zw, point) + line(vLineB.xy, point) + line(vLineB.zw, point) + line(vLineC.xy, point) + line(vLineC.zw, point);
float in_ = min(vSpot.y - vChevron.x, vChevron.y - vSpot.y); if (vChevron.z != 0.0 && in_ > 0.0) { float s = vSpot.x - vChevron.z * in_, wide = 0.566, off = mod(s - vChevron.w + 1.2, 2.4) - 1.2; sum += inside(off, 0.5 * wide, max(fwidth(s), 0.001)) * smoothstep(0.0, 0.04, in_); }
return min(sum, 1.0); }
// Fast wheels throw the water aside, and what is left stands in long stripes where they roll.
float pooled(float soft, float worn_) { return 0.30 * soft + 0.50 * nz(vec2(vSpot.x * 0.006, vSpot.y * 0.07)).r + 0.12 * worn_ - 0.02; }
// The plough and the salt keep the lanes free, and leave the snow beside them.
float ploughed() { vec4 off = abs(vSpot.y - vLanes); return 0.95 * smoothstep(2.3, 1.7, min(min(off.x, off.y), min(off.z, off.w))); }`,
};
/** The land has only the way out from the asphalt. The floor of the forest begins where its trees do. */
const landReads: GroundReads = {
  name: 'long ',
  uniforms: {},
  vertex: {
    declares: 'attribute vec2 out_; varying vec2 vOut;',
    hands: 'vWorld = position; vOut = out_;',
  },
  fragment: `varying vec2 vOut;
vec4 gmap(vec2 p) { float off = min(vOut.x, vOut.y); vec4 n = texture2D(noiseTex, p * 0.13); return vec4(off + 0.14, 0.0, gravelled(off, n), smoothstep(10.5, 15.0, off + 4.0 * (n.r - 0.5))); }
float painted(vec2 p) { return 0.0; }
float pooled(float soft, float worn) { return 0.0; }
float ploughed() { return 0.0; }`,
};

/** A part of a mesh, whose places are counted from `from`. */
export class Part {
  readonly from: readonly [x: number, y: number];
  readonly places: number[] = [];
  readonly corners: number[] = [];
  private readonly values = new Map<string, { readonly size: number; readonly all: number[] }>();

  constructor(from: readonly [x: number, y: number]) {
    this.from = from;
  }

  /** The part of a road that has a place so far along it. Every part begins where the noise of the ground does. */
  static along({ line }: LongRoad, s: number): Part {
    const { x, y } = line.at((Math.floor(s / pieceLong) + 0.5) * pieceLong);
    return new Part([Math.round(x / fits) * fits, Math.round(y / fits) * fits]);
  }

  get empty(): boolean {
    return this.places.length === 0;
  }

  /** Adds four points: right and left at the start, and right and left at the end. */
  quad(points: readonly (readonly [x: number, y: number, z?: number])[]): void {
    const first = this.places.length / 3;
    for (const [x, y, z = 0] of points) this.places.push(x - this.from[0], y - this.from[1], z);
    this.corners.push(first, first + 3, first + 1, first, first + 2, first + 3);
  }

  /** What each of the four points knows. */
  give(name: string, points: readonly (readonly number[])[]): void {
    const { size, all } = this.values.get(name) ?? { size: points[0]!.length, all: [] };
    all.push(...points.flat());
    this.values.set(name, { size, all });
  }

  mesh(material: THREE.Material, high: number, order: number): THREE.Mesh {
    const shape = new THREE.BufferGeometry();
    const count = this.places.length / 3;
    shape.setAttribute('position', new THREE.Float32BufferAttribute(this.places, 3));
    const up = Array.from({ length: count }, () => [0, 0, 1]).flat();
    shape.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3));
    for (const [name, { size, all }] of this.values) {
      shape.setAttribute(name, new THREE.Float32BufferAttribute(all, size));
    }
    shape.setIndex(this.corners);
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(...this.from, high);
    mesh.receiveShadow = true;
    // What stands on the ground is drawn first, and the ground under it last.
    mesh.renderOrder = order;
    return mesh;
  }
}

/** A line of paint with where it is between its points. */
interface Painted {
  readonly from: number;
  readonly to: number;
  /** How far to the left it is, or how far along the road when it goes across it. */
  readonly middle: Along;
  readonly code: number;
  readonly across?: true;
}

/** The numbers that the shader knows a line across a lane by: the one of the learner, and the other one. */
const across = { own: 4, other: 5 };
/** How far to each side of such a line there are points of the mesh, in metres. */
const aroundLine = 0.5;

/** The lines that go along the road, as functions of how far along it one is, and those where one stops. */
function linesOf(stripes: readonly Stripe[]): Painted[] {
  return stripes.flatMap(({ points, wide, pieces }): Painted[] => {
    const [[from, right], [to]] = [points[0]!, points.at(-1)!];
    if (points.length === 2 && to === from) {
      const kind = right < 0 ? across.own : across.other;
      const reach = { from: from - aroundLine, to: from + aroundLine, across: true } as const;
      return [{ ...reach, middle: () => from, code: kind + wide / 2 }];
    }
    if (points.length < 2 || to <= from) return [];
    const step = (to - from) / (points.length - 1);
    const middle: Along = (s) => {
      const place = Math.min(Math.max((s - from) / step, 0), points.length - 1);
      const index = Math.min(Math.floor(place), points.length - 2);
      const [[, one], [, other]] = [points[index]!, points[index + 1]!];
      return one + (other - one) * (place - index);
    };
    const kind =
      pieces === undefined
        ? 0
        : patterns.findIndex(([long, every]) => long === pieces[0] && every === pieces[1]);
    return [{ from, to, middle, code: kind + wide / 2 }];
  });
}

/** The striped ground between the motorway and a slip road: from where to where, its edges, and which way it points. */
interface Chevrons {
  readonly from: number;
  readonly to: number;
  /** Where the feet of the first stripe are. */
  readonly foot: number;
  readonly right: Along;
  readonly left: Along;
  readonly ahead: number;
}

/** Everything that the ground is drawn from. */
interface Plan {
  readonly road: LongRoad;
  readonly lines: readonly Painted[];
  readonly lanes: readonly Lane[];
  readonly chevrons: readonly Chevrons[];
  /** Where a meadow to the right of the road begins or ends with all of its width, in metres along it. */
  readonly open: readonly number[];
}

const has = ({ from, to }: { from: number; to: number }, s: number): boolean =>
  s >= from && s <= to;

/** What a strip of asphalt has on it between two rows. */
function layStrip(
  part: Part,
  { road: { line }, lines, lanes, chevrons }: Plan,
  strip: Strip,
  [from, to]: readonly [number, number],
): void {
  const middle = (from + to) / 2;
  const isOn = (along: Along): boolean =>
    along(middle) > strip.right(middle) - 0.3 && along(middle) < strip.left(middle) + 0.3;
  const own = lines
    .filter((one) => has(one, middle) && (one.across === true || isOn(one.middle)))
    .slice(0, mostStripes);
  const driven = lanes.filter((one) => has(one, middle) && isOn(one.middle)).slice(0, mostLanes);
  const striped = chevrons.find((one) => has(one, middle) && isOn(one.right));
  const rows = [from, to].map((s) => {
    const [right, left] = [strip.right(s), strip.left(s)];
    return {
      s,
      ends: [right, left],
      lanes: Array.from({ length: mostLanes }, (_, index) => driven[index]?.middle(s) ?? nowhere),
      lines: Array.from({ length: mostStripes }, (_, index) => {
        const one = own[index];
        return one === undefined ? [nowhere, 0] : [one.middle(s), one.code];
      }).flat(),
      chevron:
        striped === undefined
          ? [0, 0, 0, 0]
          : [striped.right(s), striped.left(s), striped.ahead, striped.foot],
    };
  });
  const points = rows.flatMap((row) => row.ends.map((d) => ({ ...row, d })));
  part.quad(
    points.map(({ s, d }) => {
      const { x, y } = line.at(s, d);
      return [x, y] as const;
    }),
  );
  part.give(
    'spot',
    points.map(({ s, d, ends }) => [s, d, d - ends[0]!, ends[1]! - d]),
  );
  part.give(
    'lanes',
    points.map((point) => point.lanes),
  );
  for (const [index, name] of ['lineA', 'lineB', 'lineC'].entries()) {
    part.give(
      name,
      points.map((point) => point.lines.slice(index * 4, index * 4 + 4)),
    );
  }
  part.give(
    'chevron',
    points.map(({ chevron }) => chevron),
  );
}

/** The land between two strips of asphalt, or outside the outermost one. */
function layLand(
  part: Part,
  { road: { line }, open }: Plan,
  strips: readonly Strip[],
  rows: readonly [number, number],
): void {
  /** Lays land between two edges, whose points know how far out it is from the asphalt on each side. */
  const quad = (
    edges: (s: number) => readonly [right: number, left: number],
    out: (s: number) => readonly (readonly [number, number])[],
  ): void => {
    part.quad(
      rows.flatMap((s) =>
        edges(s).map((d) => {
          const { x, y } = line.at(s, d);
          return [x, y] as const;
        }),
      ),
    );
    part.give('out_', rows.flatMap(out));
  };
  /** Where there is no asphalt on the other side. */
  const none = 999;
  strips.slice(1).forEach((strip, index) => {
    const beside = strips[index]!;
    /** How far out from either road the meadow begins, or the middle between them where they are near. */
    const out = (s: number): number => Math.min(meadow.out, (strip.right(s) - beside.left(s)) / 2);
    const [right, left] = [
      (s: number, metres: number): number => beside.left(s) + metres,
      (s: number, metres: number): number => strip.right(s) - metres,
    ];
    quad(
      (s) => [right(s, 0), right(s, out(s))],
      (s) => [
        [0, none],
        [out(s), none],
      ],
    );
    quad(
      (s) => [right(s, out(s)), left(s, out(s))],
      (s) => [
        [out(s), none],
        [out(s), none],
      ],
    );
    quad(
      (s) => [left(s, out(s)), left(s, 0)],
      (s) => [
        [out(s), none],
        [0, none],
      ],
    );
  });
  const [first, last] = [strips[0]!, strips.at(-1)!];
  /** How far out from the asphalt the land to the right of the road counts to be. */
  const outAt = (metres: number, s: number): number => {
    if (strips.length > 2) return metres;
    const along = Math.min(...open.map((end) => Math.abs(s - end)));
    return Math.min(metres, meadow.out + meadow.softly * along);
  };
  for (const [index, far] of outwards.slice(1).entries()) {
    const near = outwards[index]!;
    quad(
      (s) => [first.right(s) - far, first.right(s) - near],
      (s) => [
        [outAt(far, s), none],
        [outAt(near, s), none],
      ],
    );
    quad(
      (s) => [last.left(s) + near, last.left(s) + far],
      () => [
        [near, none],
        [far, none],
      ],
    );
  }
}

/** Where a meadow begins or ends with all of its width: beside such a stretch of the road is one without another road. */
function openMeadows(stretches: readonly (readonly Strip[])[]): number[] {
  const wideAt = (strips: readonly Strip[] | undefined, s: number): number =>
    strips === undefined || strips.length < 3 ? 0 : strips[1]!.right(s) - strips[0]!.left(s);
  return stretches.flatMap((strips, index) => {
    const ends = [
      [strips[0]!.from, stretches[index - 1]],
      [strips[0]!.to, stretches[index + 1]],
    ] as const;
    return ends.flatMap(([s, next]) =>
      wideAt(strips, s) > 2 * meadow.out && wideAt(next, s) === 0 ? [s] : [],
    );
  });
}

/** Where the rows of points are: every few metres, and wherever something on the road begins or ends. */
function rowsOf(
  { road, lines, lanes, chevrons }: Plan,
  stretches: readonly (readonly Strip[])[],
  own: readonly number[] = [],
): number[] {
  const all = [
    ...own,
    ...Array.from({ length: Math.floor(road.line.length / between) + 1 }, (_, i) => i * between),
    ...stretches.flatMap(([strip]) => [strip!.from, strip!.to]),
    ...[...lines, ...lanes, ...chevrons].flatMap(({ from, to }) => [from, to]),
  ].sort((one, other) => one - other);
  return all.filter((s, index) => index === 0 || s - all[index - 1]! > 0.002);
}

/** The striped ground, which the engine has as one stripe after the other. */
function chevronsOf({ stripes }: LongRoad): Chevrons[] {
  const bent = stripes.filter(
    ({ points }) => points.length === 3 && points[0]![0] === points[2]![0],
  );
  const groups: Stripe[][] = [];
  for (const stripe of bent) {
    const s = stripe.points[0]![0];
    const before = groups.at(-1)?.at(-1)?.points[0]![0] ?? -Infinity;
    if (Math.abs(s - before) > 5) groups.push([]);
    groups.at(-1)!.push(stripe);
  }
  return groups.map((group) => {
    const at = (corner: 0 | 2): Along => {
      const points = group.map(({ points: all }) => all[corner]!);
      return (s) => {
        // The tip of the last stripe is after the last of its feet, where the edges go on as they went.
        const found = points.findIndex(([from]) => from > s);
        const next = found < 0 ? points.length - 1 : Math.max(1, found);
        const [[s0, d0], [s1, d1]] = [points[next - 1]!, points[next]!];
        return d0 + ((d1 - d0) * (s - s0)) / (s1 - s0);
      };
    };
    const [[start], [tip]] = [group[0]!.points[0]!, group[0]!.points[1]!];
    const [last, lastTip] = [group.at(-1)!.points[0]![0], group.at(-1)!.points[1]![0]];
    return {
      from: Math.min(start, tip),
      to: Math.max(last, lastTip),
      foot: start,
      right: at(2),
      left: at(0),
      ahead: Math.sign(tip - start),
    };
  });
}

/** Land that has more on it than grass and a forest: how its points know what they are, and how it is laid between two rows. */
export interface OwnLand {
  readonly reads: GroundReads;
  readonly lay: (
    part: Part,
    strips: readonly Strip[],
    rows: readonly [from: number, to: number],
  ) => void;
  /** Where it needs rows of points of its own, in metres along the road. */
  readonly rows: readonly number[];
}

/** The asphalt of a road, whose points know where they are on it. */
export const asphaltOfRoad = (): THREE.Material => groundOf(reads, false);
/** What each point of the asphalt of a side road knows, where nothing is painted. */
export const unpainted = {
  line: [nowhere, 0, nowhere, 0],
  chevron: [0, 0, 0, 0],
  noLane: nowhere,
} as const;

/** Lays the ground of a road, piece after piece: the asphalt, and the land beside it. */
export async function layRoad(road: LongRoad, own?: OwnLand): Promise<THREE.Mesh[][]> {
  const stretches = stretchesOf(road);
  const plan: Plan = {
    road,
    lines: linesOf(road.stripes),
    lanes: Object.values(road.lanes).flat(),
    chevrons: chevronsOf(road),
    open: openMeadows(stretches),
  };
  const rows = rowsOf(plan, stretches, own?.rows);
  const pieces: { asphalt: Part; land: Part }[] = [];
  for (const [index, to] of rows.slice(1).entries()) {
    const from = rows[index]!;
    const middle = (from + to) / 2;
    const strips = stretches.find(([strip]) => has(strip!, middle))!;
    const piece = (pieces[Math.floor(middle / pieceLong)] ??= {
      asphalt: Part.along(road, middle),
      land: Part.along(road, middle),
    });
    for (const strip of strips) layStrip(piece.asphalt, plan, strip, [from, to]);
    if (own === undefined) layLand(piece.land, plan, strips, [from, to]);
    else own.lay(piece.land, strips, [from, to]);
    await rest();
  }
  const [asphalt, land] = [asphaltOfRoad(), groundOf(own?.reads ?? landReads, true)];
  return pieces.map((piece) => [
    piece.asphalt.mesh(asphalt, 0, 3),
    piece.land.mesh(land, -0.01, 2),
  ]);
}
