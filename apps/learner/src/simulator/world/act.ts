// What happens in the place of a scene. The stage draws the place, the light
// and the camera, and asks here who takes part, where everyone is and what
// stands over them: the order that the learner gives (order.ts), or a drive
// with a teacher beside (drive.ts and road-drive.ts).
import type {
  Colour,
  Figure,
  Form,
  Moment,
  Size,
  Track,
  WalkerLooks,
  WalkerNow,
} from '@teoriproffs/simulator';
import type * as THREE from 'three';

import type { Part } from '../fromAbove';

import type { GazeNow } from './gaze';
import type { Label } from './labels';
import type { Beside } from './long-road';
import type { Comes, Speed } from './lower-edge';
import type { StageProps } from './stage';
import type { Ahead } from './upper-edge';
import type { Walks } from './walkers';

/** Someone who takes part: what follows a way or the line of a road, and the colour of a car. */
export interface Cast extends Figure {
  readonly size: Size;
  readonly colour?: Colour | undefined;
  /** What it looks like, when that is not what others of its kind look like. */
  readonly form?: Form | undefined;
  /** What somebody who walks looks like. */
  readonly looks?: WalkerLooks | undefined;
}

export interface Act {
  /** Everyone who takes part. */
  readonly cast: readonly Cast[];
  /** Where everyone is, in the same order. */
  readonly now: readonly Moment[];
  /** The way that the learner's car takes, when it can change on the way. */
  readonly way?: Track | undefined;
  /** The way before the learner's car for the map in it, when it is not the one that the car follows. */
  readonly course?: Track | undefined;
  /** What lies on the road. From the driver's seat it is hidden when it stands `aside` from the car's own way. */
  readonly marks: THREE.Object3D;
  /** What the view from above shows. */
  readonly part: Part;
  /** How far the camera behind the learner's car has gone round it, to its left side and in radians. */
  readonly swing?: number;
  /** How much of the picture the app's controls cover from below, from 0 to 1, when no sheet does. */
  readonly under: number;
  /** Whether everyone drives, so that the pictures come at the pace of the phone. */
  readonly drives: boolean;
  /** Whether the numbers over the scene are those of a right order. */
  readonly right: boolean;
  /** Takes in what the app says now, about the same people in the same place. */
  follow: (props: StageProps) => void;
  /** Whether it has more to work out before its next still picture, and does a part of it. */
  works: () => boolean;
  /** Lets time pass, in seconds. Gives whether someone has moved since the last picture. */
  play: (seconds: number) => boolean;
  /** Whom the learner's head turns to by itself, if anybody. */
  facing: () => string | undefined;
  /** How far the head turns by itself when it looks at nobody in particular, in radians and to the left. */
  glance?: () => number;
  /** How much the front wheels of the learner's car turn, or nothing when its way says it. */
  steer?: () => number | undefined;
  /** The highest speed that is allowed where the learner is, in km/h, when it is not that of the streets. */
  readonly most?: number;
  /** Whether the learner needs to know who is behind, so that the mirror hangs over the road from the seat. */
  readonly looksBack?: boolean;
  /** The speed of the learner's car, when it stands over the scene, and those who come from behind outside the picture. */
  readonly speed?: Speed | undefined;
  readonly comes?: readonly Comes[];
  /** Those who are ahead outside the picture, on a country road, the nearest first. */
  readonly farAhead?: readonly Ahead[];
  /** What moves beside the road where they drive: a train with its barriers, or deer. */
  readonly beside?: Beside;
  /** Those who walk there, and where each of them is now, in the same order. */
  readonly walkers?: readonly Walks[];
  readonly walked?: readonly WalkerNow[];
  /** What the eyes of the driver are on in a replay, in which only that is lit. */
  readonly gaze?: GazeNow | undefined;
  /**
   * Whether the picture goes to another place at once. An act that says it
   * lets time run back before one's eyes, which is no jump (EP-024).
   */
  readonly leaps?: boolean;
  /** What stands over the scene. */
  labels: () => readonly Label[];
  /** Whether someone flashes its head lamps. */
  flashes?: (id: string) => boolean;
  /** Whether the learner's turn signal is lit, when it does not blink with those of the others. */
  lit?: () => boolean;
}
