// A recorded drive as the web part of the map gets it (EP-024): lines in degrees
// for the map of the page, and the way in metres for the film.
import type { Ground, Signal } from '@teoriproffs/simulator/route';

import type { FilmWay } from '../../film/way';
import type { Picture } from '../signs';

/** A place on the earth in degrees, the east first, as the map's library wants it. */
export type Degrees = [east: number, north: number];

export interface Track extends Asphalt {
  /** Which drive it is, and in short what the two in the car have said of it. The web part gets a new copy of all its properties each time, and tells by these whether it has to draw the way again. */
  readonly of: string;
  readonly said: string;
  /** The way in the parts that the page counts, over them where they drove too fast, and under them the drives before. */
  readonly lines: readonly {
    readonly ground: Ground | 'over' | 'before';
    readonly points: readonly Degrees[];
  }[];
  /** The ways that they drove, in metres, and where on the earth those begin: the place, and how many degrees a metre is. */
  readonly ways: readonly FilmWay[];
  readonly earth: { readonly at: Degrees; readonly metre: Degrees };
  /** Where the car shows its turn signal, and to which side. */
  readonly signals: readonly Signal[];
  /** What kind of road each part of a way is, and after them where it was too fast. */
  readonly inks: readonly {
    readonly way: number;
    readonly from: number;
    readonly to: number;
    readonly ground: Ground | 'over';
  }[];
}

/** What the map shows from near by with its lanes. */
export interface Asphalt {
  readonly lanes: readonly LaneRoad[];
  readonly rings: readonly RingRoad[];
  readonly slips: readonly SlipRoad[];
}

/** A piece of road on which the map shows the lanes from near by, because the car went over from one to another there. */
export interface LaneRoad {
  /** Which way it is on, and where it begins and ends there, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly to: number;
  /** How many lanes there are, and how many halves of one lie to the right of the line of the road. */
  readonly count: number;
  readonly halves: number;
  /** From where to where on the way the car went over, in metres. */
  readonly changes: readonly { readonly from: number; readonly to: number }[];
}

/** A road as wide as it is: how far to the right of its line its right edge lies, in metres, and how many lanes lie beside each other. */
export interface RoadPiece {
  readonly from: number;
  readonly to: number;
  readonly edge: number;
  readonly wide: number;
  readonly count: number;
}

/** A roundabout that the car drove through, which the map shows from near by with its lanes. */
export interface RingRoad {
  /** Which way it is on, from where to where on that one sees it, and where the roundabout itself begins and ends there, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly to: number;
  readonly begins: number;
  readonly ends: number;
  /** Its middle, how far away from that its line is, and the line itself, metre by metre around to where it began: the metres east and north of each place. */
  readonly middle: readonly [x: number, y: number];
  readonly radius: number;
  readonly line: readonly number[];
  /** How many lanes there are around it, or 0 where the map does not say, and how wide they are together. */
  readonly lanes: number;
  readonly wide: number;
  /** Where only its inner lane leads around, from where to where along its line, in metres. */
  readonly narrow: readonly (readonly [from: number, to: number])[];
  /** The road that the car came on and left on, in pieces with the same lanes. */
  readonly own: readonly RoadPiece[];
  /** The other roads that meet it, from it and outwards. */
  readonly arms: readonly (Omit<RoadPiece, 'from' | 'to'> & {
    readonly line: readonly number[];
    readonly leaves: boolean;
    readonly comes: boolean;
  })[];
}

/** A slip road and the great road that it meets, which the map shows from near by with the lanes. */
export interface SlipRoad {
  /** Which way it is on, from where to where on that one sees it, and where the two roads meet, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly to: number;
  readonly along: number;
  /** Whether the car comes on to the great road there, and does not leave it. */
  readonly joins: boolean;
  /** The great road, also where the car was not on it: the metres east and north of each corner of its line, how far along the way that begins, and its pieces with the same lanes. */
  readonly line: readonly number[];
  readonly begins: number;
  readonly own: readonly RoadPiece[];
  /** The slip road and the lane beside the great road, as one road from place to place on the way. */
  readonly lane: readonly LanePlace[];
  /** Whether the lane goes on with the great road past what one sees. */
  readonly goesOn: boolean;
  /** From where to where on the way the car goes over between the lane and the road, or nothing where it stays in the lane. */
  readonly over: { readonly from: number; readonly to: number } | undefined;
  /** How far to the right of the line of the great road the middle of its lanes and the one beside them lies, in metres. */
  readonly middle: number;
}

/** A place on a slip road, or on the lane beside the great road: how far along the way it is, how far to the right of the line of that its right edge lies and how wide it is, in metres, and whether one may drive over the line at its left, from 0 to 1. */
export type LanePlace = readonly [along: number, edge: number, wide: number, open: 0 | 1];

/** A place that the drive met, with the sign that stands there. */
export interface TrackStop {
  readonly id: number;
  readonly picture: Picture;
  /** How much the sign tells. Where two have no room, the lower number stays. */
  readonly rank: number;
  /** Whether there is something to practise, whether the film tells of it, and whether it goes calmly past. */
  readonly practise: boolean;
  readonly tells: boolean;
  readonly calm: boolean;
  /** Where it is: on which way, how far along it in metres, and on the earth. */
  readonly way: number;
  readonly along: number;
  readonly at: Degrees;
}

/** Where the car is, and what it does there. */
export interface Seat {
  readonly at: Degrees;
  /** Which way it looks, in degrees with the clock from the north. */
  readonly bearing: number;
  /** How far it has come on its way, in metres. */
  readonly along: number;
  /** How much its front wheels steer, in radians to the left. */
  readonly steer: number;
  readonly brakes: boolean;
  /** The side whose turn signal shines now. */
  readonly signals: Signal['side'] | undefined;
}
