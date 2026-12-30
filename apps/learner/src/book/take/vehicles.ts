// The pictures of Vem är vem på vägen, the fifth moment of the book: what one may drive with a
// licence for B, the two weights on a scale, the vehicles with a limit of their own, the plate of
// the slow ones, and the room that the large ones take. A script of Blender draws each (D-242).
import all from '../../../assets/book/take/who-all.webp';
import ahead from '../../../assets/book/take/who-ahead.webp';
import carAndVan from '../../../assets/book/take/who-car-and-van.webp';
import fullWeight from '../../../assets/book/take/who-full-weight.webp';
import kerbWeight from '../../../assets/book/take/who-kerb-weight.webp';
import lengths from '../../../assets/book/take/who-lengths.webp';
import load from '../../../assets/book/take/who-load.webp';
import bus100 from '../../../assets/book/take/who-bus-100.webp';
import bus90 from '../../../assets/book/take/who-bus-90.webp';
import lorry80 from '../../../assets/book/take/who-lorry-80.webp';
import lorry90 from '../../../assets/book/take/who-lorry-90.webp';
import not from '../../../assets/book/take/who-not.webp';
import sevenSeconds from '../../../assets/book/take/who-seven-seconds.webp';
import slow from '../../../assets/book/take/who-slow.webp';
import slowPlate from '../../../assets/book/take/who-slow-plate.webp';
import scooter from '../../../assets/book/take/who-20.webp';
import mopedTwo from '../../../assets/book/take/who-25.webp';
import aTractor from '../../../assets/book/take/who-30.webp';
import tractor from '../../../assets/book/take/who-40.webp';
import mopedOne from '../../../assets/book/take/who-45.webp';
import trailer from '../../../assets/book/take/who-trailer.webp';
import turningBus from '../../../assets/book/take/who-turning-bus.webp';
import twoTriangles from '../../../assets/book/take/who-two-triangles.webp';
import widths from '../../../assets/book/take/who-widths.webp';

import { inSingle, single } from './single';
import type { Frame, Shot, Take } from './take';

/** The same place with something else in it: what the scale weighs, or who drives on the road. */
const inPlace = (set: string, picture: string, sees: Frame): Shot => ({ set, picture, sees });

const scale: Frame = [0.14, 0.28, 0.92, 0.77];
const large: Frame = [0, 0.29, 1, 0.73];
const small: Frame = [0, 0.25, 1, 0.7];

export const vehicles: Take = {
  sets: {
    all: single(all),
    carAndVan: single(carAndVan),
    trailer: single(trailer),
    slow: single(slow),
    not: single(not),
    scale: {
      base: 'kerb',
      night: false,
      pictures: {
        kerb: { source: kerbWeight },
        full: { source: fullWeight },
        load: { source: load },
      },
    },
    large: {
      base: 'lorry80',
      night: false,
      pictures: {
        lorry80: { source: lorry80 },
        lorry90: { source: lorry90 },
        bus90: { source: bus90 },
        bus100: { source: bus100 },
      },
    },
    small: {
      base: 'mopedOne',
      night: false,
      pictures: {
        mopedOne: { source: mopedOne },
        tractor: { source: tractor },
        aTractor: { source: aTractor },
        mopedTwo: { source: mopedTwo },
        scooter: { source: scooter },
      },
    },
    ahead: single(ahead),
    slowPlate: single(slowPlate),
    twoTriangles: single(twoTriangles),
    sevenSeconds: single(sevenSeconds),
    lengths: single(lengths),
    widths: single(widths),
    turningBus: single(turningBus),
  },
  scenes: {
    // Everybody of the road, and then what the licence holds: green for yes, and red for no.
    'b-licence': {
      opens: [inSingle('all', [0, 0.23, 0.95, 0.72])],
      steps: [
        inSingle('carAndVan', [0, 0.3, 0.92, 0.72]),
        inSingle('trailer', [0.07, 0.36, 0.96, 0.68]),
        inSingle('slow', [0.03, 0.32, 0.98, 0.69]),
        inSingle('not', [0.06, 0.36, 0.95, 0.69]),
      ],
    },
    // The scale: the driver is in the first weight already.
    'vehicle-weights': {
      opens: [inPlace('scale', 'kerb', scale)],
      steps: [
        inPlace('scale', 'kerb', scale),
        inPlace('scale', 'full', scale),
        inPlace('scale', 'load', scale),
      ],
    },
    // One road, one vehicle at a time, and the limit that is its own.
    'swedish-vehicles': {
      opens: [inPlace('large', 'lorry80', large)],
      steps: [
        {
          ...inPlace('large', 'lorry80', large),
          rows: [
            inPlace('large', 'lorry80', large),
            inPlace('large', 'lorry90', large),
            inPlace('large', 'bus90', large),
            inPlace('large', 'bus100', large),
          ],
        },
        {
          ...inPlace('small', 'mopedOne', small),
          rows: [
            inPlace('small', 'mopedOne', small),
            inPlace('small', 'tractor', small),
            inPlace('small', 'aTractor', small),
            inPlace('small', 'mopedTwo', small),
            inPlace('small', 'scooter', small),
          ],
        },
      ],
    },
    // The plate from afar and from near, what it is not, and how soon one is there.
    'slow-vehicle': {
      opens: [inSingle('ahead', [0.02, 0.26, 1, 0.78])],
      steps: [
        inSingle('slowPlate', [0.06, 0.24, 0.82, 0.64]),
        inSingle('twoTriangles', [0.12, 0.33, 0.9, 0.68]),
        inSingle('sevenSeconds', [0, 0.4, 1, 0.64]),
      ],
    },
    // How long, how wide, and how much of the crossing a bus needs.
    'long-vehicles': {
      opens: [inSingle('lengths', [0, 0.27, 1, 0.75])],
      steps: [
        inSingle('lengths', [0, 0.27, 1, 0.75]),
        inSingle('widths', [0.05, 0.27, 0.95, 0.7]),
        inSingle('turningBus', [0, 0.22, 1, 0.88]),
      ],
    },
  },
  lamps: {},
};
