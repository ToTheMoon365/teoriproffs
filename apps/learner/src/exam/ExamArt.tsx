import { Image } from 'react-native';

import watch from '../../assets/cards/small/watch.webp';
import { useFit } from '../design/fit';

/** In dp at a fit of 1. Its picture has some air round the watch. */
const size = 64;

/** The stopwatch of Prov over the title of a sheet of the exam. */
export function ExamArt() {
  const fit = useFit();
  return (
    <Image
      source={watch}
      fadeDuration={0}
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ width: size * fit, height: size * fit, marginStart: -6 * fit }}
    />
  );
}
