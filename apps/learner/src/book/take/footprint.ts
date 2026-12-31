// The pictures of Bilens avtryck, the first moment of chapter 2: a small planet with a car on
// it, the exhaust pipe with its gases as balls, a garage with its door shut, a studded tyre, a
// street in the spring, a home at a road in the night, and a cut through the ground from a wet
// car to a lake. A script of Blender draws each (D-242).
import dustClear from '../../../assets/book/take/dust-clear.webp';
import dustSpring from '../../../assets/book/take/dust-spring.webp';
import dustStud from '../../../assets/book/take/dust-stud.webp';
import gasAll from '../../../assets/book/take/gas-all.webp';
import gasCo from '../../../assets/book/take/gas-co.webp';
import gasGarage from '../../../assets/book/take/gas-garage.webp';
import gasHc from '../../../assets/book/take/gas-hc.webp';
import gasNox from '../../../assets/book/take/gas-nox.webp';
import globeGas from '../../../assets/book/take/globe-gas.webp';
import globeShare from '../../../assets/book/take/globe-share.webp';
import globeStill from '../../../assets/book/take/globe-still.webp';
import globeWarm from '../../../assets/book/take/globe-warm.webp';
import noiseSoft from '../../../assets/book/take/noise-soft.webp';
import noiseStill from '../../../assets/book/take/noise-still.webp';
import noiseTyre from '../../../assets/book/take/noise-tyre.webp';
import noiseWake from '../../../assets/book/take/noise-wake.webp';
import washGrass from '../../../assets/book/take/wash-grass.webp';
import washHall from '../../../assets/book/take/wash-hall.webp';
import washStreet from '../../../assets/book/take/wash-street.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const globe: Frame = [0.08, 0.24, 0.92, 0.62];
const air: Frame = [0, 0.22, 1, 0.66];
const pipe: Frame = [0.02, 0.26, 0.98, 0.66];
const garage: Frame = [0, 0.24, 1, 0.72];
const stud: Frame = [0.06, 0.28, 0.98, 0.7];
const street: Frame = [0, 0.2, 1, 0.66];
const night: Frame = [0, 0.29, 1, 0.74];
const tyres: Frame = [0.04, 0.34, 0.96, 0.7];
const wash: Frame = [0, 0.32, 1, 0.72];

export const footprint: Take = {
  sets: {
    globe: place({ still: globeStill, gas: globeGas, warm: globeWarm, share: globeShare }),
    pipe: place({ all: gasAll, co: gasCo, hc: gasHc, nox: gasNox }),
    garage: single(gasGarage),
    stud: single(dustStud),
    street: place({ dust: dustSpring, clear: dustClear }),
    night: place({ still: noiseStill, wake: noiseWake, soft: noiseSoft }),
    tyres: single(noiseTyre),
    wash: place({ street: washStreet, hall: washHall, grass: washGrass }),
  },
  scenes: {
    'small-planet': {
      opens: [inPlace('globe', 'still', globe)],
      steps: [
        inPlace('globe', 'gas', globe),
        inPlace('globe', 'warm', air),
        inPlace('globe', 'share', globe),
      ],
    },
    'exhaust-gases': {
      opens: [inPlace('pipe', 'all', pipe)],
      steps: [
        {
          ...inPlace('pipe', 'all', pipe),
          rows: [
            inPlace('pipe', 'co', pipe),
            inPlace('pipe', 'hc', pipe),
            inPlace('pipe', 'nox', pipe),
          ],
        },
        inSingle('garage', garage),
      ],
    },
    'studs-and-dust': {
      opens: [inSingle('stud', stud)],
      steps: [inPlace('street', 'dust', street), inPlace('street', 'clear', street)],
    },
    'noise-at-night': {
      opens: [inPlace('night', 'still', night)],
      steps: [
        inPlace('night', 'wake', night),
        inSingle('tyres', tyres),
        inPlace('night', 'soft', night),
      ],
    },
    'wash-water': {
      opens: [inPlace('wash', 'street', wash)],
      steps: [inPlace('wash', 'hall', wash), inPlace('wash', 'grass', wash)],
    },
  },
  lamps: {},
};
