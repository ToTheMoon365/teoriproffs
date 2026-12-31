// Turns the open map of an area into the file of roads that a phone holds
// (packages/simulator/src/route). The map comes from OpenStreetMap under the ODbL, so the
// file and every map that is drawn from it name its contributors.
import {
  besides,
  marks,
  roadFlags,
  roadKinds,
  type Mark,
  type RoadKind,
  type RoadPack,
} from '@teoriproffs/simulator/route';

import { lanesOf } from './lanes.ts';
import { nameOf } from './names.ts';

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
  /** Whether a cycle way crosses the road there. */
  readonly cyclists: boolean;
}
export interface OpenMap {
  readonly osm3s: { readonly timestamp_osm_base: string };
  /** The day of the register whose main roads, signs and built-up areas the map has (official.ts). */
  readonly register?: string;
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

interface Options {
  /** Only the roads with a point here, for the pack of one drive. */
  readonly keeps?: (north: number, east: number) => boolean;
  /** Whether houses stand along the road there, as they do in a town. */
  readonly isTown?: (north: number, east: number) => boolean;
}

export function packOf(
  map: OpenMap,
  area: string,
  { keeps = () => true, isTown = () => false }: Options = {},
): RoadPack {
  const nodes = new Map<number, Node>();
  const crossed = crossedByCycles(map);
  for (const { type, id, lat, lon, tags = {} } of map.elements) {
    if (type === 'node' && lat !== undefined && lon !== undefined)
      nodes.set(id, { lat, lon, tags, cyclists: crossed.has(id) });
  }
  const names = new Map<string, number>([['', 0]]);
  const index = new Map<Node, number>();
  const points = new Steps();
  const marked: number[] = [];
  const roads: number[] = [];
  const lanes: number[] = [];
  let [road, laned] = [0, 0];
  const pointOf = (node: Node) => {
    const known = index.get(node);
    if (known !== undefined) return known;
    points.add(node);
    const point = index.size;
    index.set(node, point);
    for (const mark of marksOf(node)) marked.push(point, marks.indexOf(mark));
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
    // Without the register the houses say where a town is.
    const town =
      map.register === undefined
        ? 2 * line.filter(({ lat, lon }) => isTown(lat, lon)).length > line.length
        : tags['register:town'] === 'yes';
    const name = nameOf(tags);
    const named = names.get(name) ?? names.size;
    names.set(name, named);
    const along = (back ? line.reverse() : line).map(pointOf);
    roads.push(
      roadKinds.indexOf(kind),
      (oneWay ? roadFlags.oneWay : 0) +
        (ring ? roadFlags.ring : 0) +
        (mainRoad ? roadFlags.mainRoad : 0) +
        (town ? roadFlags.town : 0) +
        (tags.motorroad === 'yes' ? roadFlags.motorRoad : 0) +
        (hasTwoLanes(tags, oneWay) ? roadFlags.twoLanes : 0) +
        (hasOneLane(tags, oneWay) ? roadFlags.oneLane : 0),
      /^\d+$/.test(tags.maxspeed ?? '') ? Number(tags.maxspeed) : 0,
      named,
      along.length,
      ...along.map((point, i) => point - (along[i - 1] ?? 0)),
    );
    const told = lanesOf(tags, { oneWay, back });
    if (told !== undefined) {
      lanes.push(road - laned, ...told);
      laned = road;
    }
    road += 1;
  }

  const parks = new Steps();
  for (const { type, tags = {}, center } of map.elements) {
    if (type !== 'way' || tags.amenity !== 'parking' || center === undefined) continue;
    if (keeps(center.lat, center.lon)) parks.add(center);
  }
  const beside = new Steps();
  const cameras = new Map(
    map.elements.flatMap(({ type, id, lat, lon, tags }) =>
      type === 'node' && tags?.highway === 'speed_camera' && lat !== undefined && lon !== undefined
        ? [[id, { lat, lon }] as const]
        : [],
    ),
  );
  for (const camera of cameras.values()) if (keeps(camera.lat, camera.lon)) beside.add(camera);
  return {
    area,
    day: map.register ?? map.osm3s.timestamp_osm_base.slice(0, 10),
    credit: `© OpenStreetMap contributors${map.register === undefined ? '' : ', Trafikverket'}`,
    bounds: points.bounds,
    ...(map.register === undefined ? {} : { knowsTowns: true }),
    names: [...names.keys()],
    points: points.numbers.join(' '),
    marks: marked.join(' '),
    roads: roads.join(' '),
    parks: parks.numbers.join(' '),
    beside: beside.numbers
      .flatMap((step, i) => (i % 2 === 0 ? [besides.indexOf('camera'), step] : [step]))
      .join(' '),
    lanes: lanes.join(' '),
  };
}

/** Places as steps north and east from the one before, in millionths of a degree. */
class Steps {
  readonly numbers: number[] = [];
  /** South, west, north and east of every place. */
  readonly bounds: [number, number, number, number] = [90, 180, -90, -180];
  private north = 0;
  private east = 0;

  add({ lat, lon }: { readonly lat: number; readonly lon: number }): void {
    const [north, east] = [Math.round(lat * 1e6), Math.round(lon * 1e6)];
    this.numbers.push(north - this.north, east - this.east);
    const [south, west, top, right] = this.bounds;
    this.bounds.splice(
      0,
      4,
      Math.min(south, lat),
      Math.min(west, lon),
      Math.max(top, lat),
      Math.max(right, lon),
    );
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

/** Whether a road has two lanes or more for each way. */
function hasTwoLanes(tags: Tags, oneWay: boolean): boolean {
  const lanes = Number(tags.lanes ?? 0);
  return oneWay ? lanes >= 2 : lanes >= 4 || Number(tags['lanes:forward'] ?? 0) >= 2;
}

/** Whether the map says that a road has one lane for each way. Many a road does not say how many it has. */
function hasOneLane(tags: Tags, oneWay: boolean): boolean {
  const most = oneWay ? 1 : 2;
  const [as, against] = [tags['lanes:forward'] ?? '1', tags['lanes:backward'] ?? '1'];
  const isTold = /^[12]$/u.test(tags.lanes ?? '') && Number(tags.lanes) <= most;
  return isTold && (oneWay || (as === '1' && against === '1'));
}

/** Every point that a cycle way runs through. One that only ends at a road does not cross it. */
function crossedByCycles({ elements }: OpenMap): ReadonlySet<number> {
  const arms = new Map<number, number>();
  for (const { type, nodes = [], tags = {} } of elements) {
    const isCycleWay =
      tags.highway === 'cycleway' ||
      (['path', 'footway'].includes(tags.highway ?? '') && tags.bicycle === 'designated');
    if (type !== 'way' || !isCycleWay) continue;
    nodes.forEach((id, i) => {
      const isEnd = i === 0 || i === nodes.length - 1;
      arms.set(id, (arms.get(id) ?? 0) + (isEnd ? 1 : 2));
    });
  }
  return new Set([...arms].flatMap(([id, count]) => (count > 1 ? [id] : [])));
}

function marksOf({ tags, cyclists }: Node): readonly Mark[] {
  const found: Mark[] = cyclists ? ['cyclists'] : [];
  const way = tags.direction;
  switch (tags.highway) {
    case 'traffic_signals': {
      // Also those with the value bus_priority are for the cars: they turn red when a bus comes.
      const theirs = tags['traffic_signals:direction'] ?? way;
      found.push(
        theirs === 'forward' ? 'signalsWith' : theirs === 'backward' ? 'signalsAgainst' : 'signals',
      );
      if (tags.crossing === 'traffic_signals') found.push('walkersWithSignals');
      break;
    }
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
      } else if (tags.crossing === undefined && tags['crossing:markings'] === undefined) {
        found.push('walkersMaybe');
      }
      break;
    case 'mini_roundabout':
      found.push('smallRing');
      break;
    case 'bus_stop':
      found.push(
        way === 'forward' ? 'busStopWith' : way === 'backward' ? 'busStopAgainst' : 'busStop',
      );
      break;
  }
  if (['level_crossing', 'tram_level_crossing'].includes(tags.railway ?? '')) found.push('rail');
  if (['hump', 'table', 'bump', 'cushion'].includes(tags.traffic_calming ?? '')) found.push('hump');
  return found;
}
