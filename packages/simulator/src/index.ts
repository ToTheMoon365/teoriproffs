// The engine of the traffic simulator: the places, the right-of-way rules and
// how everyone drives. It draws nothing (ADR-013).
export { seedOf, tried } from './comers.ts';
export { crossingOf, wayStart, type Crossing } from './crossing.ts';
export { Drive, type DriveTask, type Shot } from './drive.ts';
export { edgesOf } from './edges.ts';
export { clamp, mix, smooth, type Point, type Shape } from './geometry.ts';
export type { Ground } from './ground.ts';
export {
  momentsAt,
  momentsAtTheLine,
  playMistake,
  playOrder,
  showsWhy,
  type Moment,
  type Playback,
} from './playback.ts';
export {
  RightOfWay,
  everyRoadWaits,
  ordersOf,
  provisionOf,
  yieldRules,
  type CitedProvision,
  type Clues,
  type Duty,
  type Reason,
  type RingClues,
  type YieldRule,
} from './right-of-way.ts';
export { roundaboutOf, type Post, type Roundabout, type Route } from './roundabout.ts';
export {
  colours,
  isRoundabout,
  learner,
  lights,
  outwards,
  prioritySigns,
  roadUserKinds,
  roads,
  traffics,
  turnOf,
  weathers,
  type Colour,
  type Light,
  type Place,
  type PrioritySign,
  type Road,
  type RoadUser,
  type RoadUserKind,
  type RoundaboutPlace,
  type Scene,
  type Signs,
  type TrafficKind,
  type Turn,
  type Weather,
} from './scene.ts';
export type { Manner } from './stand-in.ts';
export {
  type Grade,
  type Help,
  type Judged,
  type Line,
  type Remark,
  type Saying,
  type Subject,
  type Tone,
} from './teacher.ts';
export { poseOf, sizes, type Mover, type Pose, type Size } from './traffic.ts';
export { variantsOf } from './variants.ts';
export { Way, type Passing, type Place as PlaceOnWay } from './way.ts';
