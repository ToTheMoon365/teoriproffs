// The pictures of Visa vad du tänker, the fourteenth moment of chapter 4: the indicators
// before a change of lane, the brake lamps seen from behind, the horn, and the hazard lights
// of a car that has stopped. A script of Blender draws each (D-242).
import brakelightOff from '../../../assets/book/take/brakelight-off.webp';
import brakelightOn from '../../../assets/book/take/brakelight-on.webp';
import brakelightOpen from '../../../assets/book/take/brakelight-open.webp';
import hornBeam from '../../../assets/book/take/horn-beam.webp';
import hornOpen from '../../../assets/book/take/horn-open.webp';
import hornShort from '../../../assets/book/take/horn-short.webp';
import intentBeside from '../../../assets/book/take/intent-beside.webp';
import intentBlink from '../../../assets/book/take/intent-blink.webp';
import intentLook from '../../../assets/book/take/intent-look.webp';
import intentOpen from '../../../assets/book/take/intent-open.webp';
import intentStillOn from '../../../assets/book/take/intent-still-on.webp';
import strandedBlink from '../../../assets/book/take/stranded-blink.webp';
import strandedExcuse from '../../../assets/book/take/stranded-excuse.webp';
import strandedOpen from '../../../assets/book/take/stranded-open.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const aim: Frame = [0, 0.36, 1, 0.78];
const behind: Frame = [0, 0.36, 1, 0.78];
const horn: Frame = [0, 0.36, 1, 0.78];
const stranded: Frame = [0, 0.36, 1, 0.78];

export const intent: Take = {
  sets: {
    aim: place({
      open: intentOpen,
      look: intentLook,
      blink: intentBlink,
      beside: intentBeside,
      on: intentStillOn,
    }),
    behind: place({ open: brakelightOpen, brake: brakelightOn, motor: brakelightOff }),
    horn: place({ open: hornOpen, short: hornShort, beam: hornBeam }),
    stranded: place({ open: strandedOpen, blink: strandedBlink, excuse: strandedExcuse }),
  },
  scenes: {
    'a-car-that-will-change-lanes': {
      opens: [inPlace('aim', 'open', aim)],
      steps: [
        inPlace('aim', 'look', aim),
        inPlace('aim', 'blink', aim),
        inPlace('aim', 'beside', aim),
        inPlace('aim', 'on', aim),
      ],
    },
    'a-car-that-slows-down': {
      opens: [inPlace('behind', 'open', behind)],
      steps: [inPlace('behind', 'brake', behind), inPlace('behind', 'motor', behind)],
    },
    'a-car-that-backs-out': {
      opens: [inPlace('horn', 'open', horn)],
      steps: [inPlace('horn', 'short', horn), inPlace('horn', 'beam', horn)],
    },
    'a-car-that-has-stopped': {
      opens: [inPlace('stranded', 'open', stranded)],
      steps: [inPlace('stranded', 'blink', stranded), inPlace('stranded', 'excuse', stranded)],
    },
  },
  lamps: {},
};
