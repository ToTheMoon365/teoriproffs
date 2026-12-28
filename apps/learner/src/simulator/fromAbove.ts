// Where the camera stands that sees a place from above. The world draws with it,
// and the app draws the lines of the roads with it while the world is built
// (SWR-APP-375), so that the scene comes exactly where its lines stood.
import {
  beginsAt,
  clamp,
  cornerOf,
  cornerRadius,
  countryRoad,
  crossingOf,
  edgesOf,
  introductionTo,
  isAboutCountryRoad,
  isInCrossing,
  isLongRoad,
  isRoundabout,
  laneAt,
  learnersRoad,
  longRoadOf,
  mix,
  motorway,
  roadAt,
  roundaboutOf,
  smooth,
  startIn,
  startOf,
  stretchesOf,
  type AnyPlace,
  type CrossingIntroduction,
  type Introduction,
  type LongRoad,
  type Point,
  type RoadIntroduction,
  type SideRoad,
  type RoadUser,
  type Track,
} from '@teoriproffs/simulator';

import { isOnRoad, type RideTask, type RoadTask } from './ride';

/** A place in the world in metres: to the east, to the north and up. */
export type Place = readonly [x: number, y: number, z: number];

/** What the view from above shows of the world: where its middle is, and how far it reaches from there, in metres. */
export interface Part {
  readonly middle: readonly [x: number, y: number];
  readonly reach: number;
  /**
   * On a long road: how far along it the middle is, in metres, and which way goes
   * up in the picture, in radians from the north and against the clock
   * (SWR-APP-449). In every other place it is the north. `lean` is how far the
   * camera leans forward, from 0 to 1.
   */
  readonly road?: { readonly s: number; readonly turn: number; readonly lean?: number };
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
    ? partOnRoad(roadAt(place), 1000, 0)
    : { middle: [0, 0], reach: isRoundabout(place) ? reaches.roundabout : reaches.crossing };

/**
 * How far its middle goes towards a road that somebody walks or cycles over, in metres. To the right of it
 * are the buttons. When nobody but the learner drives, it shows less, and one sees them better.
 */
const towards = { east: 7.5, west: 5, closer: 14.2 };

/**
 * What it shows while the learner says who is first: the whole of the place, so that those who go over
 * a road at the side of it stand in the picture on a phone too (SWR-APP-485).
 */
export function partOfOrder({
  place,
  roadUsers = [],
}: {
  readonly place: AnyPlace;
  readonly roadUsers?: readonly Pick<RoadUser, 'over' | 'from'>[];
}): Part {
  const [east, west] = (['east', 'west'] as const).map((road) =>
    roadUsers.some(({ over }) => over === road) ? towards[road] : 0,
  ) as [number, number];
  const { reach } = wholeOf(place);
  const alone = roadUsers.every(({ from, over }) => over !== undefined || from === learnersRoad);
  return {
    middle: [east - west, 0],
    reach: alone && east + west > 0 ? towards.closer : reach,
  };
}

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
 * The faster the car goes, the more the camera leans forward, so that one sees
 * in time what one has to slow down for. Then it looks down so steeply, in
 * radians, and the middle of the picture is so far ahead that the car stays
 * where it is in it, in metres.
 */
const leaning = { tilt: 0.5, ahead: 17.6 };
/**
 * Where the middle of the picture is when the car has turned off to a side road:
 * so far ahead along the road and so far beyond the car, in metres. It goes over
 * there while the car is between so many metres to the left of its lane.
 */
const offRoad = { ahead: 3, beyond: 5, from: [4.6, 14] } as const;
/** Between which speeds it leans forward, in metres a second, and how far ahead one sees when it does not and when it does, in metres. */
const leansBy = { speeds: [3, 12], sees: [54, 106] } as const;

/** How far the camera leans forward to see what comes at a speed in metres a second, and somebody or something that is so many metres ahead. */
export const leanFor = (speed: number, ahead = 0): number =>
  Math.max(
    smooth(...leansBy.speeds, speed),
    clamp((ahead - leansBy.sees[0]) / (leansBy.sees[1] - leansBy.sees[0]), 0, 1),
  );

/**
 * What it shows in a drive along a road (SWR-APP-449): the road goes up in the
 * picture, with the car low in it, so that one sees far ahead and also who is
 * just behind. The picture follows the road and not the car, so that one sees
 * the car itself go from one lane to the other. Only when the car turns off to a
 * side road the picture goes with it.
 *
 * @param s Where the car is along the line of the road, in metres.
 * @param d How far to the left of it the car is. On a slip road the picture is there, and comes softly to the motorway.
 * @param lean How far the camera leans forward, from 0 to 1 (leanFor).
 */
export function partOnRoad({ line }: Pick<LongRoad, 'line'>, s: number, d: number, lean = 0): Part {
  const out = Math.min(0, d + onRoad.ahead * 0.02 + 3.65);
  const off = smooth(...offRoad.from, d);
  const middle = s + mix(mix(onRoad.ahead, leaning.ahead, lean), offRoad.ahead, off);
  const { x, y, angle } = line.at(middle, mix(onRoad.left + out, d + offRoad.beyond, off));
  return {
    middle: [x, y],
    reach: reaches.road,
    road: { s: middle, turn: angle - Math.PI / 2, lean: lean * (1 - off) },
  };
}

/** Where the car stands in the lane in which a drive on a road begins: along its line and to the left of it, in metres. */
function placeOnRoad({ event }: RoadTask, from?: number): readonly [s: number, d: number] {
  const { lane, s: start } = startIn(event);
  const s = from ?? start;
  return [s, laneAt(longRoadOf(event), lane, s)?.middle(s) ?? 0];
}

/** How far the camera leans forward when a drive on a road begins. */
const leansAtStart = ({ event }: RoadTask): number => leanFor(startIn(event).kmh / 3.6);

/** What it shows when a drive begins there. */
export function partAtStart(where: RideTask): Part {
  if (isOnRoad(where)) {
    return partOnRoad(longRoadOf(where.event), ...placeOnRoad(where), leansAtStart(where));
  }
  const { route, at, speed } = startOf(roundaboutOf({ turned: 0 }), learnersRoad);
  return partOfDrive(route.way, at, speed);
}

/** The film of an introduction begins with more of the place: how much farther it reaches, and on a road how far back its middle is, and to the right, in metres. */
const wide: Readonly<
  Record<
    RoadIntroduction,
    { readonly reach: number; readonly back: number; readonly right?: number }
  >
> = {
  // The gap is on the motorway, far to the left of the slip road at first.
  joinMotorway: { reach: 2.6, back: 10, right: -33 },
  leaveMotorway: { reach: 1.6, back: -10 },
  // The lorry is far ahead, and has to be in the picture with its name.
  passSlower: { reach: 1.95, back: -32 },
  // Who comes fast from behind is in the picture from the start.
  changeLanes: { reach: 1.75, back: 46 },
  // Who comes on the slip road is far to the right at first.
  letIn: { reach: 2, back: 0, right: 20 },
  keepDistance: { reach: 1.3, back: -6 },
  // The sign that the film begins with is ahead.
  slowForBend: { reach: 1.4, back: -14 },
  intoVillage: { reach: 1.4, back: -30 },
  stopForTrain: { reach: 1.4, back: -14 },
  lookForTrain: { reach: 1.4, back: -14 },
  brakeForDeer: { reach: 1.4, back: -30 },
  passTractor: { reach: 1.4, back: -20 },
  passCyclist: { reach: 1.4, back: -20 },
  passCar: { reach: 1.4, back: -20 },
  // Whoever wants past is behind the car.
  letPast: { reach: 1.4, back: 24 },
  turnOffLeft: { reach: 1.4, back: -10 },
  // The queue behind the car is in the picture too.
  driveOnWithQueue: { reach: 1.8, back: 26 },
};
/**
 * In a roundabout and in a crossing it reaches so much farther, and has its middle so far towards the
 * learner's road, in metres. All through a film it can be so far towards the road to the left.
 */
const wideRing = { reach: 1.4, near: 10 };
const wideCrossing: Readonly<
  Record<
    CrossingIntroduction,
    { readonly reach: number; readonly near: number; readonly left?: number }
  >
> = {
  yieldToRight: { reach: 1.65, near: 26 },
  giveWay: { reach: 1.65, near: 26 },
  stopAtLine: { reach: 1.65, near: 26 },
  // The learner's car comes from farther away, so that there is time to look round before the crossing.
  onMainRoad: { reach: 2.3, near: 50 },
  // One sees who walks over the road into which the car turns.
  turnLeft: { reach: 2.3, near: 50, left: 4.5 },
  turnRight: { reach: 2.3, near: 50 },
  letWalk: { reach: 2.3, near: 50 },
};

/**
 * What it shows in the film of an introduction on a road (SWR-APP-462).
 *
 * @param share How much of the wide picture is left, from 1 when it begins to 0 when it shows what a drive does.
 * @param lean How far the camera leans forward, from 0 to 1 (leanFor).
 */
export function partOfFilm(
  shows: RoadIntroduction,
  [s, d]: readonly [s: number, d: number],
  share: number,
  lean = 0,
): Part {
  const { reach, back, right = 0 } = wide[shows];
  const road = isAboutCountryRoad(shows) ? countryRoad() : motorway();
  const part = partOnRoad(road, s - back * share, d - right * share, lean);
  return { ...part, reach: part.reach * mix(1, reach, share) };
}

/** The same in a roundabout, which one sees the whole of when the film begins. */
export function partOfRingFilm(way: Track, at: number, speed: number, share: number): Part {
  const { middle, reach } = partOfDrive(way, at, speed);
  return {
    middle: [mix(middle[0], 0, share), mix(middle[1], -wideRing.near, share)],
    reach: reach * mix(1, wideRing.reach, share),
  };
}

/** The same in a crossing, which one sees the whole of then. */
export function partOfCrossingFilm(shows: CrossingIntroduction, share: number): Part {
  const { reach, near, left = 0 } = wideCrossing[shows];
  return { middle: [-left, -near * share], reach: reaches.crossing * mix(1, reach, share) };
}

/**
 * What it shows when the film of an introduction begins.
 *
 * @param where What the learner is about to drive, or undefined when they give an order in a crossing.
 */
export function partInFilm(introduction: Introduction, where: RideTask | undefined): Part {
  if (isInCrossing(introduction)) return partOfCrossingFilm(introduction, 1);
  if (where === undefined || !isOnRoad(where)) {
    const { route, at, speed } = startOf(roundaboutOf({ turned: 0 }), learnersRoad);
    return partOfRingFilm(route.way, at, speed, 1);
  }
  const shows = introductionTo(where.event);
  if (shows === undefined) return partAtStart(where);
  const [s, d] = placeOnRoad(where, beginsAt(shows));
  return partOfFilm(shows, [s, d], 1, leansAtStart(where));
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
  const { tilt: steep, aside } = road === undefined ? looks.place : looks.road;
  const tilt = mix(steep, leaning.tilt, road?.lean ?? 0);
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

/** What a picture from above makes of a place: how far it is from the camera into the picture, in metres, and where it stands in it. */
interface Projection {
  readonly deep: (place: Place) => number;
  readonly project: (place: Place) => [x: number, y: number];
}

function cameraAbove(wide: number, high: number, covered: number, part: Part): Projection {
  const { middle } = part;
  const from = eyeAbove(wide / high, covered, part);
  const eye: Place = [middle[0] + from[0], middle[1] + from[1], from[2]];
  const ahead = unit([-from[0], -from[1], -from[2]]);
  const right = unit(cross(ahead, [0, 0, 1]));
  const up = cross(right, ahead);
  const scale = high / 2 / (Math.tan((fieldAbove * Math.PI) / 360) * zoomFor(covered));
  const deep = (place: Place): number => dot(minus(place, eye), ahead);
  return {
    deep,
    project: (place) => {
      const away = minus(place, eye);
      const far = deep(place);
      return [
        wide / 2 + (dot(away, right) / far) * scale,
        // The middle of the scene stands in the middle of what the sheet leaves.
        high / 2 - (dot(away, up) / far) * scale - (covered * high) / 2,
      ];
    },
  };
}

/** Gives where a place stands in a picture from above, in dp from its top left corner. */
export const projectionAbove = (
  ...picture: Parameters<typeof cameraAbove>
): Projection['project'] => cameraAbove(...picture).project;

/** A line on the screen, and how long it is. */
export interface DrawnRoad {
  readonly path: string;
  readonly long: number;
}

/** Where the asphalt ends, in metres. Every crossing has the same roads, and only the signs differ, and so has every roundabout. */
const edges: Partial<Record<'crossing' | 'roundabout', ReturnType<typeof edgesOf>>> = {};

/** How the edges of a crossing and of a roundabout are looked for, and how far they go on straight out from there, in metres. */
const looked = { square: 0.8, beyond: 55 };
/** How much of a long road is drawn, from behind what the picture shows to ahead of it, also when the camera leans forward, and how far it is between two points, in metres. */
const drawn = { behind: 62, ahead: 150, leaning: 330, step: 5 };
/** What is nearer to the camera than this, or behind it, is not in the picture, in metres. */
const nearest = 6;
/** How far outside the picture its lines end, in dp, so that they come in from its edge and nobody sees where they begin. */
const outside = 8;
/** How high over the land the edge of the asphalt lies, in metres. */
const kerb = 0.12;

/**
 * The edge of a side road before it or after it, from the road round the corner
 * and out: how far along the road each point is, and how far out from it.
 */
const edgeOut = (one: SideRoad, way: 1 | -1): Point[] => [
  ...cornerOf(one).map(([beside, out]): Point => [one.at + way * beside, out]),
  [one.at + way * one.half, one.long],
];

/** The edges of the asphalt of a long road, round a place along it. At a side road an edge goes round the corner and out. */
function edgesAlong(road: LongRoad, { s: middle, lean = 0 }: NonNullable<Part['road']>): Point[][] {
  const { line, sideRoads = [] } = road;
  const [from, to] = [middle - drawn.behind, middle + mix(drawn.ahead, drawn.leaning, lean)];
  return stretchesOf(road).flatMap((strips) =>
    strips.flatMap((strip) => {
      const [start, end] = [Math.max(strip.from, from), Math.min(strip.to, to)];
      if (end - start < 1) return [];
      return (['right', 'left'] as const).flatMap((side) => {
        const edge = strip[side];
        const place = ([s, out]: Point): Point => {
          const { x, y } = line.at(s, edge(s) + (side === 'left' ? out : -out));
          return [x, y];
        };
        const wide = (one: SideRoad): number => one.half + cornerRadius;
        const opens = sideRoads
          .filter((one) => one.side === side && one.at > start && one.at < end)
          .sort((one, other) => one.at - other.at);
        // From one side road to the next: out of the one, along the road, and out by the other.
        return [undefined, ...opens].map((before, index) => {
          const next = opens[index];
          const first = before === undefined ? start : before.at + wide(before);
          const last = next === undefined ? end : next.at - wide(next);
          const count = Math.max(1, Math.ceil((last - first) / drawn.step));
          const along = Array.from({ length: count + 1 }, (_, step): Point => [
            first + ((last - first) * step) / count,
            0,
          ]);
          return [
            ...(before === undefined ? [] : edgeOut(before, 1).reverse()),
            ...along,
            ...(next === undefined ? [] : edgeOut(next, -1)),
          ].map(place);
        });
      });
    }),
  );
}

/** Where the roads end in what a picture shows of a place. */
function edgesIn(place: AnyPlace, { road }: Part): readonly (readonly Point[])[] {
  if (isLongRoad(place)) return edgesAlong(roadAt(place), road ?? { s: 0, turn: 0 });
  if (isRoundabout(place)) {
    return (edges.roundabout ??= edgesOf(roundaboutOf({ turned: 0 }), looked));
  }
  return (edges.crossing ??= edgesOf(crossingOf({ signs: {}, turned: 0 }), looked));
}

/**
 * The pieces of a line where all of some measures are above zero. A measure
 * goes evenly from one point of the line to the next. A line that comes back to
 * its start has no end there.
 */
function piecesWithin<Where extends readonly number[]>(
  line: readonly Where[],
  measures: readonly ((point: Where) => number)[],
): Where[][] {
  const pieces: Where[][] = [];
  let piece: Where[] = [];
  line.forEach((to, index) => {
    const from = line[index - 1];
    if (from === undefined) return;
    let [enters, leaves] = [0, 1];
    for (const measure of measures) {
      const [before, after] = [measure(from), measure(to)];
      if (before < 0 && after < 0) leaves = -1;
      else if (before < 0) enters = Math.max(enters, before / (before - after));
      else if (after < 0) leaves = Math.min(leaves, before / (before - after));
    }
    const at = (part: number): Where =>
      from.map((value, axis) => mix(value, to[axis] ?? value, part)) as readonly number[] as Where;
    if (enters > 0 || leaves < 0) piece = [];
    if (enters >= leaves) return;
    if (piece.length === 0) {
      piece.push(enters > 0 ? at(enters) : from);
      pieces.push(piece);
    }
    piece.push(leaves < 1 ? at(leaves) : to);
    if (leaves < 1) piece = [];
  });
  const [start, end] = [line[0], line.at(-1)];
  const closed = start?.every((value, axis) => value === end?.[axis]) === true;
  const [first = [], last = []] = [pieces[0], pieces.at(-1)];
  if (!closed || first === last || first[0] !== start || last.at(-1) !== end) return pieces;
  return [[...last, ...first.slice(1)], ...pieces.slice(1, -1)];
}

/**
 * The lines of the roads of a place, in a picture from above of which a sheet
 * covers a share (SWR-APP-375), the longest first. They come in from the edges
 * of the picture and go out of it, as the roads do.
 */
export function linesOfRoads(
  wide: number,
  high: number,
  covered: number,
  place: AnyPlace,
  part = wholeOf(place),
): DrawnRoad[] {
  const { deep, project } = cameraAbove(wide, high, covered, part);
  const inPicture = [
    ([x]: readonly [number, number]) => x + outside,
    ([x]: readonly [number, number]) => wide + outside - x,
    ([, y]: readonly [number, number]) => y + outside,
    ([, y]: readonly [number, number]) => high + outside - y,
  ];
  return edgesIn(place, part)
    .flatMap((line) =>
      piecesWithin(
        line.map(([x, y]): Place => [x, y, kerb]),
        [(point) => deep(point) - nearest],
      ),
    )
    .flatMap((line) => piecesWithin(line.map(project), inPicture))
    .map((points) => {
      const long = points.reduce((sum, [x, y], index) => {
        const from = points[index - 1];
        return from === undefined ? sum : sum + Math.hypot(x - from[0], y - from[1]);
      }, 0);
      const path = points
        .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
        .join('');
      return { path, long };
    })
    .sort((one, other) => other.long - one.long);
}
