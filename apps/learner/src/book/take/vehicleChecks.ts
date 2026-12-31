// The pictures of Ett varv runt bilen, the second moment of the book: one lap round the car,
// its brake lights on the wall of a garage, what lies under the bonnet, the foot on the brake,
// and a car that may not be driven. A script of Blender draws each picture (D-242).
import station from '../../../assets/book/take/ban-station.webp';
import tow from '../../../assets/book/take/ban-tow.webp';
import bayBrake from '../../../assets/book/take/bay-brake.webp';
import bayCoolant from '../../../assets/book/take/bay-coolant.webp';
import bayElectric from '../../../assets/book/take/bay-electric.webp';
import bayOil from '../../../assets/book/take/bay-oil.webp';
import stick from '../../../assets/book/take/bay-stick.webp';
import bayWasher from '../../../assets/book/take/bay-washer.webp';
import bayWide from '../../../assets/book/take/bay-wide.webp';
import feetBrake from '../../../assets/book/take/feet-brake.webp';
import lapFront from '../../../assets/book/take/lap-front.webp';
import lapGlass from '../../../assets/book/take/lap-glass.webp';
import lapGround from '../../../assets/book/take/lap-ground.webp';
import lapLamp from '../../../assets/book/take/lap-lamp.webp';
import lapLap from '../../../assets/book/take/lap-lap.webp';
import lapPlate from '../../../assets/book/take/lap-plate.webp';
import lapTyre from '../../../assets/book/take/lap-tyre.webp';
import lapWide from '../../../assets/book/take/lap-wide.webp';
import rearTwo from '../../../assets/book/take/rear-two.webp';
import garage from '../../../assets/book/take/wall-garage.webp';
import mirror from '../../../assets/book/take/wall-mirror.webp';

import { inSeat, seat } from './seat';
import { inSingle, single } from './single';
import type { Frame, Shot, Take } from './take';

const lap = {
  front: [0.4387, 0.307, 0.9387, 0.807],
  lamp: [0.4113, 0.3936, 0.7513, 0.7336],
  glass: [0.2003, 0.1641, 0.7603, 0.7241],
  tyre: [0.3197, 0.4068, 0.6797, 0.7668],
  plate: [0.5538, 0.4181, 0.8938, 0.7581],
  ground: [0.3907, 0.4226, 0.8507, 0.8826],
} as const satisfies Record<string, Frame>;
const bay = {
  washer: [0.4386, 0.4383, 0.7586, 0.7583],
  coolant: [0.5357, 0.4076, 0.8557, 0.7276],
  brake: [0.5376, 0.3232, 0.8376, 0.6232],
  oil: [0.2772, 0.3719, 0.6372, 0.7319],
  electric: [0.1376, 0.2278, 0.7576, 0.8478],
} as const satisfies Record<string, Frame>;

const onLap = (picture: keyof typeof lap | 'lap' | 'wide', sees: Frame): Shot => ({
  set: 'lap',
  picture,
  sees,
});
const inBay = (picture: keyof typeof bay | 'wide', sees: Frame): Shot => ({
  set: 'bay',
  picture,
  sees,
});

export const vehicleChecks: Take = {
  sets: {
    lap: {
      base: 'wide',
      night: false,
      pictures: {
        wide: { source: lapWide },
        // The learner walks round the car.
        lap: { source: lapLap },
        front: { source: lapFront, frame: lap.front },
        lamp: { source: lapLamp, frame: lap.lamp },
        glass: { source: lapGlass, frame: lap.glass },
        tyre: { source: lapTyre, frame: lap.tyre },
        plate: { source: lapPlate, frame: lap.plate },
        ground: { source: lapGround, frame: lap.ground },
      },
    },
    garage: single(garage),
    mirror: single(mirror),
    rear: single(rearTwo),
    bay: {
      base: 'wide',
      night: false,
      pictures: {
        wide: { source: bayWide },
        washer: { source: bayWasher, frame: bay.washer },
        coolant: { source: bayCoolant, frame: bay.coolant },
        brake: { source: bayBrake, frame: bay.brake },
        oil: { source: bayOil, frame: bay.oil },
        electric: { source: bayElectric, frame: bay.electric },
      },
    },
    stick: single(stick),
    brake: single(feetBrake),
    seat,
    station: single(station),
    tow: single(tow),
  },
  scenes: {
    // One lap, and what one looks at on the way.
    'walk-around': {
      opens: [onLap('lap', [0.07, 0.33, 0.97, 0.75])],
      steps: [
        onLap('lamp', [0.45, 0.47, 0.72, 0.65]),
        onLap('glass', [0.215, 0.325, 0.72, 0.58]),
        onLap('tyre', [0.385, 0.49, 0.62, 0.68]),
        onLap('plate', [0.6, 0.5, 0.85, 0.66]),
        onLap('ground', [0.47, 0.54, 0.78, 0.74]),
      ],
    },
    // The lamps, and the glow of the brake lights: on the wall and in the mirror.
    'checking-lights': {
      opens: [inSingle('garage', [0.02, 0.28, 0.99, 0.8])],
      steps: [
        onLap('front', [0.47, 0.4, 0.88, 0.66]),
        inSingle('garage', [0.3, 0.29, 0.98, 0.7]),
        inSingle('mirror', [0.33, 0.22, 0.95, 0.52]),
        inSingle('rear', [0.12, 0.37, 0.92, 0.62]),
      ],
    },
    // The bonnet is up, and the camera goes from cap to cap.
    'under-the-bonnet': {
      opens: [inBay('wide', [0.13, 0.24, 0.92, 0.79])],
      steps: [
        inBay('wide', [0.22, 0.39, 0.79, 0.66]),
        inBay('washer', [0.47, 0.51, 0.73, 0.68]),
        inBay('coolant', [0.56, 0.47, 0.82, 0.65]),
        inBay('brake', [0.56, 0.39, 0.81, 0.56]),
        inBay('oil', [0.32, 0.46, 0.6, 0.65]),
        inSingle('stick', [0.1, 0.36, 0.95, 0.62]),
        inBay('electric', [0.2, 0.38, 0.75, 0.66]),
      ],
    },
    // The foot on the brake, the hands on the wheel, and a look in the mirror.
    'brakes-and-steering': {
      opens: [inSingle('brake', [0.06, 0.24, 0.8, 0.72])],
      steps: [
        inSingle('brake', [0.28, 0.32, 0.8, 0.62]),
        inSingle('brake', [0.06, 0.24, 0.8, 0.72]),
        inSeat('wheel', [0.37, 0.4, 0.66, 0.565]),
        inSeat('mirrors', [0.23, 0.375, 0.66, 0.56]),
      ],
    },
    // The only way that is allowed, and the one that is not driven at all.
    'not-allowed-to-drive': {
      opens: [inSingle('station', [0, 0.17, 1, 0.77])],
      steps: [inSingle('station', [0, 0.17, 1, 0.77]), inSingle('tow', [0.1, 0.36, 0.97, 0.72])],
    },
  },
  lamps: {},
};
