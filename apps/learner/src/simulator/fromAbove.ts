// Where the camera stands that sees a place from above. The world draws with it,
// and the app draws the lines of the roads with it while the world is built
// (SWR-APP-375), so that the scene comes exactly where its lines stood.
import {
  clamp,
  crossingOf,
  edgesOf,
  isLongRoad,
  isRoundabout,
  laneAt,
  learnersRoad,
  motorway,
  roundaboutOf,
  startIn,
  startOf,
  stretchesOf,
  type AnyPlace,
  type LongRoad,
  type Point,
  type Track,
} from '@teoriproffs/simulator';

import { isOnRoad, type RideTask } from './ride';

/** A place in the world in metres: to the east, to the north and up. */
export type Place = readonly [x: number, y: number, z: number];

/** What the view from above shows of the world: where its middle is, and how far it reaches from there, in metres. */
export interface Part {
  readonly middle: readonly [x: number, y: number];
  readonly reach: number;
  /**
   * On a long road: how far along it the middle is, in metres, and which way goes
   * up in the picture, in radians from the north and against the clock
   * (SWR-APP-449). In every other place it is the north.
   */
  readonly road?: { readonly s: number; readonly turn: number };
}

/** How far the view reaches from the middle of a crossing, of a roundabout, and of what it shows of a long road, in metres. */
const reaches = { crossing: 17, roundabout: 20.5, road: 20 };

/**
 * How steeply the camera looks down, in radians, and how far to the left it
 * stands for each metre. Along a road one sees farther ahead, and straight on.
 */
const looks = { place: { tilt: 0.88, aside: 0.17 }, road: { tilt: 0.78, aside: 0 } };
/** How wide the camera sees, in degrees from the top to the bottom. */
export const fieldAbove = 44;

/** How much of the picture has to hold the scene, over the sheet that covers the rest. */
const least = 0.3;

/** How much wider the camera sees when a sheet covers a share of the picture from below. */
export const zoomFor = (covered: number): number => 1 / Math.max(1 - covered, least);

/** The whole of a place, or a stretch of a long road like any other. */
export const wholeOf = (place: AnyPlace): Part =>
  isLongRoad(place)
    ? partOnRoad(motorway(), 1000, 0)
    : { middle: [0, 0], reach: isRoundabout(place) ? reaches.roundabout : reaches.crossing };

/** How much of the picture the pedal and the arrows cover from below, while the learner drives. */
export const underControls = 0.13;
/** How near the sides and the top of the picture the car and what it comes to may be, as shares of how far it reaches. */
const room = [0.55, 0.8] as const;

/**
 * What the view from above shows in a drive (SWR-APP-437): the car and where it
 * is in two and a half seconds, and as much of the roundabout as there is room for.
 */
export function partOfDrive(way: Track, at: number, speed: number): Part {
  const reach = reaches.roundabout;
  const car = way.at(at);
  const next = way.at(at + clamp(speed * 2.5, 13, 24));
  const along = (one: number, other: number, most: number): number => {
    const [from, to] = [Math.min(one, other), Math.max(one, other)];
    return to - from > 2 * most ? (from + to) / 2 : clamp(0, to - most, from + most);
  };
  return {
    middle: [along(car.x, next.x, reach * room[0]), along(car.y, next.y, reach * room[1])],
    reach,
  };
}

/** How far ahead of the car the middle of the picture is on a long road, and how far to the left of the right lane, in metres. */
const onRoad = { ahead: 13, left: 2.2 };

/**
 * What it shows in a drive along a road (SWR-APP-449): the road goes up in the
 * picture, with the car low in it, so that one sees far ahead and also who is
 * just behind. The picture follows the road and not the car, so that one sees
 * the car itself go from one lane to the other.
 *
 * @param s Where the car is along the line of the road, in metres.
 * @param d How far to the left of it the car is. On a slip road the picture is there, and comes softly to the motorway.
 */
export function partOnRoad({ line }: Pick<LongRoad, 'line'>, s: number, d: number): Part {
  const out = Math.min(0, d + onRoad.ahead * 0.02 + 3.65);
  const middle = s + onRoad.ahead;
  const { x, y, angle } = line.at(middle, onRoad.left + out);
  return {
    middle: [x, y],
    reach: reaches.road,
    road: { s: middle, turn: angle - Math.PI / 2 },
  };
}

/** What it shows when a drive begins there. */
export function partAtStart(where: RideTask): Part {
  if (isOnRoad(where)) {
    const road = motorway();
    const { lane, s } = startIn(where.event);
    return partOnRoad(road, s, laneAt(road, lane, s)?.middle(s) ?? 0);
  }
  const { route, at, speed } = startOf(roundaboutOf({ turned: 0 }), learnersRoad);
  return partOfDrive(route.way, at, speed);
}

/** Where the camera stands from the middle of what it shows, for a picture of a shape (its width by its height) of which a sheet covers a share. */
export function eyeAbove(
  shape: number,
  covered: number,
  { reach, road }: Pick<Part, 'reach' | 'road'>,
): Place {
  const half = Math.atan(
    Math.tan((fieldAbove * Math.PI) / 360) * Math.min(1, shape / (1 - covered)),
  );
  const far = (reach / Math.tan(half)) * 0.93;
  const { tilt, aside } = road === undefined ? looks.place : looks.road;
  const [x, y] = [-aside * far * Math.cos(tilt), -far * Math.cos(tilt)];
  const turn = road?.turn ?? 0;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [x * cos - y * sin, x * sin + y * cos, far * Math.sin(tilt)];
}

const minus = (a: Place, b: Place): Place => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Place, b: Place): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Place, b: Place): Place => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Place): Place => {
  const long = Math.hypot(...a);
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** Gives where a place stands in a picture from above, in dp from its top left corner. */
export function projectionAbove(
  wide: number,
  high: number,
  covered: number,
  part: Part,
): (place: Place) => [x: number, y: number] {
  const { middle } = part;
  const from = eyeAbove(wide / high, covered, part);
  const eye: Place = [middle[0] + from[0], middle[1] + from[1], from[2]];
  const ahead = unit([-from[0], -from[1], -from[2]]);
  const right = unit(cross(ahead, [0, 0, 1]));
  const up = cross(right, ahead);
  const scale = high / 2 / (Math.tan((fieldAbove * Math.PI) / 360) * zoomFor(covered));
  return (place) => {
    const away = minus(place, eye);
    const deep = dot(away, ahead);
    return [
      wide / 2 + (dot(away, right) / deep) * scale,
      // The middle of the scene stands in the middle of what the sheet leaves.
      high / 2 - (dot(away, up) / deep) * scale - (covered * high) / 2,
    ];
  };
}

/** A line on the screen, and how long it is. */
export interface DrawnRoad {
  readonly path: string;
  readonly long: number;
}

/** Where the asphalt ends, in metres. Every crossing has the same roads, and only the signs differ, and so has every roundabout. */
const edges: Partial<Record<'crossing' | 'roundabout', ReturnType<typeof edgesOf>>> = {};

/** How much of a long road is drawn, from behind what the picture shows to ahead of it, and how far it is between two points, in metres. */
const drawn = { behind: 40, ahead: 150, step: 5 };

/** The edges of the asphalt of a long road, round a place along it. */
function edgesAlong(road: LongRoad, middle: number): Point[][] {
  const { line } = road;
  const [from, to] = [middle - drawn.behind, middle + drawn.ahead];
  return stretchesOf(road).flatMap((strips) =>
    strips.flatMap((strip) => {
      const [start, end] = [Math.max(strip.from, from), Math.min(strip.to, to)];
      if (end - start < 1) return [];
      const count = Math.ceil((end - start) / drawn.step);
      return [strip.right, strip.left].map((edge) =>
        Array.from({ length: count + 1 }, (_, index): Point => {
          const s = start + ((end - start) * index) / count;
          const at = line.at(s, edge(s));
          return [at.x, at.y];
        }),
      );
    }),
  );
}

/** Where the roads end in what a picture shows of a place. */
function edgesIn(place: AnyPlace, { road }: Part): readonly (readonly Point[])[] {
  if (isLongRoad(place)) return edgesAlong(motorway(), road?.s ?? 0);
  if (isRoundabout(place)) {
    return (edges.roundabout ??= edgesOf(roundaboutOf({ turned: 0 }), { square: 0.8 }));
  }
  return (edges.crossing ??= edgesOf(crossingOf({ signs: {}, turned: 0 }), { square: 0.8 }));
}

/** The lines of the roads of a place, in a picture from above of which a sheet covers a share (SWR-APP-375). */
export function linesOfRoads(
  wide: number,
  high: number,
  covered: number,
  place: AnyPlace,
  part = wholeOf(place),
): DrawnRoad[] {
  const project = projectionAbove(wide, high, covered, part);
  return edgesIn(place, part).map((line) => {
    const points = line.map(([x, y]) => project([x, y, 0.12]));
    const long = points.reduce((sum, [x, y], index) => {
      const from = points[index - 1];
      return from === undefined ? sum : sum + Math.hypot(x - from[0], y - from[1]);
    }, 0);
    const path = points
      .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
      .join('');
    return { path, long };
  });
}
