// The pictures of Din bil, ditt ansvar, the fourth moment of the book: the two parts of the
// certificate, what each kind of insurance pays for, the inspection and its dates, the tax
// that the plate tells, and a car that rests. A script of Blender draws each (D-242).
import station from '../../../assets/book/take/ban-station.webp';
import coverAll from '../../../assets/book/take/cover-all.webp';
import coverHalf from '../../../assets/book/take/cover-half.webp';
import coverNotOwn from '../../../assets/book/take/cover-not-own.webp';
import coverOthers from '../../../assets/book/take/cover-others.webp';
import barred from '../../../assets/book/take/own-barred.webp';
import coins from '../../../assets/book/take/own-coins.webp';
import covered from '../../../assets/book/take/own-covered.webp';
import dome from '../../../assets/book/take/own-dome.webp';
import hall from '../../../assets/book/take/own-hall.webp';
import june from '../../../assets/book/take/own-june.webp';
import letters from '../../../assets/book/take/own-letters.webp';
import mine from '../../../assets/book/take/own-mine.webp';
import papers from '../../../assets/book/take/own-papers.webp';
import partOne from '../../../assets/book/take/own-part-1.webp';
import partTwo from '../../../assets/book/take/own-part-2.webp';
import phones from '../../../assets/book/take/own-phones.webp';
import plate from '../../../assets/book/take/own-plate.webp';
import report from '../../../assets/book/take/own-report.webp';
import service from '../../../assets/book/take/own-service.webp';
import tenDays from '../../../assets/book/take/own-ten-days.webp';
import yearsLater from '../../../assets/book/take/own-year-14.webp';
import yearsSecond from '../../../assets/book/take/own-year-2.webp';
import yearsFirst from '../../../assets/book/take/own-year-3.webp';

import { inSingle, single } from './single';
import type { Frame, Shot, Take } from './take';

/** The same place with something else in it: which paper, who is paid, which of the years. */
const inPlace = (set: string, picture: string, sees: Frame): Shot => ({ set, picture, sees });

const sheets: Frame = [0.06, 0.32, 0.97, 0.74];
const crash: Frame = [0.14, 0.25, 0.98, 0.7];
const years: Frame = [0, 0.34, 1, 0.63];

export const owning: Take = {
  sets: {
    mine: single(mine),
    papers: {
      base: 'both',
      night: false,
      pictures: { both: { source: papers }, one: { source: partOne }, two: { source: partTwo } },
    },
    phones: single(phones),
    tenDays: single(tenDays),
    crash: {
      base: 'others',
      night: false,
      pictures: {
        others: { source: coverOthers },
        notOwn: { source: coverNotOwn },
        all: { source: coverAll },
      },
    },
    half: single(coverHalf),
    coins: single(coins),
    hall: single(hall),
    years: {
      base: 'first',
      night: false,
      pictures: {
        first: { source: yearsFirst },
        second: { source: yearsSecond },
        later: { source: yearsLater },
      },
    },
    letters: single(letters),
    barred: single(barred),
    report: single(report),
    plate: single(plate),
    june: single(june),
    dome: single(dome),
    covered: single(covered),
    station: single(station),
    service: single(service),
  },
  scenes: {
    // The day one buys a car, its two papers, and what both tell the authority.
    'registration-certificate': {
      opens: [inSingle('mine', [0.08, 0.34, 0.98, 0.68]), inPlace('papers', 'both', sheets)],
      steps: [
        inPlace('papers', 'one', sheets),
        inPlace('papers', 'two', sheets),
        inSingle('phones', [0.12, 0.31, 0.87, 0.7]),
        inSingle('tenDays', [0.06, 0.26, 0.97, 0.76]),
      ],
    },
    // Green is what the insurance pays for, and red what it does not.
    insurance: {
      opens: [inPlace('crash', 'others', crash)],
      steps: [
        inPlace('crash', 'others', crash),
        inPlace('crash', 'notOwn', crash),
        inSingle('half', [0.06, 0.38, 0.94, 0.65]),
        inPlace('crash', 'all', crash),
        inSingle('coins', [0.08, 0.32, 0.92, 0.66]),
      ],
    },
    // The car from below, the three times, and what happens when one forgets.
    inspection: {
      opens: [inSingle('hall', [0.06, 0.29, 0.98, 0.78])],
      steps: [
        {
          ...inPlace('years', 'first', years),
          rows: [
            inPlace('years', 'first', [0.02, 0.35, 0.56, 0.62]),
            inPlace('years', 'second', [0.28, 0.35, 0.82, 0.62]),
            inPlace('years', 'later', [0.46, 0.34, 0.98, 0.62]),
          ],
        },
        inSingle('letters', [0.2, 0.18, 0.8, 0.62]),
        inSingle('barred', [0.1, 0.33, 0.98, 0.81]),
        inSingle('report', [0.16, 0.25, 0.9, 0.73]),
      ],
    },
    // The last figure of the plate, its month, and the key that has to wait.
    'vehicle-tax': {
      opens: [inSingle('plate', [0.12, 0.36, 0.86, 0.72])],
      steps: [
        inSingle('june', [0.06, 0.34, 0.95, 0.77]),
        inSingle('dome', [0.08, 0.28, 0.92, 0.69]),
      ],
    },
    // A car under its cover, the one way that it may drive, and what wears in every car.
    'off-the-road': {
      opens: [inSingle('covered', [0.1, 0.24, 0.98, 0.8])],
      steps: [
        inSingle('covered', [0.18, 0.38, 0.74, 0.7]),
        inSingle('station', [0, 0.17, 1, 0.77]),
        inSingle('service', [0.07, 0.29, 0.95, 0.7]),
      ],
    },
  },
  lamps: {},
};
