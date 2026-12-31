// The pictures of El, bensin eller gas?, the third moment of chapter 2: a cut through the
// ground with its oil, three fuels and what they are made of, the marks by the fuel cap,
// electric cars and hybrids that one looks through, and a red house with a box to charge from.
// A script of Blender draws each (D-242).
import capOld from '../../../assets/book/take/cap-old.webp';
import capStill from '../../../assets/book/take/cap-still.webp';
import dualEmpty from '../../../assets/book/take/dual-empty.webp';
import dualPlug from '../../../assets/book/take/dual-plug.webp';
import dualSelf from '../../../assets/book/take/dual-self.webp';
import dualStill from '../../../assets/book/take/dual-still.webp';
import fuelThree from '../../../assets/book/take/fuel-three.webp';
import markB7 from '../../../assets/book/take/mark-b7.webp';
import markCng from '../../../assets/book/take/mark-cng.webp';
import markE10 from '../../../assets/book/take/mark-e10.webp';
import markStill from '../../../assets/book/take/mark-still.webp';
import oilCycle from '../../../assets/book/take/oil-cycle.webp';
import oilStill from '../../../assets/book/take/oil-still.webp';
import plugBox from '../../../assets/book/take/plug-box.webp';
import plugCord from '../../../assets/book/take/plug-cord.webp';
import plugFast from '../../../assets/book/take/plug-fast.webp';
import plugTwo from '../../../assets/book/take/plug-two.webp';
import plugWall from '../../../assets/book/take/plug-wall.webp';
import voltBrake from '../../../assets/book/take/volt-brake.webp';
import voltCold from '../../../assets/book/take/volt-cold.webp';
import voltGas from '../../../assets/book/take/volt-gas.webp';
import voltStill from '../../../assets/book/take/volt-still.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const earth: Frame = [0, 0.27, 1, 0.67];
const made: Frame = [0, 0.35, 1, 0.67];
const cap: Frame = [0.1, 0.32, 0.9, 0.67];
const mark: Frame = [0, 0.36, 1, 0.66];
const volt: Frame = [0.02, 0.33, 1, 0.67];
const home: Frame = [0.02, 0.34, 1, 0.68];
const wall: Frame = [0.1, 0.22, 0.9, 0.64];
const fast: Frame = [0, 0.32, 1, 0.7];
const two: Frame = [0, 0.3, 1, 0.68];
const dual: Frame = [0, 0.33, 1, 0.67];

export const energy: Take = {
  sets: {
    earth: place({ still: oilStill, cycle: oilCycle }),
    made: single(fuelThree),
    cap: place({ still: capStill, old: capOld }),
    mark: place({ still: markStill, round: markE10, square: markB7, corner: markCng }),
    volt: place({ still: voltStill, brake: voltBrake, cold: voltCold, gas: voltGas }),
    home: place({ still: plugBox, cord: plugCord }),
    wall: single(plugWall),
    fast: single(plugFast),
    two: single(plugTwo),
    dual: place({ still: dualStill, self: dualSelf, plug: dualPlug, empty: dualEmpty }),
  },
  scenes: {
    'oil-in-the-rock': {
      opens: [inPlace('earth', 'still', earth)],
      steps: [inPlace('earth', 'cycle', earth), inSingle('made', made)],
    },
    'label-by-the-fuel-cap': {
      opens: [inPlace('cap', 'still', cap)],
      steps: [
        {
          ...inPlace('mark', 'still', mark),
          rows: [
            inPlace('mark', 'round', mark),
            inPlace('mark', 'square', mark),
            inPlace('mark', 'corner', mark),
          ],
        },
        inPlace('cap', 'old', cap),
      ],
    },
    'inside-an-electric-car': {
      opens: [inPlace('volt', 'still', volt)],
      steps: [
        inPlace('volt', 'brake', volt),
        inPlace('volt', 'cold', volt),
        inPlace('volt', 'gas', volt),
      ],
    },
    'charging-at-home': {
      opens: [inPlace('home', 'still', home)],
      steps: [
        inSingle('wall', wall),
        inPlace('home', 'cord', home),
        inSingle('fast', fast),
        inSingle('two', two),
      ],
    },
    'inside-a-hybrid': {
      opens: [inPlace('dual', 'still', dual)],
      steps: [
        inPlace('dual', 'self', dual),
        inPlace('dual', 'plug', dual),
        inPlace('dual', 'empty', dual),
      ],
    },
  },
  lamps: {},
};
