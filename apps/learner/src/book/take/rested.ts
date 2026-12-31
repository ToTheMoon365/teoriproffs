// The pictures of Pigg och lugn, the fourth moment of chapter 5: tired is as drunk, the signs,
// what helps, and what stress and strong feelings do to a driver. A script of Blender draws
// each (D-242).
import calmAngry from '../../../assets/book/take/calm-angry.webp';
import calmHill from '../../../assets/book/take/calm-hill.webp';
import mirrorClose from '../../../assets/book/take/mirror-close.webp';
import napAsleep from '../../../assets/book/take/nap-asleep.webp';
import napHelps from '../../../assets/book/take/nap-helps.webp';
import napLong from '../../../assets/book/take/nap-long.webp';
import napNo from '../../../assets/book/take/nap-no.webp';
import parkedCall from '../../../assets/book/take/parked-call.webp';
import restOpen from '../../../assets/book/take/rest-open.webp';
import tiredBlind from '../../../assets/book/take/tired-blind.webp';
import tiredCold from '../../../assets/book/take/tired-cold.webp';
import tiredLids from '../../../assets/book/take/tired-lids.webp';
import tiredPause from '../../../assets/book/take/tired-pause.webp';
import tiredYawn from '../../../assets/book/take/tired-yawn.webp';
import wakeBed from '../../../assets/book/take/wake-bed.webp';
import wakeDials from '../../../assets/book/take/wake-dials.webp';
import wakeNight from '../../../assets/book/take/wake-night.webp';
import wakeTen from '../../../assets/book/take/wake-ten.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const still: Frame = [0, 0.28, 1, 0.7];
const people: Frame = [0, 0.31, 1, 0.73];
const cars: Frame = [0, 0.3, 1, 0.72];
const eye: Frame = [0, 0.24, 1, 0.66];
const seat: Frame = [0, 0.27, 1, 0.69];
const over: Frame = [0, 0.24, 1, 0.66];
const dark: Frame = [0, 0.36, 1, 0.78];
const far: Frame = [0, 0.345, 1, 0.765];
const along: Frame = [0, 0.305, 1, 0.725];
const mirror: Frame = [0, 0.08, 1, 0.46];
const cloud: Frame = [0, 0.3, 1, 0.72];
const dials: Frame = [0, 0.3, 1, 0.72];
const low: Frame = [0, 0.29, 1, 0.71];

export const rested: Take = {
  sets: {
    awake: place({ open: wakeDials, bed: wakeBed, ten: wakeTen, night: wakeNight }),
    signs: place({
      open: tiredYawn,
      cold: tiredCold,
      lids: tiredLids,
      cup: tiredPause,
      blind: tiredBlind,
    }),
    nap: place({ open: napHelps, asleep: napAsleep, no: napNo, where: restOpen, long: napLong }),
    calm: place({ open: calmHill, close: mirrorClose, angry: calmAngry, wait: parkedCall }),
  },
  scenes: {
    'two-meters-for-hours-awake': {
      opens: [inPlace('awake', 'open', dials)],
      steps: [
        inPlace('awake', 'bed', still),
        inPlace('awake', 'ten', cars),
        inPlace('awake', 'night', dark),
      ],
    },
    'a-driver-who-yawns': {
      opens: [inPlace('signs', 'open', seat)],
      steps: [
        inPlace('signs', 'cold', people),
        inPlace('signs', 'lids', eye),
        inPlace('signs', 'cup', still),
        inPlace('signs', 'blind', far),
      ],
    },
    'a-pillow-and-a-cup-of-coffee': {
      opens: [inPlace('nap', 'open', still)],
      steps: [
        inPlace('nap', 'asleep', seat),
        inPlace('nap', 'no', low),
        inPlace('nap', 'where', over),
        inPlace('nap', 'long', along),
      ],
    },
    'a-hill-of-stress-with-three-cars': {
      opens: [inPlace('calm', 'open', still)],
      steps: [
        inPlace('calm', 'close', mirror),
        inPlace('calm', 'angry', cloud),
        inPlace('calm', 'wait', people),
      ],
    },
  },
  lamps: {},
};
