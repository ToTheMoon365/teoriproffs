// The pictures of Kör jämnt, spara bränsle, the fourth moment of chapter 2: a car that rolls
// towards a traffic light, a rev counter, the air over the car and what the speed costs, a car
// that one looks through with all that holds it back, and an engine that is warmed in the
// snow. A script of Blender draws each (D-242).
import airGauge from '../../../assets/book/take/air-gauge.webp';
import dragAc from '../../../assets/book/take/drag-ac.webp';
import dragBoot from '../../../assets/book/take/drag-boot.webp';
import dragBox from '../../../assets/book/take/drag-box.webp';
import dragStill from '../../../assets/book/take/drag-still.webp';
import heatMinus from '../../../assets/book/take/heat-minus.webp';
import heatStill from '../../../assets/book/take/heat-still.webp';
import heatTimer from '../../../assets/book/take/heat-timer.webp';
import heatZero from '../../../assets/book/take/heat-zero.webp';
import revHigh from '../../../assets/book/take/rev-high.webp';
import revLow from '../../../assets/book/take/rev-low.webp';
import revStill from '../../../assets/book/take/rev-still.webp';
import rollCoast from '../../../assets/book/take/roll-coast.webp';
import rollLift from '../../../assets/book/take/roll-lift.webp';
import rollSlope from '../../../assets/book/take/roll-slope.webp';
import rollStill from '../../../assets/book/take/roll-still.webp';
import windBars from '../../../assets/book/take/wind-bars.webp';
import windStill from '../../../assets/book/take/wind-still.webp';
import windWatch from '../../../assets/book/take/wind-watch.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const roll: Frame = [0.02, 0.32, 0.98, 0.72];
const coast: Frame = [0.06, 0.36, 0.94, 0.69];
const slope: Frame = [0, 0.24, 1, 0.72];
const rev: Frame = [0.14, 0.29, 0.86, 0.69];
const wind: Frame = [0.06, 0.34, 0.94, 0.64];
const bars: Frame = [0.03, 0.34, 0.97, 0.68];
const watch: Frame = [0.03, 0.32, 0.97, 0.68];
const drag: Frame = [0.06, 0.32, 0.94, 0.69];
const air: Frame = [0, 0.41, 1, 0.79];
const heat: Frame = [0.02, 0.33, 0.98, 0.66];
const timer: Frame = [0.16, 0.3, 0.96, 0.76];

export const eco: Take = {
  sets: {
    roll: place({ still: rollStill, lift: rollLift }),
    coast: single(rollCoast),
    slope: single(rollSlope),
    rev: place({ still: revStill, low: revLow, high: revHigh }),
    wind: single(windStill),
    bars: single(windBars),
    watch: single(windWatch),
    drag: place({ still: dragStill, box: dragBox, boot: dragBoot, ac: dragAc }),
    air: single(airGauge),
    heat: place({ still: heatStill, zero: heatZero, minus: heatMinus }),
    timer: single(heatTimer),
  },
  scenes: {
    'looking-far-ahead': {
      opens: [inPlace('roll', 'still', roll)],
      steps: [inPlace('roll', 'lift', roll), inSingle('coast', coast), inSingle('slope', slope)],
    },
    'low-revs': {
      opens: [inPlace('rev', 'still', rev)],
      steps: [inPlace('rev', 'low', rev), inPlace('rev', 'high', rev)],
    },
    'wind-against-the-car': {
      opens: [inSingle('wind', wind)],
      steps: [inSingle('bars', bars), inSingle('watch', watch)],
    },
    'what-holds-the-car-back': {
      opens: [inPlace('drag', 'still', drag)],
      steps: [
        inPlace('drag', 'box', drag),
        inSingle('air', air),
        inPlace('drag', 'boot', drag),
        inPlace('drag', 'ac', drag),
      ],
    },
    'engine-heater': {
      opens: [inPlace('heat', 'still', heat)],
      steps: [
        {
          ...inPlace('heat', 'zero', heat),
          rows: [inPlace('heat', 'zero', heat), inPlace('heat', 'minus', heat)],
        },
        inSingle('timer', timer),
      ],
    },
  },
  lamps: {},
};
