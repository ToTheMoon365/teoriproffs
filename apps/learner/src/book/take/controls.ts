// The pictures of Bakom ratten, the first moment of the book: the driver's place in a
// car that is cut open, the instrument at dusk, an automatic and a manual side by side,
// the feet as the driver sees them, and a car on a hill. A script of Blender draws each
// picture, and says which part of its place it shows (D-241, D-242).
import feetAuto from '../../../assets/book/take/feet-auto.webp';
import feetClutch from '../../../assets/book/take/feet-clutch.webp';
import gearBoth from '../../../assets/book/take/gear-both.webp';
import gearD from '../../../assets/book/take/gear-d.webp';
import gearKey from '../../../assets/book/take/gear-key.webp';
import gearManual from '../../../assets/book/take/gear-manual.webp';
import gearN from '../../../assets/book/take/gear-n.webp';
import gearP from '../../../assets/book/take/gear-p.webp';
import gearPark from '../../../assets/book/take/gear-park.webp';
import gearR from '../../../assets/book/take/gear-r.webp';
import hillWheel from '../../../assets/book/take/hill-wheel.webp';
import hillWide from '../../../assets/book/take/hill-wide.webp';
import lampsAmber from '../../../assets/book/take/lamps-amber.webp';
import lampsBlue from '../../../assets/book/take/lamps-blue.webp';
import lampsBrake from '../../../assets/book/take/lamps-brake.webp';
import lampsGreen from '../../../assets/book/take/lamps-green.webp';
import lampsRed from '../../../assets/book/take/lamps-red.webp';
import lampsStart from '../../../assets/book/take/lamps-start.webp';
import lampsWide from '../../../assets/book/take/lamps-wide.webp';
import seatBelt from '../../../assets/book/take/seat-belt.webp';
import seatCabin from '../../../assets/book/take/seat-cabin.webp';
import seatHead from '../../../assets/book/take/seat-head.webp';
import seatMirrors from '../../../assets/book/take/seat-mirrors.webp';
import seatSeat from '../../../assets/book/take/seat-seat.webp';
import seatWheel from '../../../assets/book/take/seat-wheel.webp';
import seatWhole from '../../../assets/book/take/seat-whole.webp';
import seatWide from '../../../assets/book/take/seat-wide.webp';

import type { Frame, Shot, Take } from './take';

const seat = {
  cabin: [0.2609, 0.302, 0.7209, 0.762],
  seat: [0.3453, 0.3746, 0.7053, 0.7346],
  wheel: [0.3961, 0.3855, 0.6461, 0.6355],
  head: [0.5046, 0.3435, 0.7246, 0.5635],
  belt: [0.4147, 0.3778, 0.7047, 0.6678],
  mirrors: [0.2317, 0.2597, 0.6517, 0.6797],
} as const satisfies Record<string, Frame>;
const lamps = {
  red: [0.0486, 0.278, 0.4886, 0.718],
  amber: [0.514, 0.278, 0.954, 0.718],
  green: [0.269, 0.224, 0.629, 0.584],
  blue: [0.347, 0.224, 0.707, 0.584],
  brake: [0.05, 0.324, 0.33, 0.604],
} as const satisfies Record<string, Frame>;
const gears = {
  auto: [0.0388, 0.2873, 0.5988, 0.8473],
  manual: [0.4082, 0.1186, 0.9282, 0.6386],
  key: [0, 0.2952, 0.68, 0.9752],
  park: [0.1871, 0.5001, 0.4871, 0.8001],
} as const satisfies Record<string, Frame>;
const wheelOnHill: Frame = [0.2519, 0.3186, 0.7719, 0.8386];

/** What must be in sight: a part of the place that the picture shows. */
const inSeat = (picture: keyof typeof seat, sees: Frame): Shot => ({ set: 'seat', picture, sees });
const lamp = (picture: keyof typeof lamps, sees: Frame): Shot => ({ set: 'lamps', picture, sees });
const inGears = (
  picture: 'both' | 'p' | 'r' | 'n' | 'd' | 'manual' | 'park' | 'key',
  sees: Frame,
): Shot => ({ set: 'gears', picture, sees });
/** The lever of the automatic with its letters. */
const letters: Frame = [0.17, 0.335, 0.47, 0.565];

export const controls: Take = {
  sets: {
    seat: {
      base: 'wide',
      night: false,
      pictures: {
        wide: { source: seatWide },
        // The same car from the same place, before it opens.
        whole: { source: seatWhole },
        cabin: { source: seatCabin, frame: seat.cabin },
        seat: { source: seatSeat, frame: seat.seat },
        wheel: { source: seatWheel, frame: seat.wheel },
        head: { source: seatHead, frame: seat.head },
        belt: { source: seatBelt, frame: seat.belt },
        mirrors: { source: seatMirrors, frame: seat.mirrors },
      },
    },
    lamps: {
      base: 'wide',
      night: true,
      pictures: {
        wide: { source: lampsWide },
        start: { source: lampsStart },
        red: { source: lampsRed, frame: lamps.red },
        amber: { source: lampsAmber, frame: lamps.amber },
        green: { source: lampsGreen, frame: lamps.green },
        blue: { source: lampsBlue, frame: lamps.blue },
        brake: { source: lampsBrake, frame: lamps.brake },
      },
    },
    gears: {
      base: 'both',
      night: false,
      pictures: {
        both: { source: gearBoth },
        p: { source: gearP, frame: gears.auto },
        r: { source: gearR, frame: gears.auto },
        n: { source: gearN, frame: gears.auto },
        d: { source: gearD, frame: gears.auto },
        manual: { source: gearManual, frame: gears.manual },
        key: { source: gearKey, frame: gears.key },
        park: { source: gearPark, frame: gears.park },
      },
    },
    feet: {
      base: 'clutch',
      night: false,
      pictures: { clutch: { source: feetClutch }, auto: { source: feetAuto } },
    },
    hill: {
      base: 'wide',
      night: false,
      pictures: { wide: { source: hillWide }, wheel: { source: hillWheel, frame: wheelOnHill } },
    },
  },
  scenes: {
    // The car opens as one leaves the cover, and the camera goes in to the driver.
    'drivers-seat': {
      opens: [
        { set: 'seat', picture: 'whole', sees: [0, 0.34, 1, 0.65] },
        { set: 'seat', picture: 'wide', sees: [0.02, 0.35, 0.9, 0.64] },
        inSeat('cabin', [0.33, 0.37, 0.72, 0.63]),
      ],
      steps: [
        inSeat('seat', [0.35, 0.4, 0.68, 0.61]),
        inSeat('wheel', [0.37, 0.4, 0.66, 0.565]),
        inSeat('head', [0.52, 0.4, 0.71, 0.53]),
        inSeat('belt', [0.45, 0.405, 0.71, 0.605]),
        inSeat('mirrors', [0.23, 0.375, 0.66, 0.56]),
      ],
    },
    // All the lamps as the car starts, and then colour by colour.
    'dashboard-lights': {
      opens: [{ set: 'lamps', picture: 'start', sees: [0.09, 0.3, 0.91, 0.62] }],
      steps: [
        lamp('red', [0.135, 0.395, 0.4, 0.55]),
        lamp('amber', [0.62, 0.395, 0.85, 0.55]),
        lamp('green', [0.35, 0.345, 0.65, 0.535]),
        lamp('blue', [0.39, 0.345, 0.67, 0.535]),
        lamp('brake', [0.11, 0.365, 0.27, 0.505]),
      ],
    },
    // An automatic and a manual, and what the feet do.
    'gears-and-brake': {
      opens: [inGears('both', [0.15, 0.31, 0.88, 0.78])],
      steps: [
        {
          ...inGears('p', letters),
          rows: [
            inGears('p', letters),
            inGears('r', letters),
            inGears('n', letters),
            inGears('d', letters),
          ],
        },
        inGears('manual', [0.5, 0.32, 0.82, 0.55]),
        { set: 'feet', picture: 'clutch', sees: [0.17, 0.24, 0.87, 0.6] },
        { set: 'feet', picture: 'auto', sees: [0.1, 0.25, 0.87, 0.67] },
        inGears('d', [0.15, 0.33, 0.49, 0.7]),
      ],
    },
    // The car that one leaves.
    'parked-on-a-hill': {
      opens: [{ set: 'hill', picture: 'wide', sees: [0.1, 0.235, 0.92, 0.72] }],
      steps: [
        inGears('park', [0.25, 0.54, 0.44, 0.7]),
        inGears('p', letters),
        { set: 'hill', picture: 'wheel', sees: [0.33, 0.5, 0.73, 0.73] },
        inSeat('mirrors', [0.23, 0.375, 0.5, 0.5]),
        inGears('key', [0.24, 0.56, 0.68, 0.92]),
      ],
    },
  },
  lamps: {
    'lamp-symbols': [
      'brake',
      'oil',
      'charge',
      'coolant',
      'belt',
      'airbag',
      'engine',
      'abs',
      'skid',
      'tyre',
      'dipped',
      'main',
    ],
  },
};
