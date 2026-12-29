// Puts the main roads, the roads for motor vehicles, the built-up areas and the
// signs of stopping and of giving way into the open map of an area (EP-024,
// D-239). Trafikverket's register of the roads (NVDB) is the source of truth for
// them, because the open map lacks most of them:
//   node tools/roads/official.ts <the open map as JSON> <to> [<a folder that keeps the pictures>]
// Its map service answers without an account, and its data is free (CC0). The
// tool asks for pictures of a whole area, so that it takes few questions, and
// never for the places of a drive (README.md).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

import type { OpenMap } from './pack.ts';
import { readPicture, type Raster } from './picture.ts';

const service = 'https://geo-netinfo.trafikverket.se/MapService/wms.axd';
/** What goes along the roads: its layer, and the tag that a road of the map gets for it. */
const lines = {
  mainRoad: { layer: 'NetInfoRoad_1_3/Huvudled', tag: ['priority_road', 'designated'] },
  motorRoad: { layer: 'NetInfo_1_10/Motortrafikled', tag: ['motorroad', 'yes'] },
  town: { layer: 'NetInfo_1_10/TattbebyggtOmrade', tag: ['register:town', 'yes'] },
} as const;
/** What stands at a road. */
const stands = {
  giveWay: 'NetInfoRoad_1_3/Vajningsplikt',
  stop: 'NetInfoRoad_1_3/Stopplikt',
} as const;
export type Line = keyof typeof lines;
export type Sign = keyof typeof stands;
const lineNames = Object.keys(lines) as readonly Line[];

/** How many metres a point of a picture shows, how many points it has across, and how many of them the first look puts in one. */
const metres = 1.25;
const across = 4000;
const coarse = 8;
/** The middle of the earth's map in Web Mercator to its edge, in its units. */
const edge = 20037508.342789244;

type Spot = readonly [x: number, y: number];
export const flat = (lat: number, lon: number): Spot => [
  (lon * edge) / 180,
  (Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) / Math.PI) * edge,
];
const earth = ([x, y]: Spot) => ({
  lat: (360 / Math.PI) * Math.atan(Math.exp((y * Math.PI) / edge)) - 90,
  lon: (x * 180) / edge,
});

/** In metres: how far from its line in the register the open map may have a road, and how far from every road of a built-up area one is surely outside it. */
const away = { drawn: 4, town: 40 };

type Element = OpenMap['elements'][number];
/** The roads that can be a main road or one for motor vehicles. A motorway has rules and a sign of its own. */
const roads = new Set(
  ['trunk', 'primary', 'secondary', 'tertiary'].flatMap((kind) => [kind, `${kind}_link`]),
);
for (const kind of ['unclassified', 'residential', 'living_street']) roads.add(kind);
/** The roads that a sign can stand at, and that run through a built-up area. */
const signed = new Set([...roads, 'service', 'motorway_link', 'track']);

/** What the register says of an area: what goes along the roads there, and where its signs stand. */
export interface Register {
  /** Whether a line of the register goes over a spot, or so many metres from it. */
  has(line: Line, spot: Spot, reach?: number): boolean;
  readonly signs: readonly { readonly sign: Sign; readonly at: Spot }[];
}

// ---- The signs

/** One of the roads that meet in a crossing, as one leaves it there. */
interface Arm {
  readonly way: number;
  /** Where the crossing is on its line, and which way the line goes on from there. */
  readonly from: number;
  readonly step: 1 | -1;
  /** Where the sign stands on it, before the crossing. */
  readonly at: Spot;
  readonly turn: number;
  readonly isMain: boolean;
  /** Whether one may drive on it to the crossing. */
  readonly comes: boolean;
  /** Its points until the next crossing. */
  readonly nodes: readonly number[];
}
/** In metres: how far before the crossing a sign stands, how near it cannot be said on which road it is, and the farthest before one. */
const stand = { metres: 8 };
const least = { before: 5 };
const most = { before: 60, share: 0.6 };

const isSign = (node: Element | undefined): boolean =>
  ['stop', 'give_way'].includes(node?.tags?.highway ?? '');

/** Whether those who come on a road can be the ones who give way at a crossing. */
export function gives(
  one: Pick<Arm, 'turn' | 'isMain' | 'comes'>,
  all: readonly Pick<Arm, 'turn' | 'isMain' | 'comes'>[],
): boolean {
  if (!one.comes) return false;
  const others = all.filter((arm) => arm !== one);
  const goesOn = (arm: Pick<Arm, 'turn'>, to: Pick<Arm, 'turn'>) =>
    Math.cos(arm.turn - to.turn) < -0.77;
  // Two ends of a main road are one road, which goes first before every road that is none.
  const mains = others.filter(({ isMain }) => isMain).length;
  if (one.isMain && mains < 2) return false;
  if (!one.isMain && mains >= 2) return true;
  // Of three roads alike, the one that ends gives way to the two that go on.
  return others.length !== 2 || !others.some((arm) => goesOn(one, arm));
}

// ---- The roads

/** A stretch of a road, and how much of it the register has a line along. */
interface Stretch {
  readonly metres: number;
  readonly share: number;
}
/** So short is what a side road shares with a main road that it meets, and a gap in one that goes on, in metres. */
const touch = 28;

/** Which stretches between the points of a road have the line of the register, such as that of a main road. */
export function stretchesOf(stretches: readonly Stretch[]): readonly boolean[] {
  const flags = stretches.map(({ share }) => share >= 0.7);
  const lengthOf = (from: number, to: number) =>
    stretches.slice(from, to).reduce((sum, one) => sum + one.metres, 0);
  const all = lengthOf(0, stretches.length);
  // First the gaps in a line, and then what only touches one.
  for (const wants of [false, true]) {
    for (let from = 0; from < flags.length;) {
      let to = from;
      while (to < flags.length && flags[to] === flags[from]) to += 1;
      const isInside = from > 0 && to < flags.length;
      const length = lengthOf(from, to);
      if (flags[from] === wants && length < touch && (wants ? length < 0.8 * all : isInside)) {
        flags.fill(!wants, from, to);
      }
      from = to;
    }
  }
  return flags;
}

/** The open map with the main roads and the signs of the register in place of its own. */
export function withRegister(map: OpenMap, register: Register) {
  const spots = new Map<number, Spot>();
  const nodes = new Map<number, Element>();
  for (const one of map.elements) {
    if (one.type !== 'node' || one.lat === undefined || one.lon === undefined) continue;
    nodes.set(one.id, one);
    spots.set(one.id, flat(one.lat, one.lon));
  }
  const none = { mainRoad: 0, motorRoad: 0, town: 0 };
  const told = {
    before: { ...none },
    now: { ...none },
    ...{ giveWay: 0, stop: 0, known: 0, unsure: 0, nowhere: 0 },
  };
  const added: Element[] = [];
  let id = -1;
  const isWay = (one: Element) => one.type === 'way' && one.nodes !== undefined;
  const kind = (one: Element) => one.tags?.highway ?? '';

  // Each sign stands on the road nearest to it, before the crossing nearest to it there.
  const ways = map.elements.filter((one) => isWay(one) && signed.has(kind(one)));
  const arms = new Map<number, number>();
  for (const { nodes: ids = [] } of ways) {
    ids.forEach((node, i) => {
      arms.set(node, (arms.get(node) ?? 0) + (i === 0 || i === ids.length - 1 ? 1 : 2));
    });
  }
  const lineOf = new Map(ways.map((way) => [way.id, [...(way.nodes ?? [])]]));
  const waysAt = new Map<number, number[]>();
  for (const [way, ids] of lineOf)
    for (const node of new Set(ids)) waysAt.set(node, [...(waysAt.get(node) ?? []), way]);
  const grid = new Map<string, { way: number; from: number; to: number }[]>();
  const cell = 80;
  for (const [way, ids] of lineOf) {
    ids.slice(1).forEach((to, i) => {
      const from = ids[i];
      const [a, b] = [from === undefined ? undefined : spots.get(from), spots.get(to)];
      if (from === undefined || a === undefined || b === undefined) return;
      const seen = new Set<string>();
      const steps = Math.ceil(far(a, b) / (cell / 2)) + 1;
      for (let k = 0; k <= steps; k += 1) {
        const [x, y] = [a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps];
        seen.add(`${String(Math.floor(x / cell))},${String(Math.floor(y / cell))}`);
      }
      for (const key of seen) grid.set(key, [...(grid.get(key) ?? []), { way, from, to }]);
    });
  }
  const wayOf = new Map(ways.map((way) => [way.id, way]));
  /** The roads that come to a crossing, each with where its sign can stand, and whether a main road is on it. */
  const armsOf = (node: number): readonly Arm[] =>
    (waysAt.get(node) ?? []).flatMap((way) => {
      const line = lineOf.get(way) ?? [];
      return line.flatMap((one, from) =>
        one !== node ? [] : ([1, -1] as const).flatMap((step) => armFrom(way, line, from, step)),
      );
    });
  const armFrom = (
    way: number,
    line: readonly number[],
    from: number,
    step: 1 | -1,
  ): readonly Arm[] => {
    const start = spots.get(line[from] ?? 0);
    if (start === undefined || line[from + step] === undefined) return [];
    const unit = unitAt(start);
    let [last, length] = [start, 0];
    const passed: number[] = [];
    let at: Spot | undefined;
    const main: boolean[] = [];
    for (let i = from + step; i >= 0 && i < line.length && length < most.before; i += step) {
      const node = line[i];
      const next = node === undefined ? undefined : spots.get(node);
      if (node === undefined || next === undefined) break;
      const piece = far(last, next) / unit;
      for (const metres of [stand.metres, 14, 20, 26]) {
        if (metres <= length || metres > length + piece) continue;
        const share = (metres - length) / piece;
        const spot: Spot = [
          last[0] + (next[0] - last[0]) * share,
          last[1] + (next[1] - last[1]) * share,
        ];
        if (metres === stand.metres) at = spot;
        else main.push(register.has('mainRoad', spot));
      }
      passed.push(node);
      length += piece;
      last = next;
      if ((arms.get(node) ?? 0) > 2) break;
    }
    if (at === undefined) return [];
    const turn = Math.atan2(at[1] - start[1], at[0] - start[0]);
    const isMain = main.filter(Boolean).length > main.length / 2;
    const { oneway = '' } = wayOf.get(way)?.tags ?? {};
    // Nobody comes to the crossing on a road that one may only drive away from it.
    const comes =
      oneway === '-1' ? step === 1 : ['yes', '1', 'true'].includes(oneway) ? step === -1 : true;
    return [{ way, from, step, at, turn, isMain, comes, nodes: passed }];
  };
  for (const { sign, at } of register.signs) {
    const [column, row] = [Math.floor(at[0] / cell), Math.floor(at[1] / cell)];
    const unit = unitAt(at);
    const near = [-1, 0, 1]
      .flatMap((i) => [-1, 0, 1].map((k) => `${String(column + i)},${String(row + k)}`))
      .flatMap((key) => grid.get(key) ?? [])
      .flatMap(({ way, from, to }) => {
        const [a, b] = [spots.get(from), spots.get(to)];
        if (a === undefined || b === undefined) return [];
        const share = shareOf(at, a, b);
        const on: Spot = [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
        return [{ way, from, to, on, far: far(at, on) / unit }];
      })
      .sort((one, other) => one.far - other.far)[0];
    const line = near === undefined ? undefined : lineOf.get(near.way);
    if (near === undefined || line === undefined || near.far > 14) {
      told.nowhere += 1;
      continue;
    }
    const index = placeOf(line, near.from, near.to);
    const walk = (step: 1 | -1) => {
      let [length, last] = [0, near.on];
      for (let i = step === 1 ? index + 1 : index; i >= 0 && i < line.length; i += step) {
        const node = line[i];
        const spot = node === undefined ? undefined : spots.get(node);
        if (node === undefined || spot === undefined) break;
        length += far(last, spot) / unit;
        last = spot;
        if ((arms.get(node) ?? 0) > 2) return { length, node };
        if (length > most.before) break;
      }
      return { length: Infinity, node: undefined };
    };
    const [ahead, behind] = [walk(1), walk(-1)];
    const [nearest, other] = ahead.length <= behind.length ? [ahead, behind] : [behind, ahead];
    // A sign in the middle between two crossings can belong to either of them.
    if (nearest.node === undefined || nearest.length > most.share * other.length) {
      told.unsure += 1;
      continue;
    }
    // Those who give way are on one of the roads to the crossing, and it has to be clear on which.
    const all = armsOf(nearest.node);
    const own = all.filter(
      ({ way, step }) => way === near.way && step === (nearest === ahead ? -1 : 1),
    );
    const those = nearest.length < least.before ? all : own;
    const [arm, second] = those.filter((one) => gives(one, all));
    if (arm === undefined || second !== undefined) {
      told.unsure += 1;
      continue;
    }
    // The open map may have the sign too, a little nearer or farther from the crossing. Whoever drew it there has seen it.
    if (arm.nodes.some((node) => isSign(nodes.get(node)))) {
      told.known += 1;
      continue;
    }
    told[sign] += 1;
    const node: Element = {
      type: 'node',
      id,
      ...earth(arm.at),
      tags: {
        highway: sign === 'stop' ? 'stop' : 'give_way',
        direction: arm.step === -1 ? 'forward' : 'backward',
      },
    };
    id -= 1;
    added.push(node);
    nodes.set(node.id, node);
    spots.set(node.id, arm.at);
    const its = lineOf.get(arm.way);
    its?.splice(its.indexOf(nearest.node, arm.from) + (arm.step === 1 ? 1 : 0), 0, node.id);
  }

  const elements = map.elements.flatMap((one): Element[] => {
    if (!isWay(one)) return [one.type === 'node' ? (nodes.get(one.id) ?? one) : one];
    const line = lineOf.get(one.id) ?? one.nodes ?? [];
    if (!signed.has(kind(one))) return [{ ...one, nodes: line }];
    const points = line.map((node) => spots.get(node));
    const pieces = points.slice(1).map((to, i) => {
      const from = points[i];
      if (from === undefined || to === undefined) return { metres: 0, on: [] };
      const metres = far(from, to) / unitAt(from);
      const steps = Math.max(Math.ceil(metres / 3), 1);
      const on = Array.from({ length: steps + 1 }, (_, k): Spot => [
        from[0] + ((to[0] - from[0]) * k) / steps,
        from[1] + ((to[1] - from[1]) * k) / steps,
      ]);
      return { metres, on };
    });
    // What the register does not say of a motorway or a car park stays as the open map has it.
    const asks = lineNames.filter((name) => name === 'town' || roads.has(kind(one)));
    const flags = lineNames.map((name) =>
      asks.includes(name)
        ? stretchesOf(
            pieces.map(({ metres, on }) => ({
              metres,
              // The two maps draw a wide road some metres apart, so only what lies well outside is outside a town.
              share:
                on.filter((spot) =>
                  register.has(name, spot, name === 'town' ? away.town : away.drawn),
                ).length / Math.max(on.length, 1),
            })),
          )
        : pieces.map(() => false),
    );
    for (const name of lineNames) {
      const [key, value] = lines[name].tag;
      if (one.tags?.[key] === value)
        told.before[name] += pieces.reduce((sum, { metres }) => sum + metres, 0);
    }
    const rest = Object.fromEntries(
      Object.entries(one.tags ?? {}).filter(([key]) =>
        asks.every((name) => lines[name].tag[0] !== key),
      ),
    );
    const parts: Element[] = [];
    const sameAt = (i: number, k: number) => flags.every((of) => of[i] === of[k]);
    for (let from = 0; from < pieces.length;) {
      let to = from;
      while (to < pieces.length && sameAt(from, to)) to += 1;
      const has = lineNames.filter((_, k) => flags[k]?.[from] === true);
      for (const name of has)
        told.now[name] += pieces.slice(from, to).reduce((sum, { metres }) => sum + metres, 0);
      parts.push({
        ...one,
        id: from === 0 ? one.id : (id -= 1),
        nodes: line.slice(from, to + 1),
        tags: { ...rest, ...Object.fromEntries(has.map((name) => lines[name].tag)) },
      });
      from = to;
    }
    return parts;
  });
  return { map: { ...map, elements: [...added, ...elements] }, told };
}

const far = (a: Spot, b: Spot): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** How many units of the map a metre is there. */
const unitAt = (spot: Spot): number => 1 / Math.cos((earth(spot).lat * Math.PI) / 180);
function shareOf(at: Spot, a: Spot, b: Spot): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  return length === 0
    ? 0
    : Math.min(Math.max(((at[0] - a[0]) * dx + (at[1] - a[1]) * dy) / length, 0), 1);
}
/** Where a stretch is now in a line that may have got more points since. */
function placeOf(line: readonly number[], from: number, to: number): number {
  const index = line.indexOf(from);
  const end = line.indexOf(to, index);
  return Math.max(index, end - 1);
}

// ---- The pictures

/** Reads the register for the area of a map, as pictures of its layers, which the folder keeps. */
export async function registerFor(map: OpenMap, folder: string): Promise<Register> {
  let [south, west, north, east] = [90, 180, -90, -180];
  for (const { lat, lon } of map.elements) {
    if (lat === undefined || lon === undefined) continue;
    [south, west] = [Math.min(south, lat), Math.min(west, lon)];
    [north, east] = [Math.max(north, lat), Math.max(east, lon)];
  }
  const [from, to] = [flat(south, west), flat(north, east)];
  const unit = metres * unitAt([from[0], (from[1] + to[1]) / 2]);
  const tile = across * unit;
  const [columns, rows] = [
    Math.ceil((to[0] - from[0]) / tile),
    Math.ceil((to[1] - from[1]) / tile),
  ];
  const kept = new Map<string, Uint8Array>();
  const keyOf = (what: string, column: number, row: number) =>
    `${what} ${String(column)},${String(row)}`;
  const signs: { sign: Sign; at: Spot }[] = [];
  let asked = 0;
  const picture = async (layer: string, left: number, low: number, size: number, name: string) => {
    const [map = '', only = ''] = layer.split('/');
    const file = path.join(folder, `${only}-${name}.png`);
    if (!existsSync(file)) {
      const query = new URLSearchParams({
        SERVICE: 'WMS',
        VERSION: '1.1.1',
        REQUEST: 'GetMap',
        LAYERS: only,
        STYLES: '',
        SRS: 'EPSG:3857',
        BBOX: [left, low, left + size, low + size].map((value) => value.toFixed(2)).join(','),
        WIDTH: String(across),
        HEIGHT: String(across),
        TRANSPARENT: 'TRUE',
        FORMAT: 'image/png',
      });
      for (let tries = 0; ; tries += 1) {
        const answer = await fetch(`${service}/${map}?${query.toString()}`);
        asked += 1;
        if (answer.ok && (answer.headers.get('content-type') ?? '').startsWith('image/png')) {
          writeFileSync(file, Buffer.from(await answer.arrayBuffer()));
          break;
        }
        if (tries === 4) throw new Error(`${layer} ${name}: ${String(answer.status)}`);
        await pause(1500 * (tries + 1));
      }
      await pause(120);
    }
    return readPicture(readFileSync(file));
  };
  const all = [
    ...Object.entries(stands),
    ...lineNames.map((name) => [name, lines[name].layer] as const),
  ];
  for (const [what, layer] of all) {
    // A look from far away says which of the pictures have something on them.
    const wanted = new Set<string>();
    for (let column = 0; column < columns; column += coarse) {
      for (let row = 0; row < rows; row += coarse) {
        const [left, low] = [from[0] + column * tile, from[1] + row * tile];
        const seen = await picture(
          layer,
          left,
          low,
          tile * coarse,
          `far-${String(column)}-${String(row)}`,
        );
        const part = seen.width / coarse;
        everyPoint(seen, (x, y) => {
          const [i, k] = [Math.floor(x / part), Math.floor((seen.height - 1 - y) / part)];
          wanted.add(`${String(column + i)},${String(row + k)}`);
        });
      }
    }
    for (const key of wanted) {
      const [column = 0, row = 0] = key.split(',').map(Number);
      if (column >= columns || row >= rows) continue;
      const [left, low] = [from[0] + column * tile, from[1] + row * tile];
      const near = await picture(layer, left, low, tile, `${String(column)}-${String(row)}`);
      if (what !== 'giveWay' && what !== 'stop') {
        const bits = new Uint8Array(Math.ceil((across * across) / 8));
        everyPoint(near, (x, y) => {
          const i = (near.height - 1 - y) * across + x;
          bits[i >> 3] = (bits[i >> 3] ?? 0) | (1 << (i & 7));
        });
        kept.set(keyOf(what, column, row), bits);
      } else {
        for (const [x, y] of marksOn(near)) {
          const at: Spot = [left + (x + 0.5) * unit, low + (near.height - y - 0.5) * unit];
          // One that the edge of two pictures cuts is on both.
          if (!signs.some((one) => one.sign === what && far(one.at, at) < 9 * unitAt(at)))
            signs.push({ sign: what, at });
        }
      }
    }
    console.log(`${layer}: ${String(wanted.size)} pictures`);
  }
  // The pictures reach a little past the map.
  const inside = signs.filter(({ at: [x, y] }) => x < to[0] && y < to[1]);
  console.log(`${String(asked)} questions, ${String(inside.length)} signs`);
  return {
    signs: inside,
    has: (line, [x, y], reach = away.drawn) => {
      const [px, py] = [(x - from[0]) / unit, (y - from[1]) / unit];
      const room = Math.ceil(reach / metres);
      // A line is some five points wide, so a wide look need not see every point.
      const step = reach > away.drawn ? 3 : 1;
      for (let dy = -room; dy <= room; dy += step) {
        for (let dx = -room; dx <= room; dx += step) {
          if (dx * dx + dy * dy > room * room) continue;
          const [i, k] = [Math.floor(px) + dx, Math.floor(py) + dy];
          const [column, row] = [Math.floor(i / across), Math.floor(k / across)];
          const bits = kept.get(keyOf(line, column, row));
          if (bits === undefined) continue;
          const at = (k - row * across) * across + (i - column * across);
          if ((((bits[at >> 3] ?? 0) >> (at & 7)) & 1) === 1) return true;
        }
      }
      return false;
    },
  };
}

function everyPoint({ width, height, data }: Raster, sees: (x: number, y: number) => void): void {
  for (let i = 3; i < data.length; i += 4) {
    if ((data[i] ?? 0) > 150) {
      const at = (i - 3) / 4;
      if (at < width * height) sees(at % width, Math.floor(at / width));
    }
  }
}

/** The middle of each mark on a picture. Two that lie over each other are as many as they have room for. */
export function marksOn(picture: Raster): readonly Spot[] {
  const { width } = picture;
  const open = new Set<number>();
  everyPoint(picture, (x, y) => open.add(y * width + x));
  const found: Spot[] = [];
  for (const first of open) {
    const points: Spot[] = [];
    const next = [first];
    open.delete(first);
    for (let at = next.pop(); at !== undefined; at = next.pop()) {
      points.push([at % width, Math.floor(at / width)]);
      for (const beside of [at - 1, at + 1, at - width, at + width]) {
        if (open.delete(beside)) next.push(beside);
      }
    }
    if (points.length < 12) continue;
    const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const [top, foot] = [Math.min(...ys), Math.max(...ys)];
    const middle = (values: readonly number[]) =>
      values.reduce((sum, value) => sum + value, 0) / values.length;
    if (right - left < 12 && foot - top < 12) {
      found.push([middle(xs), middle(ys)]);
      continue;
    }
    // Two marks: one at each end of the longer way across.
    const isWide = right - left >= foot - top;
    const cut = isWide ? (left + right) / 2 : (top + foot) / 2;
    for (const half of [true, false]) {
      const those = points.filter(([x, y]) => (isWide ? x : y) <= cut === half);
      found.push([middle(those.map(([x]) => x)), middle(those.map(([, y]) => y))]);
    }
  }
  return found;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [roadsFile, to, folder = '.pictures'] = process.argv.slice(2);
  if (roadsFile === undefined || to === undefined)
    throw new Error('usage: node tools/roads/official.ts <roads.json> <to.json> [<folder>]');
  mkdirSync(folder, { recursive: true });
  const map = JSON.parse(readFileSync(roadsFile, 'utf8')) as OpenMap;
  const { map: made, told } = withRegister(map, await registerFor(map, folder));
  // The files for the phone have the day of the newest of their maps.
  const register = new Date().toISOString().slice(0, 10);
  writeFileSync(to, JSON.stringify({ ...made, register }));
  const km = (length: number) => `${String(Math.round(length / 1000))} km`;
  for (const name of lineNames)
    console.log(`${name} ${km(told.before[name])} before, ${km(told.now[name])} now`);
  console.log(
    `signs: ${String(told.giveWay)} giving way and ${String(told.stop)} stop are new, ${String(told.known)} known, ${String(told.unsure)} unsure, ${String(told.nowhere)} at no road`,
  );
}
