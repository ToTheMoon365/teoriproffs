// The take of Bakom ratten, the first moment of the book: the driver's place in
// a car that is cut open, the instrument at dusk, an automatic and a manual side by
// side, the feet as the driver sees them, and a car on a hill. A script of Blender
// draws each picture, and says which part of its place it shows (D-241, D-242).
import feetClutch from '../../../assets/book/take/feet-clutch.webp';
import feetGas from '../../../assets/book/take/feet-gas.webp';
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

import { lampColours } from './lampColours';
import { closeTo, type Frame, type Shot, type Take } from './take';

const seat = {
  cabin: [0.2609, 0.302, 0.7209, 0.762],
  seat: [0.3453, 0.3746, 0.7053, 0.7346],
  wheel: [0.3761, 0.3809, 0.6261, 0.6309],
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
const wheelOnHill: Frame = [0.2, 0.3, 0.72, 0.82];

const inSeat = (picture: keyof typeof seat): Shot => ({
  set: 'seat',
  picture,
  pose: closeTo(seat[picture]),
});
const lamp = (picture: keyof typeof lamps, light: keyof typeof lampColours): Shot => ({
  set: 'lamps',
  picture,
  pose: closeTo(lamps[picture], 1.12),
  light: lampColours[light],
});

export const controls: Take = {
  sets: {
    seat: {
      base: 'wide',
      night: false,
      pictures: {
        wide: { source: seatWide },
        // The same car from the same place, before the camera goes in to the driver.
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
      pictures: { clutch: { source: feetClutch }, gas: { source: feetGas } },
    },
    hill: {
      base: 'wide',
      night: false,
      pictures: { wide: { source: hillWide }, wheel: { source: hillWheel, frame: wheelOnHill } },
    },
  },
  shots: [
    { set: 'seat', picture: 'whole', pose: { x: 0.485, y: 0.5, zoom: 1.02 } },
    // The driver's place, in the order in which one sets it.
    inSeat('cabin'),
    inSeat('seat'),
    inSeat('wheel'),
    inSeat('head'),
    inSeat('belt'),
    inSeat('mirrors'),
    // The lamps: all of them as the car starts, and then colour by colour.
    { set: 'lamps', picture: 'start', pose: { x: 0.5, y: 0.47, zoom: 1.08 } },
    lamp('red', 'red'),
    lamp('amber', 'amber'),
    lamp('green', 'green'),
    lamp('blue', 'blue'),
    { set: 'lamps', picture: 'wide', pose: { x: 0.5, y: 0.45, zoom: 1.04 } },
    { ...lamp('brake', 'red'), light: undefined },
    {
      night: true,
      lamps: [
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
    // An automatic and a manual, and what the feet do.
    { set: 'gears', picture: 'both', pose: { x: 0.5, y: 0.5, zoom: 1.12 } },
    { set: 'gears', pose: closeTo(gears.auto), turns: ['p', 'r', 'n', 'd'] },
    { set: 'gears', picture: 'manual', pose: closeTo(gears.manual) },
    { set: 'feet', picture: 'clutch', pose: { x: 0.46, y: 0.44, zoom: 1.12 } },
    { set: 'feet', picture: 'gas', pose: { x: 0.52, y: 0.44, zoom: 1.12 } },
    { set: 'gears', picture: 'd', pose: closeTo(gears.auto, 1.2) },
    // The car that one leaves.
    { set: 'gears', picture: 'key', pose: closeTo(gears.key) },
    { set: 'gears', picture: 'park', pose: closeTo(gears.park) },
    { set: 'hill', picture: 'wheel', pose: closeTo(wheelOnHill) },
    {
      rounds: [
        { set: 'seat', picture: 'seat', x: 0.55, y: 0.36, zoom: 1.5 },
        { set: 'lamps', picture: 'start', x: 0.5, y: 0.46, zoom: 1.25 },
        { set: 'lamps', picture: 'brake', x: 0.5, y: 0.39, zoom: 2.6 },
        { set: 'gears', picture: 'park', x: 0.5, y: 0.42, zoom: 2.2 },
      ],
    },
  ],
};
