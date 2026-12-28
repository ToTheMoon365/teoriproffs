// Turns the open map of an area into what stands around its roads: the houses,
// the trees and the green land (packages/simulator/src/route/land.ts). The film
// of a drive shows them, so that the two in the car know their own street
// again (EP-024). README.md has the queries for the Overpass API.
import {
  patchKinds,
  houseNumber,
  landSquare,
  type PatchKind,
  type HouseUse,
  type LandPack,
  type Roof,
} from '@teoriproffs/simulator/route';

interface Degrees {
  readonly lat: number;
  readonly lon: number;
}
type Tags = Readonly<Partial<Record<string, string>>>;
/** What the Overpass API gives for the houses and the trees, and with its corners for the green land. */
interface Element extends Partial<Degrees> {
  readonly type: 'node' | 'way' | 'relation';
  readonly id: number;
  readonly nodes?: readonly number[];
  readonly geometry?: readonly Degrees[];
  readonly members?: readonly { readonly role: string; readonly geometry?: readonly Degrees[] }[];
  readonly tags?: Tags;
}
export interface LandMap {
  readonly elements: readonly Element[];
}

/** The smallest of each that a film shows, in square metres, and how straight a line may be bent, in metres. */
const least = { house: 7, patch: 250, bend: 0.35, patchBend: 2.5 };
type Keeps = (north: number, east: number) => boolean;

/** The land of an area, or of the places of it that `keeps` says. */
export function landOf(
  {
    houses,
    trees,
    green,
  }: { readonly houses: LandMap; readonly trees: LandMap; readonly green: LandMap },
  keeps: Keeps = () => true,
): LandPack {
  const squares = new Map<string, { houses: number[]; trees: number[]; last: [number, number] }>();
  const squareOf = ({ lat, lon }: Degrees) => {
    const [north, east] = [
      Math.floor((lat * 1e6) / landSquare.north),
      Math.floor((lon * 1e6) / landSquare.east),
    ];
    const key = `${String(north)} ${String(east)}`;
    let square = squares.get(key);
    if (square === undefined) squares.set(key, (square = { houses: [], trees: [], last: [0, 0] }));
    const metres = metresAt(lat);
    // Where a corner is from the south-west corner of the square, in metres.
    const within = (corner: Degrees): readonly [number, number] => [
      (corner.lon - (east * landSquare.east) / 1e6) * metres.east,
      (corner.lat - (north * landSquare.north) / 1e6) * metres.north,
    ];
    return { square, within };
  };

  const nodes = new Map<number, Degrees>();
  for (const { type, id, lat, lon } of houses.elements) {
    if (type === 'node' && lat !== undefined && lon !== undefined) nodes.set(id, { lat, lon });
  }
  for (const { type, nodes: ids = [], tags } of houses.elements) {
    if (type !== 'way' || tags?.building === undefined || tags.building === 'no') continue;
    const [first, ...others] = ids.flatMap((id) => nodes.get(id) ?? []);
    if (first === undefined || others.length < 3 || !keeps(first.lat, first.lon)) continue;
    const { square, within } = squareOf(first);
    // The last corner is the first one again.
    const line = straightened([first, ...others.slice(0, -1)].map(within), least.bend);
    const size = areaOf(line);
    if (line.length < 3 || Math.abs(size) < least.house) continue;
    const corners = (size > 0 ? line : line.reverse()).map(
      ([x, y]) => [Math.round(x * 10), Math.round(y * 10)] as const,
    );
    const use = useOf(tags, Math.abs(size));
    const said = Number.parseInt(tags['building:levels'] ?? '', 10);
    const storeys = Number.isNaN(said) ? 0 : Math.min(said, 40);
    square.houses.push(
      houseNumber(use, roofOf(tags), storeys),
      corners.length,
      ...stepsOf(corners),
    );
  }
  for (const { type, lat, lon } of trees.elements) {
    if (type !== 'node' || lat === undefined || lon === undefined || !keeps(lat, lon)) continue;
    const { square, within } = squareOf({ lat, lon });
    const [x, y] = within({ lat, lon });
    const at = [Math.round(x * 2), Math.round(y * 2)] as const;
    square.trees.push(at[0] - square.last[0], at[1] - square.last[1]);
    square.last = [...at];
  }

  const patches = green.elements.flatMap(({ geometry, members, tags = {} }) => {
    const kind = patchKindOf(tags);
    if (kind === undefined) return [];
    const lines = geometry === undefined ? ringsOf(members ?? []) : [geometry];
    return lines.flatMap((line) => {
      const [first] = line;
      if (first === undefined || line.length < 4 || !line.some(({ lat, lon }) => keeps(lat, lon)))
        return [];
      const metres = metresAt(first.lat);
      const flat = line
        .slice(0, -1)
        .map(({ lat, lon }): readonly [number, number] => [
          (lon - first.lon) * metres.east,
          (lat - first.lat) * metres.north,
        ]);
      const corners = straightened(flat, least.patchBend);
      const size = Math.abs(areaOf(corners));
      if (corners.length < 3 || size < least.patch) return [];
      const steps = stepsOf(
        corners.map(([x, y]) => [
          Math.round((first.lat + y / metres.north) * 1e6),
          Math.round((first.lon + x / metres.east) * 1e6),
        ]),
      );
      return [{ size, numbers: [patchKinds.indexOf(kind), corners.length, ...steps] }];
    });
  });
  return {
    squares: Object.fromEntries(
      [...squares].map(([key, square]) => [
        key,
        `${square.houses.join(' ')}|${square.trees.join(' ')}`,
      ]),
    ),
    // The largest first, so that a small one lies on a large one.
    patches: patches
      .sort((one, other) => other.size - one.size)
      .flatMap(({ numbers }) => numbers)
      .join(' '),
  };
}

/** How long a degree is north and east at a latitude, in metres. */
function metresAt(latitude: number): { readonly north: number; readonly east: number } {
  const angle = (latitude * Math.PI) / 180;
  return {
    north: 111_132.92 - 559.82 * Math.cos(2 * angle),
    east: 111_412.84 * Math.cos(angle) - 93.5 * Math.cos(3 * angle),
  };
}

type Flat = readonly (readonly [x: number, y: number])[];

/** The area of a line that closes, in square metres, above zero when it goes against the clock. */
function areaOf(line: Flat): number {
  return (
    line.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = line[(i + 1) % line.length] ?? [x, y];
      return sum + x * nextY - nextX * y;
    }, 0) / 2
  );
}

/** The same line without the corners that hardly bend it. */
function straightened(line: Flat, most: number): (readonly [x: number, y: number])[] {
  const kept = [...line];
  for (let i = 0; i < kept.length && kept.length > 3;) {
    const [before, here, after] = [
      kept[(i + kept.length - 1) % kept.length],
      kept[i],
      kept[(i + 1) % kept.length],
    ];
    if (before === undefined || here === undefined || after === undefined) break;
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const away =
      Math.abs((here[0] - before[0]) * dy - (here[1] - before[1]) * dx) / Math.hypot(dx, dy);
    if (!(away > most)) kept.splice(i, 1);
    else i += 1;
  }
  return kept;
}

/** Each corner as a step from the one before. */
function stepsOf(corners: readonly (readonly [number, number])[]): number[] {
  return corners.flatMap(([one, other], i) => [
    one - (corners[i - 1]?.[0] ?? 0),
    other - (corners[i - 1]?.[1] ?? 0),
  ]);
}

/** The outer lines of a relation, whose pieces lie in any order and in any direction. */
function ringsOf(
  members: readonly { readonly role: string; readonly geometry?: readonly Degrees[] }[],
): readonly (readonly Degrees[])[] {
  const left = members.flatMap(({ role, geometry }) =>
    role !== 'inner' && geometry !== undefined && geometry.length > 1 ? [[...geometry]] : [],
  );
  const same = (one: Degrees | undefined, other: Degrees | undefined) =>
    one !== undefined && one.lat === other?.lat && one.lon === other.lon;
  const rings: Degrees[][] = [];
  for (let line = left.pop(); line !== undefined; line = left.pop()) {
    while (!same(line[0], line.at(-1))) {
      const end = line.at(-1);
      const next = left.findIndex((piece) => same(piece[0], end) || same(piece.at(-1), end));
      const [piece] = next < 0 ? [] : left.splice(next, 1);
      if (piece === undefined) break;
      line.push(...(same(piece[0], end) ? piece : piece.reverse()).slice(1));
    }
    // What is left open goes on outside the map.
    if (same(line[0], line.at(-1))) rings.push(line);
  }
  return rings;
}

const homes = /^(house|detached|semidetached_house|terrace|bungalow|farm|cabin|allotment_house)$/;
const sheds = /^(garage|garages|shed|carport|roof|hut|greenhouse|service|kiosk|container)$/;
const flats = /^(apartments|residential|dormitory|hotel)$/;

/** What a house is for. The map often only says that it is a house, and then its size does. */
function useOf({ building = 'yes' }: Tags, size: number): HouseUse {
  if (homes.test(building)) return 'home';
  if (sheds.test(building)) return 'shed';
  if (flats.test(building)) return 'flats';
  if (building !== 'yes') return 'other';
  if (size < 45) return 'shed';
  return size < 260 ? 'home' : 'other';
}

function roofOf({ 'roof:shape': shape = '' }: Tags): Roof {
  if (shape === 'flat') return 'flat';
  if (/hipped|pyramidal|mansard|round/.test(shape)) return 'hipped';
  return /gabled|gambrel|saltbox|skillion/.test(shape) ? 'gabled' : 'unknown';
}

function patchKindOf(tags: Tags): PatchKind | undefined {
  if (tags.natural === 'water') return 'water';
  if (tags.amenity === 'parking')
    return ['underground', 'multi-storey', 'rooftop'].includes(tags.parking ?? '')
      ? undefined
      : 'parking';
  if (tags.leisure === 'pitch') return 'pitch';
  if (tags.natural === 'bare_rock') return 'rock';
  if (tags.landuse === 'forest' || ['wood', 'scrub'].includes(tags.natural ?? '')) return 'forest';
  return tags.landuse !== undefined || tags.leisure !== undefined || tags.natural !== undefined
    ? 'grass'
    : undefined;
}
