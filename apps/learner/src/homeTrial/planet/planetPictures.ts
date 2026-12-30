// The pictures of the planet (WP-257): one lap of it in 28 pictures, an equal
// turn apart, for each of the three stages that it grows through, and a card of
// each place. Every place stands in the middle of every fourth picture, which is
// sharper than those between, because there the planet stands still.

/* eslint-disable @typescript-eslint/no-require-imports -- Metro needs each path written out, and as lists they are read more easily than as 103 imports */

/** How the planet looks as the learner learns: bare, half green, and in bloom. */
export type Growth = 'white' | 'half' | 'green';

/** How many pictures one lap has, and one place. */
export const lap = 28;
export const perPlace = 4;

/** The lap by the stage of growth. */
export const lapPictures: Readonly<Record<Growth, readonly number[]>> = {
  white: [
    require('../../../assets/homeTrial/planet/white-00.webp') as number,
    require('../../../assets/homeTrial/planet/white-01.webp') as number,
    require('../../../assets/homeTrial/planet/white-02.webp') as number,
    require('../../../assets/homeTrial/planet/white-03.webp') as number,
    require('../../../assets/homeTrial/planet/white-04.webp') as number,
    require('../../../assets/homeTrial/planet/white-05.webp') as number,
    require('../../../assets/homeTrial/planet/white-06.webp') as number,
    require('../../../assets/homeTrial/planet/white-07.webp') as number,
    require('../../../assets/homeTrial/planet/white-08.webp') as number,
    require('../../../assets/homeTrial/planet/white-09.webp') as number,
    require('../../../assets/homeTrial/planet/white-10.webp') as number,
    require('../../../assets/homeTrial/planet/white-11.webp') as number,
    require('../../../assets/homeTrial/planet/white-12.webp') as number,
    require('../../../assets/homeTrial/planet/white-13.webp') as number,
    require('../../../assets/homeTrial/planet/white-14.webp') as number,
    require('../../../assets/homeTrial/planet/white-15.webp') as number,
    require('../../../assets/homeTrial/planet/white-16.webp') as number,
    require('../../../assets/homeTrial/planet/white-17.webp') as number,
    require('../../../assets/homeTrial/planet/white-18.webp') as number,
    require('../../../assets/homeTrial/planet/white-19.webp') as number,
    require('../../../assets/homeTrial/planet/white-20.webp') as number,
    require('../../../assets/homeTrial/planet/white-21.webp') as number,
    require('../../../assets/homeTrial/planet/white-22.webp') as number,
    require('../../../assets/homeTrial/planet/white-23.webp') as number,
    require('../../../assets/homeTrial/planet/white-24.webp') as number,
    require('../../../assets/homeTrial/planet/white-25.webp') as number,
    require('../../../assets/homeTrial/planet/white-26.webp') as number,
    require('../../../assets/homeTrial/planet/white-27.webp') as number,
  ],
  half: [
    require('../../../assets/homeTrial/planet/half-00.webp') as number,
    require('../../../assets/homeTrial/planet/half-01.webp') as number,
    require('../../../assets/homeTrial/planet/half-02.webp') as number,
    require('../../../assets/homeTrial/planet/half-03.webp') as number,
    require('../../../assets/homeTrial/planet/half-04.webp') as number,
    require('../../../assets/homeTrial/planet/half-05.webp') as number,
    require('../../../assets/homeTrial/planet/half-06.webp') as number,
    require('../../../assets/homeTrial/planet/half-07.webp') as number,
    require('../../../assets/homeTrial/planet/half-08.webp') as number,
    require('../../../assets/homeTrial/planet/half-09.webp') as number,
    require('../../../assets/homeTrial/planet/half-10.webp') as number,
    require('../../../assets/homeTrial/planet/half-11.webp') as number,
    require('../../../assets/homeTrial/planet/half-12.webp') as number,
    require('../../../assets/homeTrial/planet/half-13.webp') as number,
    require('../../../assets/homeTrial/planet/half-14.webp') as number,
    require('../../../assets/homeTrial/planet/half-15.webp') as number,
    require('../../../assets/homeTrial/planet/half-16.webp') as number,
    require('../../../assets/homeTrial/planet/half-17.webp') as number,
    require('../../../assets/homeTrial/planet/half-18.webp') as number,
    require('../../../assets/homeTrial/planet/half-19.webp') as number,
    require('../../../assets/homeTrial/planet/half-20.webp') as number,
    require('../../../assets/homeTrial/planet/half-21.webp') as number,
    require('../../../assets/homeTrial/planet/half-22.webp') as number,
    require('../../../assets/homeTrial/planet/half-23.webp') as number,
    require('../../../assets/homeTrial/planet/half-24.webp') as number,
    require('../../../assets/homeTrial/planet/half-25.webp') as number,
    require('../../../assets/homeTrial/planet/half-26.webp') as number,
    require('../../../assets/homeTrial/planet/half-27.webp') as number,
  ],
  green: [
    require('../../../assets/homeTrial/planet/green-00.webp') as number,
    require('../../../assets/homeTrial/planet/green-01.webp') as number,
    require('../../../assets/homeTrial/planet/green-02.webp') as number,
    require('../../../assets/homeTrial/planet/green-03.webp') as number,
    require('../../../assets/homeTrial/planet/green-04.webp') as number,
    require('../../../assets/homeTrial/planet/green-05.webp') as number,
    require('../../../assets/homeTrial/planet/green-06.webp') as number,
    require('../../../assets/homeTrial/planet/green-07.webp') as number,
    require('../../../assets/homeTrial/planet/green-08.webp') as number,
    require('../../../assets/homeTrial/planet/green-09.webp') as number,
    require('../../../assets/homeTrial/planet/green-10.webp') as number,
    require('../../../assets/homeTrial/planet/green-11.webp') as number,
    require('../../../assets/homeTrial/planet/green-12.webp') as number,
    require('../../../assets/homeTrial/planet/green-13.webp') as number,
    require('../../../assets/homeTrial/planet/green-14.webp') as number,
    require('../../../assets/homeTrial/planet/green-15.webp') as number,
    require('../../../assets/homeTrial/planet/green-16.webp') as number,
    require('../../../assets/homeTrial/planet/green-17.webp') as number,
    require('../../../assets/homeTrial/planet/green-18.webp') as number,
    require('../../../assets/homeTrial/planet/green-19.webp') as number,
    require('../../../assets/homeTrial/planet/green-20.webp') as number,
    require('../../../assets/homeTrial/planet/green-21.webp') as number,
    require('../../../assets/homeTrial/planet/green-22.webp') as number,
    require('../../../assets/homeTrial/planet/green-23.webp') as number,
    require('../../../assets/homeTrial/planet/green-24.webp') as number,
    require('../../../assets/homeTrial/planet/green-25.webp') as number,
    require('../../../assets/homeTrial/planet/green-26.webp') as number,
    require('../../../assets/homeTrial/planet/green-27.webp') as number,
  ],
};

/** The learner's car, as it rolls and as it turns round. */
export const carPicture = require('../../../assets/homeTrial/planet/car.webp') as number;

/** The cards of the places by the stage of growth, in the order of the places. */
export const cardPictures: Readonly<Record<Growth, readonly number[]>> = {
  white: [
    require('../../../assets/homeTrial/planet/card-white-1.webp') as number,
    require('../../../assets/homeTrial/planet/card-white-2.webp') as number,
    require('../../../assets/homeTrial/planet/card-white-3.webp') as number,
    require('../../../assets/homeTrial/planet/card-white-4.webp') as number,
    require('../../../assets/homeTrial/planet/card-white-5.webp') as number,
    require('../../../assets/homeTrial/planet/card-white-6.webp') as number,
  ],
  half: [
    require('../../../assets/homeTrial/planet/card-half-1.webp') as number,
    require('../../../assets/homeTrial/planet/card-half-2.webp') as number,
    require('../../../assets/homeTrial/planet/card-half-3.webp') as number,
    require('../../../assets/homeTrial/planet/card-half-4.webp') as number,
    require('../../../assets/homeTrial/planet/card-half-5.webp') as number,
    require('../../../assets/homeTrial/planet/card-half-6.webp') as number,
  ],
  green: [
    require('../../../assets/homeTrial/planet/card-green-1.webp') as number,
    require('../../../assets/homeTrial/planet/card-green-2.webp') as number,
    require('../../../assets/homeTrial/planet/card-green-3.webp') as number,
    require('../../../assets/homeTrial/planet/card-green-4.webp') as number,
    require('../../../assets/homeTrial/planet/card-green-5.webp') as number,
    require('../../../assets/homeTrial/planet/card-green-6.webp') as number,
  ],
};
