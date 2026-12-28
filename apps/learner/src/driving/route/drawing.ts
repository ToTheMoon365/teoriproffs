// The lines of the map that the app draws itself (EP-024). No service for maps
// learns where they drove. All lengths are in metres, and a picture has its y
// downwards.
import {
  pointOn,
  type RoadKind,
  type Roads,
  type Spot,
  type Way,
} from '@teoriproffs/simulator/route';

export interface Street {
  readonly kind: RoadKind;
  /** How wide it is on the ground. */
  readonly wide: number;
  readonly twoWays: boolean;
  readonly path: string;
}

/** How wide a road usually is, by its kind and whether it leads only one way. */
function widthOf(kind: RoadKind, oneWay: boolean, ring: boolean): number {
  if (ring) return 6;
  if (kind === 'service' || kind === 'aisle') return 4.6;
  if (kind.endsWith('Link')) return 5;
  if (kind === 'residential' || kind === 'street' || kind === 'walkingSpeed')
    return oneWay ? 4.6 : 6.6;
  return oneWay ? 7.2 : 8;
}

/** The streets as lines to draw. With a middle, only those near it. */
export function streetsOf(roads: Roads, middle?: Spot, within = Infinity): readonly Street[] {
  const lines = new Map<number, string>();
  const isNear = ({ x, y }: Spot) =>
    middle === undefined || Math.hypot(x - middle.x, y - middle.y) < within;
  let last = -1;
  for (const { from, to, road, with: along } of roads.steps) {
    // A road for both ways has its steps twice.
    if (!along) continue;
    const [one, other] = [roads.spot(from), roads.spot(to)];
    if (!isNear(one) && !isNear(other)) continue;
    const goesOn = lines.has(road) && last === from;
    lines.set(
      road,
      `${lines.get(road) ?? ''}${goesOn ? '' : `M${written(one)}`}L${written(other)}`,
    );
    last = to;
  }
  const streets: Street[] = [];
  roads.roads.forEach(({ kind, oneWay, ring }, id) => {
    const path = lines.get(id);
    if (path === undefined) return;
    streets.push({ kind, wide: widthOf(kind, oneWay, ring), twoWays: !oneWay, path });
  });
  return streets;
}

/** A part of the way as a line. */
export function lineOf(roads: Roads, way: Way, from: number, to: number): string {
  return lineThrough(spotsOf(roads, way, from, to));
}

/** The corners of the way that they drove, or of a part of it, with its two ends. */
export function spotsOf(
  roads: Roads,
  way: Way,
  from = way.moments[0]?.along ?? 0,
  to = way.moments.at(-1)?.along ?? 0,
): readonly Spot[] {
  const corners = way.steps.filter((_, i) => {
    const along = way.starts[i] ?? 0;
    return along > from && along < to;
  });
  return [
    pointOn(roads, way, from),
    ...corners.map((step) => roads.spot(roads.step(step).from)),
    pointOn(roads, way, to),
  ];
}

function written({ x, y }: Spot): string {
  return `${x.toFixed(1)} ${(-y).toFixed(1)}`;
}

/** What a map shows: its middle, how many dp a metre is, and how far it is turned, in radians. */
export interface View {
  readonly middle: Spot;
  readonly scale: number;
  readonly turn: number;
}

type Room = readonly [width: number, height: number];
/** The least that a map of a whole drive shows from side to side, in metres. Around a shorter drive it shows more streets. */
const leastAcross = 700;

/** The view that shows a whole drive in a room of some dp, with air around it and more above it. */
export function viewOf(
  spots: readonly Spot[],
  room: Room,
  air: { readonly top: number; readonly around: number },
): View {
  return fitted(spots, 0, room, air, room[0] / leastAcross);
}

/** Some spots as one line. */
export function lineThrough(spots: readonly Spot[]): string {
  return spots.map((spot, i) => `${i === 0 ? 'M' : 'L'}${written(spot)}`).join('');
}

/** The view that shows a part of the way, in which they come from below. */
export function viewOfPart(
  roads: Roads,
  way: Way,
  [from, to]: readonly [from: number, to: number],
  room: Room,
  air: number,
  /** The largest that a metre is, in dp. */
  most: number,
): View {
  const [one, other] = [pointOn(roads, way, from), pointOn(roads, way, from + 24)];
  const turn = Math.PI / 2 - Math.atan2(other.y - one.y, other.x - one.x);
  return fitted(spotsOf(roads, way, from, to), turn, room, { top: air, around: air }, most);
}

/** The largest view that has every spot in it. */
function fitted(
  spots: readonly Spot[],
  turn: number,
  [width, height]: Room,
  air: { readonly top: number; readonly around: number },
  most: number,
): View {
  const turned = spots.map((spot) => turnedBy(spot, turn));
  const [across, up] = [turned.map(({ x }) => x), turned.map(({ y }) => y)];
  const [left, right] = [Math.min(...across), Math.max(...across)];
  const [low, high] = [Math.min(...up), Math.max(...up)];
  const scale = Math.min(
    (width - 2 * air.around) / Math.max(right - left, 1),
    (height - air.around - air.top) / Math.max(high - low, 1),
    most,
  );
  const down = (air.top - air.around) / 2 / scale;
  const middle = { x: (left + right) / 2, y: (low + high) / 2 + down };
  return { middle: turnedBy(middle, -turn), scale, turn };
}

function turnedBy({ x, y }: Spot, turn: number): Spot {
  return {
    x: x * Math.cos(turn) - y * Math.sin(turn),
    y: x * Math.sin(turn) + y * Math.cos(turn),
  };
}

/** Where a spot on the ground is in the picture, in dp from its top left corner. */
export function placed({ middle, scale, turn }: View, [width, height]: Room, spot: Spot): Spot {
  const { x, y } = turnedBy({ x: spot.x - middle.x, y: spot.y - middle.y }, turn);
  return { x: width / 2 + x * scale, y: height / 2 - y * scale };
}

/** The same as a transform for the lines of a drawing. */
export function transformOf({ middle, scale, turn }: View, [width, height]: Room): string {
  const degrees = (-turn * 180) / Math.PI;
  return [
    `translate(${String(width / 2)} ${String(height / 2)})`,
    `scale(${String(scale)})`,
    `rotate(${String(degrees)})`,
    `translate(${String(-middle.x)} ${String(middle.y)})`,
  ].join(' ');
}
