// The pictures of Rätt ljus vid rätt tid, the fifteenth moment of chapter 4: the lamps by day,
// the high and the low beam in the dark, the fog lamps, and the small lamps of a car that
// stands still. A script of Blender draws each (D-242).
import beamsClear from '../../../assets/book/take/beams-clear.webp';
import beamsCyclist from '../../../assets/book/take/beams-cyclist.webp';
import beamsDay from '../../../assets/book/take/beams-day.webp';
import beamsDrl from '../../../assets/book/take/beams-drl.webp';
import beamsLitStreet from '../../../assets/book/take/beams-lit-street.webp';
import beamsLow from '../../../assets/book/take/beams-low.webp';
import beamsParked from '../../../assets/book/take/beams-parked.webp';
import beamsRear from '../../../assets/book/take/beams-rear.webp';
import beamsStill from '../../../assets/book/take/beams-still.webp';
import beamsTown from '../../../assets/book/take/beams-town.webp';
import fogFront from '../../../assets/book/take/fog-front.webp';
import fogLow from '../../../assets/book/take/fog-low.webp';
import fogRear from '../../../assets/book/take/fog-rear.webp';
import lampsBehind from '../../../assets/book/take/lamps-behind.webp';
import lampsHigh from '../../../assets/book/take/lamps-high.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const day: Frame = [0, 0.34, 1, 0.76];
const dark: Frame = [0, 0.28, 1, 0.74];
const mist: Frame = [0, 0.34, 1, 0.76];
const still: Frame = [0, 0.34, 1, 0.76];

export const beams: Take = {
  sets: {
    day: place({ open: beamsDay, low: beamsLow, drl: beamsDrl, rear: beamsRear }),
    dark: place({ open: lampsHigh, cyc: beamsCyclist, behind: lampsBehind, town: beamsTown }),
    mist: place({ open: fogLow, front: fogFront, rear: fogRear, clear: beamsClear }),
    still: place({ open: beamsStill, park: beamsParked, town: beamsLitStreet }),
  },
  scenes: {
    'a-car-with-its-lights-by-day': {
      opens: [inPlace('day', 'open', day)],
      steps: [inPlace('day', 'low', day), inPlace('day', 'drl', day), inPlace('day', 'rear', day)],
    },
    'a-meeting-in-the-dark': {
      opens: [inPlace('dark', 'open', dark)],
      steps: [
        inPlace('dark', 'cyc', dark),
        inPlace('dark', 'behind', dark),
        inPlace('dark', 'town', dark),
      ],
    },
    'a-car-in-the-fog': {
      opens: [inPlace('mist', 'open', mist)],
      steps: [
        inPlace('mist', 'front', mist),
        inPlace('mist', 'rear', mist),
        inPlace('mist', 'clear', mist),
      ],
    },
    'a-parked-car-in-the-dark': {
      opens: [inPlace('still', 'open', still)],
      steps: [inPlace('still', 'park', still), inPlace('still', 'town', still)],
    },
  },
  lamps: {},
};
