// The analysis of a recorded drive (EP-024): which roads it followed, which
// places it met and what the driving was like there. It runs on the phone,
// because a route never leaves it.
export { areaOf, wasJudged, type Area, type Assessed } from './assessment.ts';
export { laneWide, middleOf, type Change } from './changes.ts';
export { heldOf, type Held } from './held.ts';
export {
  followDrive,
  judgeDrive,
  readDrive,
  type Ask,
  type Drive,
  type Followed,
  type Said,
} from './drive.ts';
export {
  houseNumber,
  houseUses,
  landNear,
  landSquare,
  nearTo,
  patchKinds,
  roofs,
  type House,
  type HouseUse,
  type Land,
  type LandPack,
  type Patch,
  type PatchKind,
  type Roof,
} from './land.ts';
export {
  pointOn,
  stepAt,
  staysOf,
  wayOf,
  type Fix,
  type Moment,
  type Run,
  type Stay,
  type Way,
} from './match.ts';
export { joinedAt, noticesOf, slowestAt, stoppingDistance, type Notice } from './notices.ts';
export { paceOf, type Slice } from './pace.ts';
export {
  besides,
  marks,
  numbersIn,
  roadFlags,
  roadKinds,
  Roads,
  turnBetween,
  type Lanes,
  type Mark,
  type Road,
  type RoadKind,
  type RoadPack,
  type Spot,
} from './pack.ts';
export { partsOf, type Ground, type Part } from './parts.ts';
export {
  isSlip,
  placesOf,
  slipsOn,
  type Form,
  type Place,
  type Ring,
  type SaidCount,
  type SaidLane,
  type Signs,
  type Slip,
  type SlipLane,
  type Took,
} from './places.ts';
export { ringLaneWide } from './ringLanes.ts';
export { type RoadSign } from './roadSigns.ts';
export { signalsOf, type Signal } from './signals.ts';
export { leftAtSlip, meetingOf, slipLaneOf, type Meeting } from './slipLanes.ts';
export {
  facedBy,
  passedOn,
  standingIn,
  type Passed,
  type SignPack,
  type Standing,
} from './standing.ts';
export type { Felt } from './turning.ts';
