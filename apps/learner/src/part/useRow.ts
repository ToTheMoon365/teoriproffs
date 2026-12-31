// A row that a finger draws past, one thing at a time (WP-258): the road signs
// along the road, and the cards of a deck.
//
// The finger is followed on the phone's own thread (Reanimated), and the row
// comes to rest as a soft spring that goes on with the speed of the finger.
// That thread only rolls an empty list along (`scrollTo`). Everything that is
// drawn follows the list with the native driver (`at`), so that no picture
// waits for JavaScript or for a new layout.
import { useCallback, useState } from 'react';
import { Animated, type ScrollView } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  Easing,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { native } from './motion';
import { farthest, stride } from './rowPlaces';
import { swipeTo } from './swipe';

/** How the row comes to rest after a finger: a spring, and how much of the finger's speed it takes over, for each thing that is left and at least, in things a second. */
const settling = { stiffness: 86, damping: 18, mass: 1 } as const;
const speeds = { forWay: 11, least: 0.6 } as const;
/** How much the row gives past the next thing, and past the ends of a row that has them. */
const give = 0.16;
/** So near its place, in things, the row has come to rest to the eye. */
const nearly = 0.02;
/** In ms: the row walks to the next thing after a tap. */
const walks = 520;

interface RowRequest {
  /** The place that is in front as the row begins, and the first and the last that a finger can come to. */
  start: number;
  first: number;
  last: number;
  /** How far a finger goes from one thing to the next, in dp. */
  reach: number;
  /** Whether a finger may take the row. */
  enabled: boolean;
  /** Another place is the nearest to the front now, while the row still moves. */
  onPass: (place: number) => void;
  /** The row has come to rest with this place in front. */
  onSettle: (place: number) => void;
  /** A finger takes the row. */
  onTouch?: () => void;
}

const nothing = () => undefined;

export function useRow({
  start,
  first,
  last,
  reach,
  enabled,
  onPass,
  onSettle,
  onTouch = nothing,
}: RowRequest) {
  const still = useReducedMotion();
  const list = useAnimatedRef<ScrollView>();
  const [gone] = useState(() => native((start + farthest) * stride));
  /** How far the row has gone, in things, which everything drawn follows. */
  const [at] = useState(() => Animated.subtract(Animated.divide(gone, stride), farthest));
  const [follow] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { x: gone } } }], { useNativeDriver: true }),
  );
  // The same on the thread of the finger, and the place that the row goes to.
  const along = useSharedValue(start);
  const goal = useSharedValue(start);
  /** Where the row was as a finger took it, and the place that it was at or on its way to. */
  const taken = useSharedValue({ at: start, place: start });
  useAnimatedReaction(
    () => along.get(),
    (now, before) => {
      if (now !== before) scrollTo(list, (now + farthest) * stride, 0, false);
    },
  );
  useAnimatedReaction(
    () => Math.round(along.get()),
    (now, before) => {
      if (before === null || Math.abs(now - before) !== 1) return;
      scheduleOnRN(onPass, now);
    },
  );
  useAnimatedReaction(
    () => (Math.abs(along.get() - goal.get()) < nearly ? goal.get() : undefined),
    (now, before) => {
      if (now !== undefined && now !== before) scheduleOnRN(onSettle, now);
    },
  );
  const finger = usePanGesture({
    enabled,
    activeOffsetX: [-8, 8],
    failOffsetY: [-20, 20],
    onActivate: () => {
      'worklet';
      taken.set({ at: along.get(), place: Math.round(goal.get()) });
      scheduleOnRN(onTouch);
    },
    onUpdate: ({ translationX }) => {
      'worklet';
      const { at: from, place } = taken.get();
      const to = from - translationX / reach;
      const least = Math.max(first, place - 1);
      const most = Math.min(last, place + 1);
      along.set(
        to < least ? least - (least - to) * give : to > most ? most + (to - most) * give : to,
      );
    },
    onDeactivate: ({ velocityX }) => {
      'worklet';
      const now = along.get();
      const speed = -velocityX / reach;
      const to = swipeTo(taken.get().place, now, speed, first, last);
      const most = speeds.forWay * Math.abs(to - now) + speeds.least;
      goal.set(to);
      along.set(
        still
          ? to
          : withSpring(to, { ...settling, velocity: Math.max(-most, Math.min(most, speed)) }),
      );
    },
  });

  /** Another place is in front at once. */
  const jump = useCallback(
    (to: number) => {
      goal.set(to);
      along.set(to);
    },
    [goal, along],
  );
  /** The row walks to another place. */
  const walk = useCallback(
    (to: number) => {
      goal.set(to);
      along.set(
        still ? to : withTiming(to, { duration: walks, easing: Easing.bezier(0.38, 0, 0.18, 1) }),
      );
    },
    [still, goal, along],
  );
  /** The row stands straight again in this place, where a finger may just have left it. */
  const straighten = useCallback(
    (to: number, duration: number) => {
      along.set(withTiming(to, { duration }));
    },
    [along],
  );
  return { list, follow, at, finger, jump, walk, straighten };
}

export type RowMoves = ReturnType<typeof useRow>;
