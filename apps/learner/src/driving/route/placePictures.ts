// The places that a drive can meet, straight from above as on the map (EP-024),
// so that one sees at once what kind each was: one lane or two, a slip road on or
// off, who waits for whom. The way of the learner is blue in all of them.
import type { ImageSourcePropType } from 'react-native';

import busStop from '../../../assets/places/busStop.webp';
import camera from '../../../assets/places/camera.webp';
import cyclists from '../../../assets/places/cyclists.webp';
import exit from '../../../assets/places/exit.webp';
import giveWay from '../../../assets/places/giveWay.webp';
import hump from '../../../assets/places/hump.webp';
import joins from '../../../assets/places/joins.webp';
import leaves from '../../../assets/places/leaves.webp';
import left from '../../../assets/places/left.webp';
import mainRoad from '../../../assets/places/mainRoad.webp';
import motorway from '../../../assets/places/motorway.webp';
import rail from '../../../assets/places/rail.webp';
import right from '../../../assets/places/right.webp';
import rightHand from '../../../assets/places/rightHand.webp';
import ring from '../../../assets/places/ring.webp';
import ringSmall from '../../../assets/places/ringSmall.webp';
import ringTwo from '../../../assets/places/ringTwo.webp';
import signals from '../../../assets/places/signals.webp';
import stop from '../../../assets/places/stop.webp';
import walkers from '../../../assets/places/walkers.webp';
import type { Met } from './signs';

/** Where the map does not know the sign it has no picture, because one would teach the wrong rule. */
export type Pictured = Exclude<Met, 'crossing'>;

export const placePictures: Readonly<Record<Pictured, ImageSourcePropType>> = {
  signals,
  giveWay,
  stop,
  rightHand,
  mainRoad,
  right,
  left,
  ring,
  ringTwo,
  ringSmall,
  walkers,
  cyclists,
  joins,
  motorway,
  leaves,
  rail,
  busStop,
  hump,
  camera,
  // One comes out of it over the pavement, and gives way to everybody.
  park: exit,
};
