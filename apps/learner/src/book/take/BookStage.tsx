// The picture beside the words (D-242): it comes up with the page, stays at the top while
// one reads what it shows, and goes with the last of it. It has no frame. Its foot melts
// into the page, and the words that have been read fade away under it. It waits until the
// title of a step has come up close to it, glides to what that is about, and stands still.
import { Animated, StyleSheet } from 'react-native';

import { day, night } from '../read/looks';

import type { Sight } from './camera';
import { useGlide, type Turn } from './glide';
import { Melt, namesOf, StagePicture } from './StagePicture';
import type { Shot, Take } from './take';

/** How far the words fade under the picture, in dp. */
const fadeUnder = 28;

/** Where a picture stands on the page: it comes up with it, stays from `rests` to `leaves`, and goes. */
export interface Stand {
  readonly rests: number;
  readonly leaves: number;
}

export function BookStage({
  take,
  first,
  turns,
  scroll,
  place,
  stand: { rests, leaves },
  sight,
  window,
  still,
}: {
  take: Take;
  first: Shot;
  turns: readonly Turn[];
  scroll: Animated.Value;
  /** Where the scroll was when the picture came near. */
  place: number;
  stand: Stand;
  sight: Sight;
  /** The height of the page on the phone, from whose foot the picture comes. */
  window: number;
  /** Whether the learner has asked for less motion: the picture then changes without a glide. */
  still: boolean;
}) {
  const { width, height } = sight;
  const glide = useGlide({ first, turns, scroll, place, sight, still });
  const names = namesOf(take, [first, ...turns.map(({ shot }) => shot)]);
  const { ground } = Object.keys(names).some((set) => take.sets[set]?.night === true) ? night : day;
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
      <StagePicture take={take} names={names} glide={glide} sight={sight} ground={ground} />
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
