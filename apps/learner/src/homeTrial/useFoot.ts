import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFit } from '../design/fit';

import { footSizes } from './BigButton';
import { useStage } from './stage';

/**
 * Where the foot of a new Home stands on this phone, in dp from the bottom of
 * the screen: where the stage has it, or higher when the phone's own bar needs
 * the room.
 */
export function useFoot(): { bottom: number; top: number } {
  const { scale } = useStage();
  const fit = useFit();
  const { bottom } = useSafeAreaInsets();
  const from = Math.max(26 * scale, bottom + 4);
  return {
    bottom: from,
    top: from + (footSizes.quiet + footSizes.apart + footSizes.button) * fit,
  };
}
