// The pictures of Avstånd är tid, the fourth moment of chapter 3: three seconds counted from a
// tree, how far that is at 50, 90 and 110, the free room round the car, and what ice and rain
// take of it. A script of Blender draws each (D-242).
import marginClose from '../../../assets/book/take/margin-close.webp';
import marginGrow from '../../../assets/book/take/margin-grow.webp';
import marginPoint from '../../../assets/book/take/margin-point.webp';
import marginRain from '../../../assets/book/take/margin-rain.webp';
import marginSnow from '../../../assets/book/take/margin-snow.webp';
import marginThree from '../../../assets/book/take/margin-three.webp';
import roomAround from '../../../assets/book/take/room-around.webp';
import roomDoor from '../../../assets/book/take/room-door.webp';
import roomLet from '../../../assets/book/take/room-let.webp';
import roomTail from '../../../assets/book/take/room-tail.webp';
import stopGrounds from '../../../assets/book/take/stop-grounds.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const count: Frame = [0, 0.3, 1, 0.72];
const grow: Frame = [0, 0.32, 1, 0.7];
const room: Frame = [0, 0.36, 1, 0.74];
const door: Frame = [0, 0.32, 1, 0.74];
const snow: Frame = [0, 0.3, 1, 0.72];
const grounds: Frame = [0, 0.3, 1, 0.7];
const rain: Frame = [0, 0.3, 1, 0.7];

export const margins: Take = {
  sets: {
    count: place({ point: marginPoint, three: marginThree, close: marginClose }),
    grow: single(marginGrow),
    room: place({ around: roomAround, tail: roomTail, let: roomLet }),
    door: single(roomDoor),
    snow: single(marginSnow),
    grounds: single(stopGrounds),
    rain: single(marginRain),
  },
  scenes: {
    'three-seconds-behind': {
      opens: [inPlace('count', 'point', count)],
      steps: [
        inPlace('count', 'three', count),
        inPlace('count', 'close', count),
        inSingle('grow', grow),
      ],
    },
    'room-round-the-car': {
      opens: [inPlace('room', 'around', room)],
      steps: [inPlace('room', 'tail', room), inSingle('door', door), inPlace('room', 'let', room)],
    },
    'margins-in-poor-conditions': {
      opens: [inSingle('snow', snow)],
      steps: [inSingle('grounds', grounds), inSingle('rain', rain)],
    },
  },
  lamps: {},
};
