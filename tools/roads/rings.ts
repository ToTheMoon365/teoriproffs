// Puts the lanes of the roundabouts into the open map of an area (EP-024,
// WP-248). Who has two lanes to choose between has to choose one in good time,
// and the open map has the lanes of less than half of the roundabouts of Sweden:
//   node tools/roads/rings.ts <the open map with the register as JSON> <to> [<what somebody who was there has said>]
// The other pieces of the same roundabout tell, when they agree. A large one
// where nobody knows any piece has two lanes when a street with two leads in and
// another one out. For the rest the app asks the two who were there. The register
// says how wide many roundabouts are, but that is wrong too often to go by
// (README.md).
//
// The third file has the lanes of a piece by its number in the open map, such as
// {"4711": 2}. That goes before everything else, and stays outside the
// repository, because it tells where somebody drives.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import type { OpenMap } from './pack.ts';

/** From which radius, in metres, the streets tell. In Sweden 97 of 100 such roundabouts with two lanes in and out have two lanes. */
const large = 20;

type Element = OpenMap['elements'][number];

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
  /** Somebody who was there, the open map itself, the other pieces of the roundabout, and its streets. */
  said: number;
  known: number;
  others: number;
  streets: number;
  unsure: number;
}

/** The open map with the lanes of its roundabouts, and how many pieces got them from what. */
export function withRings(
  map: OpenMap,
  saidOf: (way: number) => number | undefined = () => undefined,
): { readonly map: OpenMap; readonly told: Told } {
  const told: Told = { said: 0, known: 0, others: 0, streets: 0, unsure: 0 };
  const lanes = new Map<number, number>();
  for (const { pieces, hasStreets } of ringsOf(map)) {
    const known = pieces
      .map(({ id, tags }) => saidOf(id) ?? tags?.lanes)
      .map((count) => (count === undefined ? undefined : Number(count)));
    const all = new Set(known.filter((count) => count !== undefined));
    const [same] = all;
    const others = all.size === 1 ? same : undefined;
    const count = others ?? (all.size === 0 && hasStreets ? 2 : undefined);
    pieces.forEach(({ id }, i) => {
      const said = saidOf(id);
      if (said !== undefined) {
        told.said += 1;
        lanes.set(id, said);
      } else if (known[i] !== undefined) told.known += 1;
      else if (count === undefined) told.unsure += 1;
      else {
        told[others === undefined ? 'streets' : 'others'] += 1;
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

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [from, to, words] = process.argv.slice(2);
  if (from === undefined || to === undefined)
    throw new Error('usage: node tools/roads/rings.ts <roads-nvdb.json> <to.json> [<said.json>]');
  const read = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as unknown;
  const said = words === undefined ? {} : (read(words) as Readonly<Record<string, number>>);
  const { map, told } = withRings(read(from) as OpenMap, (way) => said[way]);
  writeFileSync(to, JSON.stringify(map));
  console.log(
    `Pieces of roundabouts: ${String(told.said)} said, ${String(told.known)} known, ${String(told.others)} by the others, ${String(told.streets)} by their streets, ${String(told.unsure)} unsure`,
  );
}
