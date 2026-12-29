// What the picture of a lesson is made of (D-242): the places that the camera moves in,
// their pictures, and for each scene of the lesson what one sees as one reads on.
import type { ImageSourcePropType } from 'react-native';

import type { Lamp } from './lampShapes';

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

/** What one sees at one point of the text. */
export interface Shot {
  readonly set: string;
  readonly picture: string;
  /** The part of the place that must be in sight. The camera comes as close as that allows. */
  readonly sees: Frame;
}

/** What one sees through a scene of the lesson. */
export interface SceneShots {
  /** Before its first step. The picture of the cover has one more for the title of the part, and one for the words under it. */
  readonly opens: readonly [Shot, ...Shot[]];
  /** At each of its steps, and at each row of a step that has a picture for each of them. */
  readonly steps: readonly (Shot & { readonly rows?: readonly Shot[] })[];
}

export interface Take {
  readonly sets: Readonly<Record<string, TakeSet>>;
  /** By the slug of the scene in the lesson. The picture of the first part's scene is also that of the cover. */
  readonly scenes: Readonly<Record<string, SceneShots>>;
  /** The lamps that the rows after a scene explain, in their order. */
  readonly lamps: Readonly<Record<string, readonly Lamp[]>>;
}
