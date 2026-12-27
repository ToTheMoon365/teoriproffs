// A traffic situation as a description. The content holds it, and the content
// build, the app and the drawing all work from it (ADR-013).

/** The four roads that meet in a crossing. The learner comes from the south, which is lowest in the picture. */
export const roads = ['south', 'east', 'north', 'west'] as const;
export type Road = (typeof roads)[number];

/** Who can meet in a crossing. A walker only goes over a road, where one walks over it. */
export const roadUserKinds = ['car', 'taxi', 'bus', 'truck', 'bike', 'walker'] as const;
export type RoadUserKind = (typeof roadUserKinds)[number];

/** The signs that decide who drives first, by their codes in Vägmärkesförordningen. */
export const prioritySigns = ['B1', 'B2', 'B4'] as const;
export type PrioritySign = (typeof prioritySigns)[number];
/** The sign that somebody has who takes part in a situation: the one before a driver, or that of the crossing over which one walks. */
export type OwnSign = PrioritySign | 'B3';

export const lights = ['day', 'dusk', 'night'] as const;
export type Light = (typeof lights)[number];

/** The colours of the cars that the learner meets when it drives. The texts call each one by its colour. */
export const colours = ['red', 'white', 'silver', 'dark', 'green', 'sand', 'brown'] as const;
export type Colour = (typeof colours)[number];

/**
 * The traffic that the learner meets when it drives:
 * - `none`: nobody comes in the ring before the learner has driven in;
 * - `leaving`: the first one turns out just before it reaches the learner;
 * - `row`: many come close behind each other, and then there is room;
 * - `busy`: a few come at a time, in all kinds of vehicles.
 */
export const traffics = ['none', 'leaving', 'row', 'busy'] as const;
export type TrafficKind = (typeof traffics)[number];

export const weathers = ['dry', 'rain', 'snow', 'fog'] as const;
export type Weather = (typeof weathers)[number];

/** The ID of the learner's own car in every situation, and the road that it comes from. */
export const learner = 'you';
export const learnersRoad: Road = 'south';

/**
 * Someone who comes to the place on one road and leaves it by another. Who goes `over` a road walks or
 * cycles from its side at the one to its side at the other, where the place has a crossing for that.
 */
export interface RoadUser {
  readonly id: string;
  readonly kind: RoadUserKind;
  readonly from: Road;
  readonly to: Road;
  /** Whether it drives in the ring of a roundabout already, and does not wait at its line. */
  readonly inRing?: boolean | undefined;
  readonly over?: Road | undefined;
}

/** The sign at the crossing on each road that has one. */
export type Signs = Readonly<Partial<Record<Road, PrioritySign>>>;

/** A crossing of two roads. */
export interface Place {
  readonly kind?: 'crossing' | undefined;
  readonly signs: Signs;
  /** How many quarters the houses and gardens round it are turned, so that the same crossing looks like another one. */
  readonly turned: number;
  /** The roads that have a crossing for those who walk, and those that have one for those who cycle beside it. */
  readonly walks?: readonly Road[] | undefined;
  readonly cycles?: readonly Road[] | undefined;
}

/** A roundabout with one lane where four roads meet. */
export interface RoundaboutPlace {
  readonly kind: 'roundabout';
  /** How many quarters the houses and gardens round it are turned. */
  readonly turned: number;
}

/** The long roads. */
export const longRoads = ['motorway', 'countryRoad'] as const;

/** A long road with lanes, on which the learner drives. Every situation has its own stretch of it. */
export interface RoadPlace {
  readonly kind: (typeof longRoads)[number];
}

/** Where a situation can be. */
export type AnyPlace = Place | RoundaboutPlace | RoadPlace;

/** Whether a place is a roundabout. */
export const isRoundabout = (place: AnyPlace): place is RoundaboutPlace =>
  place.kind === 'roundabout';
/** Whether a place is a long road. */
export const isLongRoad = (place: AnyPlace): place is RoadPlace =>
  longRoads.some((kind) => kind === place.kind);

/** Everything that a scene is built from. */
export interface Scene<Where = Place> {
  readonly place: Where;
  readonly light: Light;
  readonly weather: Weather;
  readonly roadUsers: readonly RoadUser[];
}

/** Which way each road leads out of the crossing, in radians from the east and against the clock. */
export const outwards: Readonly<Record<Road, number>> = {
  south: -Math.PI / 2,
  east: 0,
  north: Math.PI / 2,
  west: Math.PI,
};

export type Turn = 'left' | 'straight' | 'right';

/** How many quarters against the clock it is from one road to another: 1 is to the right of who comes in on the first. */
export function quarters(from: Road, to: Road): number {
  return (roads.indexOf(to) - roads.indexOf(from) + 4) % 4;
}

/** The roads out of a roundabout in the order in which they come for who drives in from a road, which is the last of them. */
export function exitsFrom(from: Road): Road[] {
  const own = roads.indexOf(from) + 1;
  return [...roads.slice(own), ...roads.slice(0, own)];
}

/** Which way someone turns in the crossing. */
export function turnOf({ from, to }: Pick<RoadUser, 'from' | 'to'>): Turn {
  const way = quarters(from, to);
  return way === 1 ? 'right' : way === 3 ? 'left' : 'straight';
}
