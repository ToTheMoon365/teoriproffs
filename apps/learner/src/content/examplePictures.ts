// Examples of how a question looks with a picture of its own, as the PO asked
// to see on 2026-12-31: pictures of Teorikunskap that show what the question is
// about, cut to its size. They go as soon as the questions have their own
// (WP-147).
import type { ImageSourcePropType } from 'react-native';

import inTheDark from '../../assets/examples/a-car-at-the-edge-in-the-dark.webp';
import nearZebra from '../../assets/examples/a-car-close-to-a-zebra.webp';
import farAhead from '../../assets/examples/a-red-car-far-ahead.webp';
import beforeZebra from '../../assets/examples/a-van-close-to-a-zebra.webp';
import beforeCrossing from '../../assets/examples/a-yellow-car-before-a-crossing.webp';
import roofBox from '../../assets/examples/car-with-a-roof-box.webp';
import glasses from '../../assets/examples/glasses-beside-a-car-key.webp';
import lamps from '../../assets/examples/lamps-that-come-closer.webp';
import fromTheRight from '../../assets/examples/two-cars-at-a-crossing.webp';
import tyre from '../../assets/examples/tyre-in-snow.webp';

/** Each example by the ID of its question, which also names its file. */
export const examplePictures: Readonly<Record<string, ImageSourcePropType>> = {
  'se-b-q-0001': fromTheRight,
  'se-b-q-0128': roofBox,
  'se-b-q-0136': glasses,
  'se-b-q-0016': beforeZebra,
  'se-b-q-0145': tyre,
  'se-b-q-0242': lamps,
  'se-b-q-0007': inTheDark,
  'se-b-q-0211': farAhead,
  'se-b-q-0018': nearZebra,
  'se-b-q-0030': beforeCrossing,
};

/** The width of each divided by its height. */
export const exampleAspect = 16 / 9;
