// The pictures of Kör eller drick, the third moment of chapter 5: the limits, how long the
// body needs, drugs and medicines, and what alcohol does to a driver. A script of Blender
// draws each (D-242).
import drinkBlow from '../../../assets/book/take/drink-blow.webp';
import drinkClock from '../../../assets/book/take/drink-clock.webp';
import drinkCost from '../../../assets/book/take/drink-cost.webp';
import drinkDoubt from '../../../assets/book/take/drink-doubt.webp';
import drinkFifth from '../../../assets/book/take/drink-fifth.webp';
import drinkGlasses from '../../../assets/book/take/drink-glasses.webp';
import drinkHouse from '../../../assets/book/take/drink-house.webp';
import drinkKey from '../../../assets/book/take/drink-key.webp';
import drinkLate from '../../../assets/book/take/drink-late.webp';
import drinkLeaflet from '../../../assets/book/take/drink-leaflet.webp';
import drinkMeter from '../../../assets/book/take/drink-meter.webp';
import drinkNohelp from '../../../assets/book/take/drink-nohelp.webp';
import drinkTube from '../../../assets/book/take/drink-tube.webp';
import drinkTunnel from '../../../assets/book/take/drink-tunnel.webp';
import drinkWeave from '../../../assets/book/take/drink-weave.webp';
import nightGlare from '../../../assets/book/take/night-glare.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const still: Frame = [0, 0.28, 1, 0.7];
const dial: Frame = [0, 0.257, 1, 0.677];
const road: Frame = [0, 0.29, 1, 0.71];
const home: Frame = [0, 0.29, 1, 0.71];
const people: Frame = [0, 0.31, 1, 0.73];
const cars: Frame = [0, 0.3, 1, 0.72];
const eye: Frame = [0, 0.2, 1, 0.62];
const night: Frame = [0, 0.24, 1, 0.66];
const over: Frame = [0, 0.24, 1, 0.66];

export const sober: Take = {
  sets: {
    limit: place({ open: drinkMeter, blow: drinkBlow, weave: drinkWeave, cost: drinkCost }),
    zero: place({ open: drinkGlasses, clock: drinkClock, nohelp: drinkNohelp, house: drinkHouse }),
    drug: place({ open: drinkTube, leaflet: drinkLeaflet, doubt: drinkDoubt }),
    deadly: place({
      open: drinkFifth,
      tunnel: drinkTunnel,
      dazzled: nightGlare,
      late: drinkLate,
      key: drinkKey,
    }),
  },
  scenes: {
    'a-meter-with-two-limits': {
      opens: [inPlace('limit', 'open', still)],
      steps: [
        inPlace('limit', 'blow', still),
        inPlace('limit', 'weave', road),
        inPlace('limit', 'cost', still),
      ],
    },
    'three-glasses-of-the-same-strength': {
      opens: [inPlace('zero', 'open', still)],
      steps: [
        inPlace('zero', 'clock', dial),
        inPlace('zero', 'nohelp', still),
        inPlace('zero', 'house', home),
      ],
    },
    'a-blood-sample-and-a-zero': {
      opens: [inPlace('drug', 'open', still)],
      steps: [inPlace('drug', 'leaflet', still), inPlace('drug', 'doubt', people)],
    },
    'one-red-car-of-five': {
      opens: [inPlace('deadly', 'open', cars)],
      steps: [
        inPlace('deadly', 'tunnel', eye),
        inPlace('deadly', 'dazzled', night),
        inPlace('deadly', 'late', over),
        inPlace('deadly', 'key', people),
      ],
    },
  },
  lamps: {},
};
