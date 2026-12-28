// What a map of an area shows (EP-024), from the open map: lakes, woods, fields,
// where people live, houses, streets, railways and names. Each thing says from
// which zoom one sees it, so that a map of a whole drive stays quiet.
import type { Feature, Geometry, Position } from 'geojson';

interface Point {
  readonly lat: number;
  readonly lon: number;
}
type Line = readonly (Point | null)[];
interface Element {
  readonly type: 'node' | 'way' | 'relation';
  readonly id: number;
  readonly lat?: number;
  readonly lon?: number;
  readonly nodes?: readonly number[];
  readonly geometry?: Line;
  readonly members?: readonly { readonly role: string; readonly geometry?: Line }[];
  readonly tags?: Tags;
}
type Tags = Readonly<Partial<Record<string, string>>>;
/** What the Overpass API gives, with the points of a way by their numbers or with its geometry. */
export interface GroundMap {
  readonly osm3s: { readonly timestamp_osm_base: string };
  readonly elements: readonly Element[];
}

export const layers = ['green', 'built', 'water', 'lines', 'roads', 'houses', 'names'] as const;
export type Layer = (typeof layers)[number];
/** A thing on the map, and the least zoom at which it is there. */
export interface Seen {
  readonly layer: Layer;
  readonly from: number;
  readonly feature: Feature;
}

/** The roads by the least zoom at which one sees them. */
const roadsFrom: Readonly<Record<string, number>> = {
  motorway: 7,
  trunk: 7,
  primary: 7,
  secondary: 9,
  tertiary: 11,
  unclassified: 12,
  residential: 12,
  living_street: 13,
  service: 14,
};

/** The places with a name: how great they are, and from which zoom one sees them. */
const placesFrom: Readonly<Record<string, readonly [rank: number, from: number]>> = {
  city: [1, 6],
  town: [2, 7],
  village: [3, 10],
  suburb: [4, 11],
  quarter: [4, 11],
  neighbourhood: [5, 13],
  hamlet: [6, 12],
};

export function groundOf(maps: readonly GroundMap[]): readonly Seen[] {
  const elements = new Map(
    maps.flatMap((map) => map.elements.map((e) => [`${e.type}${String(e.id)}`, e] as const)),
  );
  const lineOf = ({ geometry, nodes = [] }: Element): readonly Point[] =>
    geometry === undefined
      ? nodes.flatMap((id) => {
          const node = elements.get(`node${String(id)}`);
          return node?.lat === undefined || node.lon === undefined
            ? []
            : [{ lat: node.lat, lon: node.lon }];
        })
      : geometry.filter((point) => point !== null);
  const seen: Seen[] = [];
  const add = (
    layer: Layer,
    from: number,
    geometry: Geometry | undefined,
    properties: Record<string, string | number>,
  ) => {
    if (geometry === undefined) return;
    seen.push({ layer, from, feature: { type: 'Feature', geometry, properties } });
  };

  const roads = new Map<string, { from: number; tags: Tags; lines: (readonly Point[])[] }>();
  for (const element of elements.values()) {
    const { type, tags = {} } = element;
    if (type === 'node') {
      const place = placesFrom[tags.place ?? ''];
      if (place === undefined || element.lat === undefined || element.lon === undefined) continue;
      const geometry = { type: 'Point' as const, coordinates: [element.lon, element.lat] };
      add('names', place[1], geometry, { name: tags.name ?? '', rank: place[0] });
      continue;
    }
    if (tags.highway !== undefined) {
      const kind = tags.highway.replace('_link', '');
      const from = roadsFrom[kind];
      if (type !== 'way' || from === undefined) continue;
      if (kind === 'service' && (tags.service === 'driveway' || tags.access === 'private'))
        continue;
      const line = lineOf(element);
      if (line.length < 2) continue;
      const oneWay = tags.oneway === 'yes' || tags.junction === 'roundabout' ? 1 : 0;
      const key = [kind, tags.highway, tags.name, refOf(tags), oneWay, tags.service].join('|');
      const same = roads.get(key) ?? { from, tags: { ...tags, kind }, lines: [] };
      same.lines.push(tags.oneway === '-1' ? [...line].reverse() : line);
      roads.set(key, same);
      continue;
    }
    if (tags.railway === 'rail' || tags.waterway === 'river') {
      const kind = tags.railway === 'rail' ? 'rail' : 'river';
      add('lines', kind === 'rail' ? 10 : 11, lineString(lineOf(element)), { kind });
      continue;
    }
    const surface = surfaceOf(tags);
    if (surface === undefined) continue;
    const polygons = type === 'way' ? polygonOf(lineOf(element)) : polygonsOf(element);
    if (polygons.length === 0) continue;
    const { layer, from, ...rest } = surface;
    const properties = layer === 'houses' ? { height: heightOf(tags, areaOf(polygons)) } : rest;
    add(layer, from, { type: 'MultiPolygon', coordinates: polygons }, properties);
    if (layer === 'water' && tags.name !== undefined) {
      const large = areaOf(polygons);
      const from = large > 2e7 ? 7 : large > 2e6 ? 10 : large > 2e5 ? 12 : 14;
      const outer = polygons.reduce((one, other) => (sizeOf(other) > sizeOf(one) ? other : one));
      const at = { type: 'Point' as const, coordinates: middleOf(outer) };
      add('names', from, at, { name: tags.name, rank: 0 });
    }
  }
  for (const { from, tags, lines } of roads.values()) {
    const oneWay = tags.oneway === 'yes' || tags.junction === 'roundabout';
    for (const line of joined(lines, oneWay)) {
      add('roads', from, lineString(line), {
        kind: tags.kind ?? '',
        ...(tags.highway?.endsWith('_link') === true ? { link: 1 } : {}),
        ...(tags.name === undefined ? {} : { name: tags.name }),
        ...(refOf(tags) === '' ? {} : { ref: refOf(tags) }),
        ...(oneWay ? { oneway: 1 } : {}),
        ...(tags.service === 'parking_aisle' ? { aisle: 1 } : {}),
      });
    }
  }
  return seen;
}

/** The number of a road as its signs say it. Roads that only the authority numbers have none. */
function refOf(tags: Tags): string {
  const first = (tags.ref ?? '').split(';')[0]?.replace(' ', '') ?? '';
  return /^E?\d+$/u.test(first) ? first : '';
}

/** What a surface is on the map. */
function surfaceOf(
  tags: Tags,
): { readonly layer: Layer; readonly from: number; readonly kind?: string } | undefined {
  const { natural, landuse, leisure, building, waterway } = tags;
  if (natural === 'water' || waterway === 'riverbank') return { layer: 'water', from: 7 };
  if (building !== undefined && building !== 'no') return { layer: 'houses', from: 14 };
  if (landuse === 'residential') return { layer: 'built', from: 8, kind: 'homes' };
  if (['industrial', 'commercial', 'retail'].includes(landuse ?? ''))
    return { layer: 'built', from: 9, kind: 'work' };
  if (landuse === 'forest' || natural === 'wood') return { layer: 'green', from: 9, kind: 'wood' };
  if (landuse === 'farmland' || landuse === 'meadow')
    return { layer: 'green', from: 10, kind: 'field' };
  if (
    ['park', 'garden', 'golf_course'].includes(leisure ?? '') ||
    ['cemetery', 'recreation_ground', 'grass'].includes(landuse ?? '')
  )
    return { layer: 'green', from: landuse === 'grass' ? 13 : 11, kind: 'park' };
  if (leisure === 'pitch') return { layer: 'green', from: 13, kind: 'pitch' };
  return undefined;
}

/** How high a house is, in metres. The open map seldom says it, so its kind and its size do. */
function heightOf(tags: Tags, area: number): number {
  const [height, floors] = [Number.parseFloat(tags.height ?? ''), Number(tags['building:levels'])];
  if (height > 0) return Math.round(height);
  if (floors > 0) return floors * 3 + 1;
  const { building = '' } = tags;
  if (building === 'church') return 14;
  if (building === 'apartments') return 11;
  if (['garage', 'garages', 'shed', 'carport', 'roof'].includes(building) || area < 45) return 3;
  return area < 260 ? 6 : 8;
}

function lineString(line: readonly Point[]): Geometry | undefined {
  return line.length < 2 ? undefined : { type: 'LineString', coordinates: line.map(positionOf) };
}

const positionOf = ({ lat, lon }: Point): Position => [lon, lat];
const isSame = (one: Point | undefined, other: Point | undefined) =>
  one?.lat === other?.lat && one?.lon === other?.lon;

function polygonOf(line: readonly Point[]): Position[][][] {
  return line.length >= 4 && isSame(line[0], line.at(-1)) ? [[line.map(positionOf)]] : [];
}

/** The surfaces of a relation, each with its holes. */
function polygonsOf({ members = [] }: Element): Position[][][] {
  const ringsOf = (inner: boolean) => {
    const lines = members.flatMap(({ role, geometry }) =>
      (role === 'inner') === inner && geometry !== undefined
        ? [geometry.filter((point) => point !== null)]
        : [],
    );
    return joined(lines, false)
      .filter((line) => line.length >= 4 && isSame(line[0], line.at(-1)))
      .map((line) => line.map(positionOf));
  };
  const surfaces = ringsOf(false).map((ring) => [ring]);
  for (const hole of ringsOf(true)) {
    const [first] = hole;
    if (first === undefined) continue;
    surfaces.find(([ring]) => ring !== undefined && holds(ring, first))?.push(hole);
  }
  return surfaces;
}

/** Lines that go on from each other as one line each. */
function joined(lines: readonly (readonly Point[])[], oneWay: boolean): readonly Point[][] {
  const keyOf = ({ lat, lon }: Point) => `${String(lat)} ${String(lon)}`;
  const ends = new Map<string, Set<number>>();
  const left = new Map(lines.map((line, i) => [i, line] as const));
  const [firstOf, lastOf] = [
    (line: readonly Point[]) => line[0],
    (line: readonly Point[]) => line.at(-1),
  ];
  for (const [i, line] of left) {
    for (const end of [firstOf(line), lastOf(line)]) {
      if (end === undefined) continue;
      const key = keyOf(end);
      ends.set(key, (ends.get(key) ?? new Set()).add(i));
    }
  }
  const taken = (at: Point | undefined, forward: boolean): readonly Point[] | undefined => {
    if (at === undefined) return undefined;
    // Where three of them meet, none goes on from another.
    const near = [...(ends.get(keyOf(at)) ?? [])].filter((i) => left.has(i));
    if (near.length !== 1) return undefined;
    const [i = -1] = near;
    const line = left.get(i) ?? [];
    const starts = isSame(firstOf(line), at);
    if (oneWay && starts !== forward) return undefined;
    left.delete(i);
    return starts === forward ? line : [...line].reverse();
  };
  const whole: Point[][] = [];
  for (const [i, line] of left) {
    left.delete(i);
    let long = [...line];
    while (!isSame(long[0], long.at(-1))) {
      const next = taken(long.at(-1), true);
      if (next === undefined) break;
      long = [...long, ...next.slice(1)];
    }
    while (!isSame(long[0], long.at(-1))) {
      const before = taken(long[0], false);
      if (before === undefined) break;
      long = [...before.slice(0, -1), ...long];
    }
    whole.push(long);
  }
  return whole;
}

/** Whether a ring has a place inside it. */
function holds(ring: readonly Position[], [x = 0, y = 0]: Position): boolean {
  let inside = false;
  ring.forEach(([x1 = 0, y1 = 0], i) => {
    const [x2 = 0, y2 = 0] = ring[(i + 1) % ring.length] ?? [];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
  });
  return inside;
}

/** The size of a surface without its holes, in square metres. */
function sizeOf([ring = []]: readonly (readonly Position[])[]): number {
  const [, north = 0] = ring[0] ?? [];
  const [up, right] = [111_320, 111_320 * Math.cos((north * Math.PI) / 180)];
  const [x0 = 0, y0 = 0] = ring[0] ?? [];
  const twice = ring.reduce((sum, [x1 = 0, y1 = 0], i) => {
    const [x2 = 0, y2 = 0] = ring[(i + 1) % ring.length] ?? [];
    return sum + ((x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)) * up * right;
  }, 0);
  return Math.abs(twice) / 2;
}
const areaOf = (polygons: readonly (readonly (readonly Position[])[])[]) =>
  polygons.reduce((sum, polygon) => sum + sizeOf(polygon), 0);

/** A place well inside a surface, where its name stands. */
function middleOf([ring = [], ...holes]: readonly (readonly Position[])[]): Position {
  const [xs, ys] = [ring.map(([x = 0]) => x), ring.map(([, y = 0]) => y)];
  const [west, south] = [Math.min(...xs), Math.min(...ys)];
  const [wide, high] = [Math.max(...xs) - west, Math.max(...ys) - south];
  const sides = 14;
  let [best, room]: [Position, number] = [[west + wide / 2, south + high / 2], -1];
  const every = Math.ceil(ring.length / 600);
  const edges = [ring, ...holes].flatMap((line) => line.filter((_, i) => i % every === 0));
  for (let i = 1; i < sides; i += 1) {
    for (let k = 1; k < sides; k += 1) {
      const at = [west + (wide * i) / sides, south + (high * k) / sides];
      if (!holds(ring, at) || holes.some((hole) => holds(hole, at))) continue;
      const near = Math.min(
        ...edges.map(([x = 0, y = 0]) => Math.hypot((x - (at[0] ?? 0)) / 1.9, y - (at[1] ?? 0))),
      );
      if (near > room) [best, room] = [at, near];
    }
  }
  return best;
}
