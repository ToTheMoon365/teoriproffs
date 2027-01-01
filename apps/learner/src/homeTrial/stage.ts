// The stage that the pictures of the new Homes were drawn on, an iPhone 15,
// and how it lies on another phone (WP-257): it covers the screen, in the
// middle of its width and on its bottom edge, so that the scene, the button and
// the flag keep their places against each other.
import { useSafeAreaFrame } from 'react-native-safe-area-context';

/** The size of the stage, in dp. */
export const stageSize = { width: 393, height: 852 } as const;

export interface Placed {
  /** How many dp of the screen one dp of the stage takes. */
  scale: number;
  /** Where the corner of the stage lies on the screen, in dp. It may be outside the screen. */
  left: number;
  top: number;
  /** The size of the screen, in dp. */
  width: number;
  height: number;
}

export function placeStage(width: number, height: number): Placed {
  const scale = Math.max(width / stageSize.width, height / stageSize.height);
  return {
    scale,
    left: (width - scale * stageSize.width) / 2,
    top: height - scale * stageSize.height,
    width,
    height,
  };
}

/** The stage on this phone. The whole screen counts, also what lies under the phone's own bars. */
export function useStage(): Placed {
  const { width, height } = useSafeAreaFrame();
  return placeStage(width, height);
}

/** From 0 at `from` to 1 at `to`, soft at both ends. */
export function smooth(from: number, to: number, x: number): number {
  'worklet';
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** The rest of a division that is never below 0. */
export function mod(x: number, n: number): number {
  'worklet';
  return ((x % n) + n) % n;
}
