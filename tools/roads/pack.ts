// Turns the open map of an area into the file of roads that a phone holds
// (packages/simulator/src/route). The map comes from OpenStreetMap under the ODbL, so the
// file and every map that is drawn from it name its contributors.
import {
  marks,
  roadFlags,
  roadKinds,
  type Mark,
  type RoadKind,
  type RoadPack,
} from '@teoriproffs/simulator/route';

/** What the Overpass API gives for the roads, their points and the car parks. */
interface Element {
  readonly type: 'node' | 'way' | 'relation';
  readonly id: number;
  readonly lat?: number;
  readonly lon?: number;
  readonly center?: { readonly lat: number; readonly lon: number };
  readonly nodes?: readonly number[];
  readonly tags?: Tags;
}
type Tags = Readonly<Partial<Record<string, string>>>;
interface Node {
  readonly lat: number;
  readonly lon: number;
  readonly tags: Tags;
}
export interface OpenMap {
  readonly osm3s: { readonly timestamp_osm_base: string };
  readonly elements: readonly Element[];
}

const kinds: Readonly<Record<string, RoadKind>> = {
  motorway: 'motorway',
  motorway_link: 'motorwayLink',
  trunk: 'trunk',
  trunk_link: 'trunkLink',
  primary: 'primary',
  primary_link: 'primaryLink',
  secondary: 'secondary',
  secondary_link: 'secondaryLink',
  tertiary: 'tertiary',
  tertiary_link: 'tertiaryLink',
  unclassified: 'street',
  residential: 'residential',
  living_street: 'walkingSpeed',
  service: 'service',
};

export function packOf(
  map: OpenMap,
  area: string,
  /** Only the roads with a point here, for the pack of one drive. */
  keeps: (north: number, east: number) => boolean = () => true,
): RoadPack {
  const nodes = new Map<number, Node>();
  for (const { type, id, lat, lon, tags = {} } of map.elements) {
    if (type === 'node' && lat !== undefined && lon !== undefined)
      nodes.set(id, { lat, lon, tags });
  }
  const names = new Map<string, number>([['', 0]]);
  const index = new Map<Node, number>();
  const points = new Steps();
  const marked: number[] = [];
  const roads: number[] = [];
  const pointOf = (node: Node) => {
    const known = index.get(node);
    if (known !== undefined) return known;
    points.add(node);
    const point = index.size;
    index.set(node, point);
    for (const mark of marksOf(node.tags)) marked.push(point, marks.indexOf(mark));
    return point;
  };

  for (const { type, nodes: ids = [], tags = {} } of map.elements) {
    const kind = kindOf(tags);
    if (type !== 'way' || kind === undefined) continue;
    const line = ids.flatMap((id) => nodes.get(id) ?? []);
    // A road with a point outside the map would jump over what lies between.
    if (line.length < 2 || line.length < ids.length) continue;
    if (!line.some(({ lat, lon }) => keeps(lat, lon))) continue;
    const ring = tags.junction === 'roundabout' || tags.junction === 'circular';
    const back = tags.oneway === '-1';
    const oneWay =
      back || ring || kind === 'motorway' || ['yes', '1', 'true'].includes(tags.oneway ?? '');
    const mainRoad = ['designated', 'yes_unposted'].includes(tags.priority_road ?? '');
    const name = tags.name ?? '';
    const named = names.get(name) ?? names.size;
    names.set(name, named);
    const along = (back ? line.reverse() : line).map(pointOf);
    roads.push(
      roadKinds.indexOf(kind),
      (oneWay ? roadFlags.oneWay : 0) +
        (ring ? roadFlags.ring : 0) +
        (mainRoad ? roadFlags.mainRoad : 0),
      /^\d+$/.test(tags.maxspeed ?? '') ? Number(tags.maxspeed) : 0,
      named,
      along.length,
      ...along.map((point, i) => point - (along[i - 1] ?? 0)),
    );
  }

  const parks = new Steps();
  for (const { type, tags = {}, center } of map.elements) {
    if (type !== 'way' || tags.amenity !== 'parking' || center === undefined) continue;
    if (keeps(center.lat, center.lon)) parks.add(center);
  }
  return {
    area,
    day: map.osm3s.timestamp_osm_base.slice(0, 10),
    credit: '© OpenStreetMap contributors',
    names: [...names.keys()],
    points: points.numbers.join(' '),
    marks: marked.join(' '),
    roads: roads.join(' '),
    parks: parks.numbers.join(' '),
  };
}

/** Places as steps north and east from the one before, in millionths of a degree. */
class Steps {
  readonly numbers: number[] = [];
  private north = 0;
  private east = 0;

  add({ lat, lon }: { readonly lat: number; readonly lon: number }): void {
    const [north, east] = [Math.round(lat * 1e6), Math.round(lon * 1e6)];
    this.numbers.push(north - this.north, east - this.east);
    [this.north, this.east] = [north, east];
  }
}

function kindOf(tags: Tags): RoadKind | undefined {
  if (tags.highway === 'service') {
    if (tags.service === 'driveway' || tags.access === 'private' || tags.access === 'no') {
      return undefined;
    }
    if (tags.service === 'parking_aisle') return 'aisle';
  }
  return kinds[tags.highway ?? ''];
}

function marksOf(tags: Tags): readonly Mark[] {
  const found: Mark[] = [];
  const way = tags.direction;
  switch (tags.highway) {
    case 'traffic_signals':
      found.push('signals');
      break;
    case 'give_way':
      found.push(
        way === 'forward' ? 'giveWayWith' : way === 'backward' ? 'giveWayAgainst' : 'giveWay',
      );
      break;
    case 'stop':
      found.push(way === 'forward' ? 'stopWith' : way === 'backward' ? 'stopAgainst' : 'stop');
      break;
    case 'crossing':
      if (tags.crossing === 'traffic_signals' || tags['crossing:signals'] === 'yes') {
        found.push('walkersWithSignals');
      } else if (
        ['marked', 'uncontrolled', 'zebra'].includes(tags.crossing ?? '') ||
        tags.crossing_ref === 'zebra' ||
        !['no', undefined].includes(tags['crossing:markings'])
      ) {
        found.push('walkers');
      }
      break;
  }
  if (['level_crossing', 'tram_level_crossing'].includes(tags.railway ?? '')) found.push('rail');
  if (['hump', 'table', 'bump', 'cushion'].includes(tags.traffic_calming ?? '')) found.push('hump');
  return found;
}
