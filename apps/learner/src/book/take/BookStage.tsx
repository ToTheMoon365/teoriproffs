// The picture beside the words (D-242): it comes up with the page, stays at the top while
// one reads what it shows, and goes with the last of it. It has no frame. Its foot melts
// into the page, and the words that have been read fade away under it. It waits until the
// title of a step has come up close to it, turns to what that is about, and stands still.
import { Animated, StyleSheet } from 'react-native';

import { day, night } from '../read/looks';

import type { Sight } from './camera';
import { Melt, StagePicture } from './StagePicture';
import type { Take } from './take';
import type { Turning } from './turns';

/** How far the words fade under the picture, in dp. */
const fadeUnder = 28;

/** Where a picture stands on the page: it comes up with it, stays from `rests` to `leaves`, and goes. */
export interface Stand {
  readonly rests: number;
  readonly leaves: number;
}

export function BookStage({
  take,
  picture: { first, turns },
  point,
  scroll,
  stand: { rests, leaves },
  sight,
  window,
}: {
  take: Take;
  picture: Turning;
  /** How far the picture has come through its shots. */
  point: Animated.Value;
  scroll: Animated.Value;
  stand: Stand;
  sight: Sight;
  /** The height of the page on the phone, from whose foot the picture comes. */
  window: number;
}) {
  const { width, height } = sight;
  const shots = [first, ...turns.map(({ shot }) => shot)];
  const { ground } = shots.some(({ set }) => take.sets[set]?.night === true) ? night : day;
  const whole = height + fadeUnder;
  const comes = Math.max(rests, 1);
  const stands = {
    transform: [
      {
        translateY: scroll.interpolate({
          inputRange: [comes - window, comes, Math.max(leaves, comes + 1), leaves + whole + 1],
          outputRange: [rests > 0 ? window : 0, 0, 0, -whole],
          extrapolate: 'clamp',
        }),
      },
    ],
  };
  return (
    <Animated.View
      style={[styles.stage, { width, height: whole }, stands]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="book-stage"
    >
      <StagePicture take={take} shots={shots} point={point} sight={sight} ground={ground} />
      <Melt colour={ground} width={width} top={height - 1} deep={fadeUnder + 1} stops={overWords} />
    </Animated.View>
  );
}

/** How much of the page lies over the words, from the foot of the picture down. */
const overWords = [
  [0, 1],
  [0.3, 0.86],
  [1, 0],
] as const;

const styles = StyleSheet.create({
  stage: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
