// The analysis of a recorded drive (EP-024): which roads it followed, which
// places it met and what the driving was like there. It runs on the phone,
// because a route never leaves it.
export {
  patchKinds,
  houseNumber,
  houseUses,
  landNear,
  landSquare,
  roofs,
  type House,
  type HouseUse,
  type Land,
  type LandPack,
  type Patch,
  type PatchKind,
  type Roof,
} from './land.ts';
export { stepAt, wayOf, type Fix, type Moment, type Way } from './match.ts';
export { noticesOf, stoppingDistance, type Notice } from './notices.ts';
export {
  besides,
  marks,
  numbersIn,
  roadFlags,
  roadKinds,
  Roads,
  turnBetween,
  type Mark,
  type Road,
  type RoadKind,
  type RoadPack,
  type Spot,
} from './pack.ts';
export { placesOf, pointOn, type Place } from './places.ts';
