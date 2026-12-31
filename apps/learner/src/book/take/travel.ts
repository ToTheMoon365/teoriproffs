// The pictures of Behöver du ta bilen?, the fifth moment of chapter 2: a woman who cycles past
// a red house, a cold engine, a train by a lake and what each way of travel lets out, people
// who share a car, and a small town with a way through it and a way round it. A script of
// Blender draws each (D-242).
import bikeCold from '../../../assets/book/take/bike-cold.webp';
import bikeFree from '../../../assets/book/take/bike-free.webp';
import bikeStill from '../../../assets/book/take/bike-still.webp';
import mapErrands from '../../../assets/book/take/map-errands.webp';
import mapEven from '../../../assets/book/take/map-even.webp';
import mapStill from '../../../assets/book/take/map-still.webp';
import shareFour from '../../../assets/book/take/share-four.webp';
import sharePool from '../../../assets/book/take/share-pool.webp';
import shareTwo from '../../../assets/book/take/share-two.webp';
import trainGrams from '../../../assets/book/take/train-grams.webp';
import trainStill from '../../../assets/book/take/train-still.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const bike: Frame = [0, 0.3, 1, 0.71];
const cold: Frame = [0.02, 0.35, 0.98, 0.7];
const train: Frame = [0, 0.29, 1, 0.69];
const grams: Frame = [0.02, 0.31, 0.98, 0.68];
const share: Frame = [0.06, 0.36, 0.94, 0.68];
const pool: Frame = [0, 0.3, 1, 0.7];
const map: Frame = [0, 0.34, 1, 0.68];
const errands: Frame = [0, 0.36, 1, 0.67];

export const travel: Take = {
  sets: {
    bike: place({ still: bikeStill, free: bikeFree }),
    cold: single(bikeCold),
    train: single(trainStill),
    grams: single(trainGrams),
    share: place({ two: shareTwo, four: shareFour }),
    pool: single(sharePool),
    map: place({ still: mapStill, even: mapEven }),
    errands: single(mapErrands),
  },
  scenes: {
    'bicycle-for-the-short-way': {
      opens: [inPlace('bike', 'still', bike)],
      steps: [inSingle('cold', cold), inPlace('bike', 'free', bike)],
    },
    'train-for-the-long-way': {
      opens: [inSingle('train', train)],
      steps: [inSingle('grams', grams)],
    },
    'sharing-one-car': {
      opens: [inPlace('share', 'two', share)],
      steps: [inPlace('share', 'four', share), inSingle('pool', pool)],
    },
    'two-ways-to-choose': {
      opens: [inPlace('map', 'still', map)],
      steps: [inPlace('map', 'even', map), inSingle('errands', errands)],
    },
  },
  lamps: {},
};
