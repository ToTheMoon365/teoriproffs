// What a take is made of (D-242): the places that the camera moves in, their pictures,
// and for each step of the lesson what one sees and where the camera looks.
import type { ImageSourcePropType } from 'react-native';

import type { Lamp } from './lampShapes';
import type { Pose } from './timeline';

/** A part of a place, x0 y0 x1 y1, from 0 to 1 from its top left corner. */
export type Frame = readonly [number, number, number, number];

/** A picture of a place, and which part of it the picture shows, when it is not the whole. */
export interface TakePicture {
  readonly source: ImageSourcePropType;
  readonly frame?: Frame;
}

/** A place that the camera moves in, with everything one sees there in one shape. */
export interface TakeSet {
  readonly pictures: Readonly<Record<string, TakePicture>>;
  /** The whole place, which lies under the others. */
  readonly base: string;
  /** Whether it is dark there, and the page with it. */
  readonly night: boolean;
}

/** A small round picture beside a line of words: a point of one of the pictures, and how close. */
export interface RoundPicture extends Pose {
  readonly set: string;
  readonly picture: string;
}

/** What one sees in a step. A step without a place has the whole page for its words. */
export interface Shot {
  readonly set?: string;
  readonly picture?: string;
  readonly pose?: Pose;
  readonly night?: boolean;
  /** Pictures that take turns while one reads, one for each row of the step. */
  readonly turns?: readonly string[];
  /** The colour of a lamp that the step is about. */
  readonly light?: string | undefined;
  /** The lamps whose names the step teaches, in the order of the names. */
  readonly lamps?: readonly Lamp[];
  /** The pictures of what the lesson says at its end, one for each point. */
  readonly rounds?: readonly RoundPicture[];
}

export interface Take {
  readonly sets: Readonly<Record<string, TakeSet>>;
  readonly shots: readonly Shot[];
}

/** Where the camera stands to have a part of a place on the whole of the stage. */
export const closeTo = ([x0, y0, x1, y1]: Frame, closer = 1.07): Pose => ({
  x: (x0 + x1) / 2,
  y: (y0 + y1) / 2,
  zoom: closer / (x1 - x0),
});
