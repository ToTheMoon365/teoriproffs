// The driver's place in a car that is cut open, which the lessons share (D-242). A script of
// Blender draws each picture, and says which part of the place it shows.
import seatBelt from '../../../assets/book/take/seat-belt.webp';
import seatCabin from '../../../assets/book/take/seat-cabin.webp';
import seatHead from '../../../assets/book/take/seat-head.webp';
import seatMirrors from '../../../assets/book/take/seat-mirrors.webp';
import seatSeat from '../../../assets/book/take/seat-seat.webp';
import seatWheel from '../../../assets/book/take/seat-wheel.webp';
import seatWhole from '../../../assets/book/take/seat-whole.webp';
import seatWide from '../../../assets/book/take/seat-wide.webp';

import type { Frame, Shot, TakeSet } from './take';

const frames = {
  cabin: [0.2609, 0.302, 0.7209, 0.762],
  seat: [0.3453, 0.3746, 0.7053, 0.7346],
  wheel: [0.3961, 0.3855, 0.6461, 0.6355],
  head: [0.5046, 0.3435, 0.7246, 0.5635],
  belt: [0.4147, 0.3778, 0.7047, 0.6678],
  mirrors: [0.2317, 0.2597, 0.6517, 0.6797],
} as const satisfies Record<string, Frame>;

export const seat: TakeSet = {
  base: 'wide',
  night: false,
  pictures: {
    wide: { source: seatWide },
    // The same car from the same place, before it opens.
    whole: { source: seatWhole },
    cabin: { source: seatCabin, frame: frames.cabin },
    seat: { source: seatSeat, frame: frames.seat },
    wheel: { source: seatWheel, frame: frames.wheel },
    head: { source: seatHead, frame: frames.head },
    belt: { source: seatBelt, frame: frames.belt },
    mirrors: { source: seatMirrors, frame: frames.mirrors },
  },
};

/** What must be in sight: a part of the place that the picture shows. */
export const inSeat = (picture: keyof typeof frames, sees: Frame): Shot => ({
  set: 'seat',
  picture,
  sees,
});
