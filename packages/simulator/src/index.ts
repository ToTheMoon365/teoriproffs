// The engine of the traffic simulator: the places, the right-of-way rules and
// how everyone drives. It draws nothing (ADR-013).
export { choicesIn, decidesIn, type Choice, type Choosable, type Decides } from './choices.ts';
export { calledOf, seedOf, tried, type Called } from './comers.ts';
export { crossingOf, wayStart, type Crossing, type StreetSign } from './crossing.ts';
export { CrossingFilm, placeInFilm, type CrossingDrive } from './crossing-film.ts';
export { Drive, type Decision, type DriveTask, type Shot } from './drive.ts';
export { edgesOf } from './edges.ts';
export { clamp, mix, smooth, type Point, type Shape } from './geometry.ts';
export type { Ground } from './ground.ts';
export {
  introductions,
  introductionTo,
  isAboutCountryRoad,
  isInCrossing,
  isInRing,
  provisionsOfStep,
  stepsOf,
  type CrossingIntroduction,
  type Introduction,
  type IntroductionStep,
  type RoadIntroduction,
} from './introductions.ts';
export { startOf } from './own-car.ts';
export {
  momentsAt,
  momentsAtTheLine,
  playMistake,
  playOrder,
  showsWhy,
  type Moment,
  type Playback,
} from './playback.ts';
export type { CitedProvision } from './provisions.ts';
export {
  RightOfWay,
  everyRoadWaits,
  ordersOf,
  provisionOf,
  yieldRules,
  type Clues,
  type Duty,
  type Reason,
  type RingClues,
  type Waiting,
  type YieldRule,
} from './right-of-way.ts';
export { RingFilm } from './ring-film.ts';
export { walkedWays, type WalkedWay } from './ring-walkers.ts';
export { seedOnRoad, triedOnRoad } from './road/cast.ts';
export { roadChoicesIn, type RoadChoice, type RoadChoosable } from './road/choices.ts';
export {
  countryLimits,
  countryRoad,
  forestAt,
  layBy,
  railsPlaces,
  railways,
  sharpBend,
  sideRoads,
  village,
  wild,
} from './road/country-road.ts';
export type { AnimalNow } from './road/deer.ts';
export type { Form, RoadDriver } from './road/driver.ts';
export { RoadDrive, type RoadShot } from './road/drive.ts';
export {
  asksIn,
  countryEvents,
  isOnCountryRoad,
  leftTurns,
  motorwayEvents,
  startIn,
  type Asks,
  type CountryEvent,
  type LeftTurn,
  type MotorwayEvent,
  type RoadEvent,
} from './road/events.ts';
export { beginsAt, RoadFilm } from './road/film.ts';
export type { FilmRoom } from './road/script.ts';
export type { OnFootNow } from './road/on-foot.ts';
export { train, type RailsNow } from './road/level-crossing.ts';
export { exit, exitLimit, median, motorway, motorwayLimit } from './road/motorway.ts';
export {
  provisionOfRoadRemark,
  provisionsOnRoad,
  type RoadJudged,
  type RoadRemark,
  type RoadSubject,
} from './road/remarks.ts';
export {
  laneAt,
  laneWide,
  noticeAt,
  offRoad,
  type Along,
  type Asphalt,
  type Lane,
  type LaneId,
  type Rail,
  type Railway,
  type Road as LongRoad,
  type RoadPost,
  type SideRoad,
  type Stretch,
  type Stripe,
} from './road/road.ts';
export { longRoadOf, roadAt } from './road/roads.ts';
export { asksForOnRoad, type RoadLine, type RoadSaying } from './road/sayings.ts';
export type { RoadManner } from './road/stand-in.ts';
export { cornerOf, cornerRadius, offSideRoad } from './road/side-road.ts';
export { stretchesOf, type Strip } from './road/surface.ts';
export { showsBrakes } from './rolling.ts';
export {
  roundaboutOf,
  type Post,
  type RingSign,
  type Roundabout,
  type Route,
} from './roundabout.ts';
export {
  colours,
  exitsFrom,
  isLongRoad,
  isRoundabout,
  learner,
  learnersRoad,
  lights,
  longRoads,
  outwards,
  prioritySigns,
  roadUserKinds,
  roads,
  traffics,
  quarters,
  turnOf,
  weathers,
  type AnyPlace,
  type Colour,
  type Light,
  type Place,
  type OwnSign,
  type PrioritySign,
  type Road,
  type RoadPlace,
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
  asksFor,
  provisionOfRemark,
  type Grade,
  type Help,
  type Judged,
  type Line,
  type Remark,
  type Saying,
  type Subject,
  type Tone,
} from './teacher.ts';
export {
  chainOf,
  links,
  lookTargets,
  sectorAt,
  sectors,
  shows,
  targetOf,
  type Link,
  type Look,
  type LookTarget,
  type Sector,
} from './looks.ts';
export { cyclist, Replay, replayPlace, RightTurn, type ReplayShot } from './replay.ts';
export {
  poseOf,
  sizes,
  type Aside,
  type Figure,
  type Mover,
  type Pose,
  type Size,
} from './traffic.ts';
export { standsWhereOneWalks, variantsOf } from './variants.ts';
export { walkerLooks, type Walker, type WalkerLooks, type WalkerNow } from './walkers.ts';
export { Way, type Passing, type Place as PlaceOnWay, type Track } from './way.ts';
