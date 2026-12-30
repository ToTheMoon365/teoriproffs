// The places of a drive as living pictures (EP-024): one take of a drive through
// each, from above and at the speed of a real car, so that a learner sees how one
// does it without reading. A take says where everybody is at which moment, where
// the driver looks and when each step of what one does there begins (knowHow.ts).
import type { ImageSourcePropType } from 'react-native';

import busStopGround from '../../../assets/places/busStop-ground.webp';
import cameraGround from '../../../assets/places/camera-ground.webp';
import changesLaneGround from '../../../assets/places/changesLane-ground.webp';
import cyclistsGround from '../../../assets/places/cyclists-ground.webp';
import giveWayGround from '../../../assets/places/giveWay-ground.webp';
import humpGround from '../../../assets/places/hump-ground.webp';
import joinsGround from '../../../assets/places/joins-ground.webp';
import leavesGround from '../../../assets/places/leaves-ground.webp';
import leftGround from '../../../assets/places/left-ground.webp';
import mainRoadGround from '../../../assets/places/mainRoad-ground.webp';
import motorwayGround from '../../../assets/places/motorway-ground.webp';
import motorwayEndsGround from '../../../assets/places/motorwayEnds-ground.webp';
import parkGround from '../../../assets/places/park-ground.webp';
import railGround from '../../../assets/places/rail-ground.webp';
import rightGround from '../../../assets/places/right-ground.webp';
import rightHandGround from '../../../assets/places/rightHand-ground.webp';
import ringGround from '../../../assets/places/ring-ground.webp';
import ringSmallGround from '../../../assets/places/ringSmall-ground.webp';
import ringTwoGround from '../../../assets/places/ringTwo-ground.webp';
import signalsGround from '../../../assets/places/signals-ground.webp';
import stopGround from '../../../assets/places/stop-ground.webp';
import tRightGround from '../../../assets/places/tRight-ground.webp';
import walkersGround from '../../../assets/places/walkers-ground.webp';
import type { Met } from '../route/signs';

import films from './films.json';
import sprites from './sprites.json';

/** Where something is, in units of the drawing, at each of some moments in milliseconds. Between them it goes evenly. */
interface Line {
  readonly at: readonly number[];
  readonly x: readonly number[];
  readonly y: readonly number[];
}
/** And which way it is turned, in degrees with the clock from the right. */
export interface Moves extends Line {
  readonly turn: readonly number[];
}
/** Moments at which something goes on, off, on and so forth, in milliseconds. */
export type Spans = readonly number[];

export type Vehicle = keyof typeof sprites;
export interface Mover extends Moves {
  readonly is: Vehicle;
  readonly brakes?: Spans;
  readonly left?: Spans;
  readonly right?: Spans;
}
export interface Person extends Moves {
  readonly is: 'walker' | 'rider';
  readonly coat: string;
  /** How far one foot is before the body. The other is as far behind it. */
  readonly steps?: Omit<Line, 'y'>;
}

export type Look =
  'rear' | 'leftMirror' | 'rightMirror' | 'leftBlind' | 'rightBlind' | 'left' | 'right' | 'ahead';

interface While {
  readonly from: number;
  readonly until: number;
}
/** Whom or what the learner has to mind: a car or a person by its number, or a place. */
export type Mark = While &
  (
    | { readonly on: 'car' | 'person'; readonly who: number }
    | { readonly on: 'sign'; readonly x: number; readonly y: number }
  );

export interface Film {
  /** How many units one sees across the lens. */
  readonly span: number;
  /** The part of the drawing that its picture shows: left, top, right and bottom. */
  readonly box: readonly number[];
  readonly time: number;
  /** When each step begins. */
  readonly starts: readonly number[];
  readonly camera: Line;
  /** Whoever drives. The last one is the learner. */
  readonly movers: readonly Mover[];
  readonly people?: readonly Person[];
  readonly looks: readonly (While & { readonly to: Look })[];
  readonly marks: readonly Mark[];
  /** Where the post of each traffic light stands, how large it is drawn and how far it is turned from the learner towards others, and which lamps are lit from which moment: r, y and g. */
  readonly lights?: readonly {
    readonly x: number;
    readonly y: number;
    readonly size: number;
    readonly turn: number;
    readonly at: readonly number[];
    readonly shows: readonly string[];
  }[];
  /** Where the bars of a level crossing have their hinges and how they are turned, and how far up they are, from 0 to 1. */
  readonly bars?: {
    readonly places: readonly (readonly [number, number, number])[];
    readonly at: readonly number[];
    readonly open: readonly number[];
  };
}

export const filmsAt = films as unknown as Readonly<Partial<Record<Met, Film>>>;

/** The ground of each take, with the way of the learner and the signs. */
export const grounds: Readonly<Partial<Record<Met, ImageSourcePropType>>> = {
  ring: ringGround,
  right: rightGround,
  left: leftGround,
  rightHand: rightHandGround,
  tRight: tRightGround,
  giveWay: giveWayGround,
  stop: stopGround,
  walkers: walkersGround,
  cyclists: cyclistsGround,
  mainRoad: mainRoadGround,
  hump: humpGround,
  camera: cameraGround,
  busStop: busStopGround,
  ringTwo: ringTwoGround,
  ringSmall: ringSmallGround,
  changesLane: changesLaneGround,
  joins: joinsGround,
  leaves: leavesGround,
  motorway: motorwayGround,
  motorwayEnds: motorwayEndsGround,
  park: parkGround,
  rail: railGround,
  signals: signalsGround,
};

/** The picture of a car, and the units that it shows round its middle: left, top, width and height. */
export const spriteOf = (of: Vehicle): { readonly box: readonly number[]; readonly svg: string } =>
  sprites[of];

/** How long each step stays where a place has no take yet, in milliseconds. */
const rests = 4600;
/** The times of a place: those of its take, or as long for each step. */
export const timesOf = (kind: Met, steps: number): Pick<Film, 'time' | 'starts'> =>
  filmsAt[kind] ?? {
    time: steps * rests,
    starts: Array.from({ length: steps }, (_, i) => i * rests),
  };

/** The step that a moment belongs to. */
export const stepAt = (starts: readonly number[], moment: number): number =>
  Math.max(starts.filter((start) => start <= moment).length - 1, 0);
