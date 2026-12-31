// The pictures of Dina två första år, the first moment of chapter 5: the licence on trial, how
// a new driver looks, how often one drives through life, and the risk of the first years. A
// script of Blender draws each (D-242).
import firstAge from '../../../assets/book/take/first-age.webp';
import firstAlone from '../../../assets/book/take/first-alone.webp';
import firstCard from '../../../assets/book/take/first-card.webp';
import firstFar from '../../../assets/book/take/first-far.webp';
import firstLearner from '../../../assets/book/take/first-learner.webp';
import firstLost from '../../../assets/book/take/first-lost.webp';
import firstNear from '../../../assets/book/take/first-near.webp';
import firstRed from '../../../assets/book/take/first-red.webp';
import firstTen from '../../../assets/book/take/first-ten.webp';
import firstTime from '../../../assets/book/take/first-time.webp';
import firstTrips from '../../../assets/book/take/first-trips.webp';
import globeShare from '../../../assets/book/take/globe-share.webp';
import shareTwo from '../../../assets/book/take/share-two.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const still: Frame = [0, 0.27, 1, 0.69];
const junction: Frame = [0, 0.26, 1, 0.68];
const street: Frame = [0, 0.33, 1, 0.75];
const people: Frame = [0, 0.3, 1, 0.72];
const steps: Frame = [0, 0.29, 1, 0.71];
const land: Frame = [0, 0.25, 1, 0.67];
const road: Frame = [0, 0.34, 1, 0.76];
const cabin: Frame = [0, 0.3, 1, 0.72];
const globe: Frame = [0.08, 0.24, 0.92, 0.62];

export const novice: Take = {
  sets: {
    licence: place({ open: firstCard, lost: firstLost, red: firstRed }),
    eyes: place({ open: firstNear, far: firstFar, learn: firstLearner, two: shareTwo }),
    years: place({ open: firstTrips, share: globeShare }),
    danger: place({ open: firstTen, age: firstAge, alone: firstAlone, time: firstTime }),
  },
  scenes: {
    'a-licence-and-two-years': {
      opens: [inPlace('licence', 'open', still)],
      steps: [inPlace('licence', 'lost', still), inPlace('licence', 'red', junction)],
    },
    'a-new-driver-looks-close': {
      opens: [inPlace('eyes', 'open', street)],
      steps: [
        inPlace('eyes', 'far', street),
        inPlace('eyes', 'learn', street),
        inPlace('eyes', 'two', cabin),
      ],
    },
    'three-ages-and-their-cars': {
      opens: [inPlace('years', 'open', people)],
      steps: [inPlace('years', 'share', globe)],
    },
    'a-low-step-and-a-high-one': {
      opens: [inPlace('danger', 'open', steps)],
      steps: [
        inPlace('danger', 'age', steps),
        inPlace('danger', 'alone', land),
        inPlace('danger', 'time', road),
      ],
    },
  },
  lamps: {},
};
