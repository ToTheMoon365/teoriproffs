// The places that a drive can meet, straight from above as on the map (EP-024),
// so that one sees at once what kind each was: one lane or two, a slip road on or
// off, who waits for whom. The way of the learner is blue in all of them.
import type { ImageSourcePropType } from 'react-native';

import busStop from '../../../assets/places/busStop.webp';
import busStopWide from '../../../assets/places/busStop-wide.webp';
import camera from '../../../assets/places/camera.webp';
import cameraWide from '../../../assets/places/camera-wide.webp';
import changesLane from '../../../assets/places/changesLane.webp';
import changesLaneWide from '../../../assets/places/changesLane-wide.webp';
import cyclists from '../../../assets/places/cyclists.webp';
import cyclistsWide from '../../../assets/places/cyclists-wide.webp';
import exit from '../../../assets/places/exit.webp';
import exitWide from '../../../assets/places/exit-wide.webp';
import giveWay from '../../../assets/places/giveWay.webp';
import giveWayWide from '../../../assets/places/giveWay-wide.webp';
import hump from '../../../assets/places/hump.webp';
import humpWide from '../../../assets/places/hump-wide.webp';
import joins from '../../../assets/places/joins.webp';
import joinsWide from '../../../assets/places/joins-wide.webp';
import leaves from '../../../assets/places/leaves.webp';
import leavesWide from '../../../assets/places/leaves-wide.webp';
import left from '../../../assets/places/left.webp';
import leftWide from '../../../assets/places/left-wide.webp';
import mainRoad from '../../../assets/places/mainRoad.webp';
import mainRoadWide from '../../../assets/places/mainRoad-wide.webp';
import motorway from '../../../assets/places/motorway.webp';
import motorwayWide from '../../../assets/places/motorway-wide.webp';
import motorwayEnds from '../../../assets/places/motorwayEnds.webp';
import motorwayEndsWide from '../../../assets/places/motorwayEnds-wide.webp';
import rail from '../../../assets/places/rail.webp';
import railWide from '../../../assets/places/rail-wide.webp';
import right from '../../../assets/places/right.webp';
import rightWide from '../../../assets/places/right-wide.webp';
import rightHand from '../../../assets/places/rightHand.webp';
import rightHandWide from '../../../assets/places/rightHand-wide.webp';
import ring from '../../../assets/places/ring.webp';
import ringWide from '../../../assets/places/ring-wide.webp';
import ringSmall from '../../../assets/places/ringSmall.webp';
import ringSmallWide from '../../../assets/places/ringSmall-wide.webp';
import ringTwo from '../../../assets/places/ringTwo.webp';
import ringTwoWide from '../../../assets/places/ringTwo-wide.webp';
import signals from '../../../assets/places/signals.webp';
import signalsWide from '../../../assets/places/signals-wide.webp';
import stop from '../../../assets/places/stop.webp';
import stopWide from '../../../assets/places/stop-wide.webp';
import tRight from '../../../assets/places/tRight.webp';
import tRightWide from '../../../assets/places/tRight-wide.webp';
import walkers from '../../../assets/places/walkers.webp';
import walkersWide from '../../../assets/places/walkers-wide.webp';
import type { Met } from './signs';

export const placePictures: Readonly<Record<Met, ImageSourcePropType>> = {
  signals,
  giveWay,
  stop,
  rightHand,
  tRight,
  mainRoad,
  right,
  left,
  ring,
  ringTwo,
  ringSmall,
  walkers,
  cyclists,
  changesLane,
  joins,
  motorway,
  motorwayEnds,
  leaves,
  rail,
  busStop,
  hump,
  camera,
  // One comes out of it over the pavement, and gives way to everybody.
  park: exit,
};

/** The same places at the top of a page, wider, with the signs that stand there. */
export const largePictures: Readonly<Record<Met, ImageSourcePropType>> = {
  signals: signalsWide,
  giveWay: giveWayWide,
  stop: stopWide,
  rightHand: rightHandWide,
  tRight: tRightWide,
  mainRoad: mainRoadWide,
  right: rightWide,
  left: leftWide,
  ring: ringWide,
  ringTwo: ringTwoWide,
  ringSmall: ringSmallWide,
  walkers: walkersWide,
  cyclists: cyclistsWide,
  changesLane: changesLaneWide,
  joins: joinsWide,
  motorway: motorwayWide,
  motorwayEnds: motorwayEndsWide,
  leaves: leavesWide,
  rail: railWide,
  busStop: busStopWide,
  hump: humpWide,
  camera: cameraWide,
  park: exitWide,
};
