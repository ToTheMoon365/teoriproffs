// The pictures of Våga bromsa hårt, the tenth moment of the book: a car that brakes for boxes in
// its lane, the feet on the pedals, a long slope, an electric car that gives its energy back, and
// four signs of brakes that need help. A script of Blender draws each (D-242).
import lampLit from '../../../assets/book/brake-lamp-lit.webp';
import shaking from '../../../assets/book/foot-on-the-brake.webp';
import abs from '../../../assets/book/take/brake-abs.webp';
import electric from '../../../assets/book/take/brake-electric.webp';
import grinds from '../../../assets/book/take/brake-grinds.webp';
import locked from '../../../assets/book/take/brake-locked.webp';
import look from '../../../assets/book/take/brake-look.webp';
import petrol from '../../../assets/book/take/brake-petrol.webp';
import pulls from '../../../assets/book/take/brake-pulls.webp';
import queue from '../../../assets/book/take/brake-queue.webp';
import sinks from '../../../assets/book/take/brake-sinks.webp';
import both from '../../../assets/book/take/feet-both.webp';
import press from '../../../assets/book/take/feet-brake.webp';
import lever from '../../../assets/book/take/gear-manual.webp';
import paddle from '../../../assets/book/take/gear-paddle.webp';
import engine from '../../../assets/book/take/hill-engine.webp';
import hot from '../../../assets/book/take/hill-hot.webp';
import push from '../../../assets/book/take/hill-push.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const road: Frame = [0, 0.33, 1, 0.73];
const pedals: Frame = [0.1, 0.2, 0.9, 0.6];
const hill: Frame = [0, 0.31, 1, 0.67];
const car: Frame = [0.1, 0.33, 0.9, 0.73];
const lamps: Frame = [0.12, 0.45, 0.66, 0.69];
const warning: Frame = [0.1, 0.24, 0.9, 0.62];

export const brakes: Take = {
  sets: {
    road: place({ locked, abs, look, pulls }),
    queue: single(queue),
    shaking: single(shaking),
    pedals: place({ press, both }),
    hill: place({ hot, engine, push }),
    lever: single(lever),
    paddle: single(paddle),
    car: place({ electric, petrol }),
    lamp: single(lampLit),
    sinks: single(sinks),
    grinds: single(grinds),
  },
  scenes: {
    // The same car before the same boxes: with wheels that are locked, and with wheels that roll.
    'anti-lock-brakes': {
      opens: [inPlace('road', 'abs', road)],
      steps: [
        inPlace('road', 'locked', road),
        inPlace('road', 'abs', road),
        inSingle('shaking', pedals),
      ],
    },
    'emergency-braking': {
      opens: [inPlace('pedals', 'press', pedals)],
      steps: [
        inPlace('pedals', 'press', pedals),
        inPlace('pedals', 'both', pedals),
        inPlace('road', 'look', road),
        inSingle('queue', [0, 0.35, 1, 0.71]),
      ],
    },
    'engine-braking': {
      opens: [inPlace('hill', 'hot', hill)],
      steps: [
        inPlace('hill', 'engine', hill),
        inSingle('lever', [0.15, 0.38, 0.85, 0.76]),
        inSingle('paddle', [0.05, 0.37, 0.95, 0.77]),
        inPlace('hill', 'push', hill),
      ],
    },
    // What differs is the lamps, so the picture comes closer to them.
    'electric-car-braking': {
      opens: [inPlace('car', 'electric', car)],
      steps: [inPlace('car', 'electric', lamps), inPlace('car', 'petrol', lamps)],
    },
    'brakes-that-warn': {
      opens: [inSingle('lamp', warning)],
      steps: [
        inSingle('lamp', warning),
        inSingle('sinks', [0.1, 0.3, 0.9, 0.71]),
        inPlace('road', 'pulls', road),
        inSingle('grinds', [0.1, 0.13, 0.9, 0.55]),
      ],
    },
  },
  lamps: {},
};
