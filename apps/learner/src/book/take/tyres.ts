// The pictures of Fyra vykort mot vägen, the third moment of the book: the four places where
// the car meets the road, the pattern of a tyre, the year with its dates, studs on ice, the
// air that carries the car, and where the best tyres sit. A script of Blender draws each (D-242).
import airFlap from '../../../assets/book/take/air-flap.webp';
import airGauge from '../../../assets/book/take/air-gauge.webp';
import airHigh from '../../../assets/book/take/air-high.webp';
import airLow from '../../../assets/book/take/air-low.webp';
import airRight from '../../../assets/book/take/air-right.webp';
import depthLeast from '../../../assets/book/take/depth-16.webp';
import depthThree from '../../../assets/book/take/depth-3.webp';
import frost from '../../../assets/book/take/frost-near.webp';
import rearSlides from '../../../assets/book/take/rear-slides.webp';
import studBan from '../../../assets/book/take/stud-ban.webp';
import bars from '../../../assets/book/take/tyre-bars.webp';
import best from '../../../assets/book/take/tyre-best.webp';
import cards from '../../../assets/book/take/tyre-cards.webp';
import damage from '../../../assets/book/take/tyre-damage.webp';
import grooves from '../../../assets/book/take/tyre-grooves.webp';
import ice from '../../../assets/book/take/tyre-ice.webp';
import mark from '../../../assets/book/take/tyre-mark.webp';
import trailer from '../../../assets/book/take/tyre-trailer.webp';
import yearDemand from '../../../assets/book/take/year-demand.webp';
import yearStuds from '../../../assets/book/take/year-studs.webp';

import { inSingle, single } from './single';
import type { Frame, Shot, Take } from './take';

/** The same place with something else in it: how deep the pattern is, which months, how much air. */
const inPlace = (set: string, picture: string, sees: Frame): Shot => ({ set, picture, sees });

const cut: Frame = [0.1, 0.27, 0.95, 0.68];
const ring: Frame = [0.03, 0.31, 0.93, 0.76];
const foot: Frame = [0.12, 0.43, 0.88, 0.86];

export const tyres: Take = {
  sets: {
    cards: single(cards),
    grooves: single(grooves),
    bars: single(bars),
    depth: {
      base: 'least',
      night: false,
      pictures: { least: { source: depthLeast }, three: { source: depthThree } },
    },
    year: {
      base: 'demand',
      night: false,
      pictures: { demand: { source: yearDemand }, studs: { source: yearStuds } },
    },
    frost: single(frost),
    mark: single(mark),
    ice: single(ice),
    trailer: single(trailer),
    ban: single(studBan),
    air: {
      base: 'right',
      night: false,
      pictures: {
        right: { source: airRight },
        low: { source: airLow },
        high: { source: airHigh },
      },
    },
    flap: single(airFlap),
    gauge: single(airGauge),
    best: single(best),
    slides: single(rearSlides),
    damage: single(damage),
  },
  scenes: {
    // The four places, and what the pattern does there.
    'tread-depth': {
      opens: [inSingle('cards', [0.07, 0.3, 0.95, 0.7])],
      steps: [
        inSingle('grooves', [0.16, 0.25, 0.8, 0.72]),
        inPlace('depth', 'least', cut),
        inSingle('bars', [0.16, 0.44, 0.86, 0.75]),
        inPlace('depth', 'three', cut),
      ],
    },
    // The dates, the frost, and the mark on the side of the tyre.
    'winter-tyres': {
      opens: [inPlace('year', 'demand', ring)],
      steps: [
        inSingle('frost', [0.08, 0.2, 0.98, 0.76]),
        inSingle('mark', [0.12, 0.29, 0.8, 0.6]),
        inPlace('depth', 'three', cut),
      ],
    },
    // Studs on ice, when one may have them, on which wheels, and where not.
    'studded-tyres': {
      opens: [inSingle('ice', [0.16, 0.25, 0.8, 0.72])],
      steps: [
        inSingle('ice', [0.25, 0.42, 0.78, 0.74]),
        inPlace('year', 'studs', ring),
        inSingle('trailer', [0.06, 0.37, 1, 0.68]),
        inSingle('ban', [0.3, 0.28, 1, 0.8]),
      ],
    },
    // The same tyre with the right air, too little and too much, and where one reads and measures it.
    'tyre-pressure': {
      opens: [inPlace('air', 'right', foot)],
      steps: [
        inPlace('air', 'right', foot),
        inPlace('air', 'low', foot),
        inPlace('air', 'high', foot),
        inSingle('flap', [0.1, 0.26, 0.86, 0.62]),
        inSingle('gauge', [0.3, 0.38, 0.95, 0.77]),
      ],
    },
    // The rear wheels hold the car straight, and a tyre that is broken stops it.
    'best-tyres-at-the-back': {
      opens: [inSingle('best', [0.14, 0.33, 0.91, 0.7])],
      steps: [
        inSingle('slides', [0.2, 0.33, 0.86, 0.76]),
        inSingle('damage', [0.08, 0.24, 0.9, 0.57]),
      ],
    },
  },
  lamps: {},
};
