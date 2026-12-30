// Puts the lanes of the roundabouts into the open map of an area (EP-024,
// WP-248). Who has two lanes to choose between has to choose one in good time,
// and the open map has the lanes of less than half of the roundabouts of Sweden:
//   node tools/roads/rings.ts <the open map with the register as JSON> <to> [<a folder that keeps the answers>]
// Trafikverket's register knows how wide many of them are, and answers without
// an account (official.ts). A width between that of one lane and that of two says
// nothing. Then the other pieces of the same roundabout tell, when they agree. A
// large one where nobody knows any piece has two lanes when a street with two
// leads in and another one out. For the rest the app asks the two who were there.
// The tool asks for every roundabout of the area alike, and never for those of a
// drive (README.md).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

import { flat } from './official.ts';
import type { OpenMap } from './pack.ts';

/**
 * In metres: up to which width a roundabout has one lane, and from which it has two. In the region of the pilot that is
 * so at 54 of the 57 places where the open map has the lanes too.
 */
const wide = { one: 6.5, two: 9.3 };
/** From which radius, in metres, the streets tell. In Sweden 94 of 100 such roundabouts with two lanes in and out have two lanes. */
const large = 20;
/** How far from the middle of the roundabout's piece the register may have its line, in metres. */
const beside = 4;

type Element = OpenMap['elements'][number];
type Spot = readonly [x: number, y: number];

const isRing = ({ type, tags, nodes }: Element): boolean =>
  type === 'way' &&
  ['roundabout', 'circular'].includes(tags?.junction ?? '') &&
  (nodes?.length ?? 0) > 1;

/** The number of lanes that a road has for each way, where the map says it. */
function lanesFor({ tags = {} }: Element): number | undefined {
  const all = Number(tags.lanes);
  if (!Number.isInteger(all) || all < 1) return undefined;
  return ['yes', '1', 'true', '-1'].includes(tags.oneway ?? '') ? all : all / 2;
}

/** A piece of a roundabout whose lanes the open map does not have, with the place in its middle. */
export interface Piece {
  readonly way: number;
  readonly lat: number;
  readonly lon: number;
}

/** The pieces that the register is asked about. */
export function piecesOf({ elements }: OpenMap): readonly Piece[] {
  const nodes = new Map(elements.flatMap((one) => (one.type === 'node' ? [[one.id, one]] : [])));
  return elements.flatMap((one) => {
    if (!isRing(one) || one.tags?.lanes !== undefined) return [];
    const line = (one.nodes ?? []).flatMap((id) => {
      const { lat, lon } = nodes.get(id) ?? {};
      return lat === undefined || lon === undefined ? [] : [{ lat, lon }];
    });
    const steps = pairsOf(line).map(([from, to]) => ({ from, to, long: apart(from, to) }));
    let left = steps.reduce((sum, { long }) => sum + long, 0) / 2;
    for (const { from, to, long } of steps) {
      if (left <= long) {
        const part = left / Math.max(long, 1e-6);
        const [lat, lon] = [
          from.lat + part * (to.lat - from.lat),
          from.lon + part * (to.lon - from.lon),
        ];
        return [{ way: one.id, lat, lon }];
      }
      left -= long;
    }
    return [];
  });
}

/** Each corner of a line with the next one. */
const pairsOf = <One>(line: readonly One[]): readonly (readonly [from: One, to: One])[] =>
  line.slice(1).map((to, i) => [line[i] ?? to, to]);

interface Place {
  readonly lat: number;
  readonly lon: number;
}
function apart(one: Place, other: Place): number {
  const east = (other.lon - one.lon) * Math.cos((one.lat * Math.PI) / 180);
  return Math.hypot(other.lat - one.lat, east) * 111_320;
}

/** What told the lanes of the pieces, and how many of them it told. */
export interface Told {
  /** The open map itself, the width in the register, the other pieces of the roundabout, and its streets. */
  known: number;
  width: number;
  others: number;
  streets: number;
  unsure: number;
}

/** The open map with the lanes of its roundabouts, and how many pieces got them from what. */
export function withRings(
  map: OpenMap,
  widthOf: (way: number) => number | undefined,
): { readonly map: OpenMap; readonly told: Told } {
  const told: Told = { known: 0, width: 0, others: 0, streets: 0, unsure: 0 };
  const lanes = new Map<number, number>();
  for (const { pieces, hasStreets } of ringsOf(map)) {
    const byItself = pieces.map((piece) => {
      if (piece.tags?.lanes !== undefined) return Number(piece.tags.lanes);
      const width = widthOf(piece.id);
      if (width === undefined) return undefined;
      return width <= wide.one ? 1 : width >= wide.two ? 2 : undefined;
    });
    const all = new Set(byItself.filter((count) => count !== undefined));
    const [same] = all;
    pieces.forEach(({ id, tags }, i) => {
      if (tags?.lanes !== undefined) {
        told.known += 1;
        return;
      }
      const own = byItself[i];
      const others = all.size === 1 ? same : undefined;
      const streets = all.size === 0 && hasStreets ? 2 : undefined;
      const count = own ?? others ?? streets;
      if (count === undefined) told.unsure += 1;
      else {
        told[own !== undefined ? 'width' : others !== undefined ? 'others' : 'streets'] += 1;
        lanes.set(id, count);
      }
    });
  }
  const elements = map.elements.map((one) => {
    const count = one.type === 'way' ? lanes.get(one.id) : undefined;
    return count === undefined ? one : { ...one, tags: { ...one.tags, lanes: String(count) } };
  });
  return { map: { ...map, elements }, told };
}

/** The pieces of each roundabout, and whether it is large with two lanes both on a street in and on one out. */
function ringsOf({
  elements,
}: OpenMap): readonly { readonly pieces: readonly Element[]; readonly hasStreets: boolean }[] {
  const nodes = new Map(elements.flatMap((one) => (one.type === 'node' ? [[one.id, one]] : [])));
  /** The pieces that meet are one roundabout, by the number of one of its points. */
  const first = new Map<number, number>();
  const rootOf = (id: number): number => {
    let root = id;
    for (let up = first.get(root); up !== undefined && up !== root; up = first.get(root)) root = up;
    return root;
  };
  const all = elements.filter(isRing);
  for (const { nodes: [start = 0, ...others] = [] } of all) {
    for (const id of others) first.set(rootOf(id), rootOf(start));
  }
  interface Ring {
    readonly pieces: Element[];
    readonly points: Set<number>;
    in: boolean;
    out: boolean;
  }
  const rings = new Map<number, Ring>();
  for (const piece of all) {
    const root = rootOf(piece.nodes?.[0] ?? 0);
    const ring = rings.get(root) ?? { pieces: [], points: new Set(), in: false, out: false };
    ring.pieces.push(piece);
    for (const point of piece.nodes ?? []) ring.points.add(point);
    rings.set(root, ring);
  }
  for (const street of elements) {
    if (street.type !== 'way' || isRing(street) || (lanesFor(street) ?? 0) < 2) continue;
    const { oneway = '' } = street.tags ?? {};
    const isOneWay = ['yes', '1', 'true', '-1'].includes(oneway);
    const ends = [street.nodes?.[0], street.nodes?.at(-1)];
    ends.forEach((at, i) => {
      const ring = at === undefined ? undefined : rings.get(rootOf(at));
      if (at === undefined || ring?.points.has(at) !== true) return;
      const leaves = (i === 0) !== (oneway === '-1');
      if (!isOneWay || leaves) ring.out = true;
      if (!isOneWay || !leaves) ring.in = true;
    });
  }
  return [...rings.values()].map(({ pieces, points, ...streets }) => {
    const places = [...points].flatMap((id) => {
      const { lat, lon } = nodes.get(id) ?? {};
      return lat === undefined || lon === undefined ? [] : [{ lat, lon }];
    });
    const middle = {
      lat: places.reduce((sum, { lat }) => sum + lat, 0) / places.length,
      lon: places.reduce((sum, { lon }) => sum + lon, 0) / places.length,
    };
    const radius = places.reduce((sum, place) => sum + apart(middle, place), 0) / places.length;
    return { pieces, hasStreets: streets.in && streets.out && radius >= large };
  });
}

// ---- The register

/** What the register says of the lines near a place. */
interface Answer {
  readonly features?: readonly {
    readonly properties?: { readonly Bredd?: number };
    readonly geometry?: { readonly type?: string; readonly coordinates?: unknown };
  }[];
}

/** The width of the line that lies the nearest, when one is near enough. */
export function widthIn({ features = [] }: Answer, { lat, lon }: Place): number | undefined {
  const at = flat(lat, lon);
  // The map of the register makes everything longer, the further north the more.
  const unit = 1 / Math.cos((lat * Math.PI) / 180);
  const near = features
    .flatMap(({ properties, geometry }) => {
      const width = properties?.Bredd;
      if (width === undefined || width <= 0) return [];
      const lines = (
        geometry?.type === 'MultiLineString' ? geometry.coordinates : [geometry?.coordinates]
      ) as readonly (readonly Spot[] | undefined)[];
      const away = Math.min(...lines.map((line = []) => awayFrom(line, at))) / unit;
      return away <= beside ? [{ width, away }] : [];
    })
    .sort((one, other) => one.away - other.away);
  return near[0]?.width;
}

function awayFrom(line: readonly Spot[], [x, y]: Spot): number {
  return Math.min(
    ...pairsOf(line).map(([[ax, ay], [bx, by]]) => {
      const long = (bx - ax) ** 2 + (by - ay) ** 2;
      const part = long === 0 ? 0 : ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long;
      const held = Math.min(Math.max(part, 0), 1);
      return Math.hypot(ax + held * (bx - ax) - x, ay + held * (by - ay) - y);
    }),
  );
}

const layer = 'Vagbredd';
/** So far around a place the question reaches, in metres, and so many questions go at the same time. */
const asks = { around: 7, points: 101, together: 6, tries: 3 };

async function ask({ lat, lon }: Place): Promise<Answer> {
  const [x, y] = flat(lat, lon);
  const half = asks.around / Math.cos((lat * Math.PI) / 180);
  const question = new URLSearchParams({
    ...{ SERVICE: 'WMS', VERSION: '1.1.1', REQUEST: 'GetFeatureInfo', STYLES: '' },
    ...{ LAYERS: layer, QUERY_LAYERS: layer, SRS: 'EPSG:3857', FEATURE_COUNT: '10' },
    BBOX: [x - half, y - half, x + half, y + half].map((side) => side.toFixed(2)).join(','),
    ...{ WIDTH: String(asks.points), HEIGHT: String(asks.points), INFO_FORMAT: 'application/json' },
    ...{ X: String((asks.points - 1) / 2), Y: String((asks.points - 1) / 2) },
  });
  const service = 'https://geo-netinfo.trafikverket.se/MapService/wms.axd/NetInfo_1_10';
  for (let left = asks.tries; ; left -= 1) {
    try {
      const answer = await fetch(`${service}?${question.toString()}`, {
        signal: AbortSignal.timeout(20_000),
      });
      if (!answer.ok) throw new Error(`The register answered ${String(answer.status)}.`);
      return (await answer.json()) as Answer;
    } catch (error) {
      if (left === 1) throw error;
      await pause(1000);
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [from, to, folder = '.pictures'] = process.argv.slice(2);
  if (from === undefined || to === undefined)
    throw new Error('usage: node tools/roads/rings.ts <roads-nvdb.json> <to.json> [<folder>]');
  mkdirSync(folder, { recursive: true });
  const file = path.join(folder, 'widths.json');
  const widths = new Map<string, number | null>(
    existsSync(file)
      ? Object.entries(JSON.parse(readFileSync(file, 'utf8')) as Record<string, number | null>)
      : [],
  );
  const map = JSON.parse(readFileSync(from, 'utf8')) as OpenMap;
  const left = piecesOf(map).filter(({ way }) => !widths.has(String(way)));
  for (let i = 0; i < left.length; i += asks.together) {
    await Promise.all(
      left.slice(i, i + asks.together).map(async (piece) => {
        widths.set(String(piece.way), widthIn(await ask(piece), piece) ?? null);
      }),
    );
    writeFileSync(file, JSON.stringify(Object.fromEntries(widths)));
  }
  const { map: made, told } = withRings(map, (way) => widths.get(String(way)) ?? undefined);
  writeFileSync(to, JSON.stringify(made));
  console.log(
    `${String(left.length)} questions. Pieces of roundabouts: ${String(told.known)} known, ${String(told.width)} by their width, ${String(told.others)} by the others, ${String(told.streets)} by their streets, ${String(told.unsure)} unsure`,
  );
}
