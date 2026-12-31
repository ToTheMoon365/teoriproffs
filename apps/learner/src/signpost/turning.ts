// How the signpost comes to the learner and turns (WP-258). As the app opens,
// the post glides in from afar and the signs swing out from it, one after
// another from the top down. After that a finger turns them round the post,
// and they go softly back when it lets go.
//
// Every sign is one flat picture from straight in front. Its view has its
// middle where the post passes the height of the eyes, so the phone gives the
// picture its right perspective by turning that view, and nothing in 3D runs
// behind it. The native driver moves everything, so that no step of it waits
// for JavaScript.
import { Animated, Easing } from 'react-native';

import type { SignPlace } from './layout';

/** In dp of the sketch: how far the eyes are from the post and how far down the screen, and how far in front of the middle of the post the signs are. */
export const eyes = { away: 868, y: 632 } as const;
const front = 19;

/** How a sign is seen at `x` from the middle of the post, once it has turned by `angle`: how far from the middle, and how large. */
export function seen(x: number, angle: number, size: number): { x: number; large: number } {
  const away = eyes.away * size;
  const large = away / (away + x * Math.sin(angle));
  return { x: (x * Math.cos(angle) + front * size * Math.sin(angle)) * large, large };
}

/** In ms, how long the signpost takes to come, and as shares of that: the way of the post, and when and how long each sign swings. */
export const comingTime = 2100;
const coming = { post: 0.72, shows: 0.1, first: 0.26, apart: 0.056, swing: 0.46 } as const;
/** How far the post comes from, against how far the eyes are from it: straight away, to the right, and to the right as the eyes turn to it. */
const afar = { away: 1.24, side: 0.274, turn: 0.05 } as const;
/** How far a sign swings, in radians. It begins where the learner sees it from its edge. */
const swing = 1.4;
/** Quick at first and then for a long time softly to rest, as in the sketch. */
const soft = Easing.bezier(0.22, 0.9, 0.24, 1);

const steps = 40;
const shares = Array.from({ length: steps + 1 }, (_, step) => step / steps);
type Moving = Animated.AnimatedInterpolation<number>;
/** A value, or a number that goes with one. */
interface Followed {
  interpolate(config: {
    inputRange: number[];
    outputRange: number[];
    extrapolate: 'clamp';
  }): Moving;
}

/** A number that goes with `value` while that goes from `from` to `to`, and stands still outside of them. */
const along = (value: Followed, from: number, to: number, of: (share: number) => number) =>
  value.interpolate({
    inputRange: shares.map((share) => from + (to - from) * share),
    outputRange: shares.map(of),
    extrapolate: 'clamp',
  });

/** How the post comes with its signs. `below` is how far the height of the eyes is under the middle of the screen. */
export function comingStyle(come: Animated.Value, size: number, below: number) {
  const left = (of: (left: number) => number) =>
    along(come, 0, coming.post, (share) => of(1 - soft(share)));
  const large = (far: number) => 1 / (1 + afar.away * far);
  return {
    transform: [
      {
        translateX: left((far) => eyes.away * size * far * (afar.side * large(far) + afar.turn)),
      },
      { translateY: left((far) => below * (1 - large(far))) },
      { scale: left(large) },
    ],
  };
}

/** How much shows of the post as it comes. */
export const postShown = (come: Animated.Value) => along(come, 0, coming.shows, (share) => share);

/** The most that the signs turn under a finger, in radians, and how far it goes for one radian at first, against the width of the screen. */
const pull = { most: 0.62, along: 0.62, end: 1.6 } as const;

/** How far a finger has turned the signs, in radians. They follow it at first, and less and less the farther it goes. */
export function turnedBy(pulled: Animated.Value, width: number) {
  return along(pulled, -pull.end * width, pull.end * width, (share) => {
    const far = ((2 * share - 1) * pull.end) / pull.along;
    return Math.sign(far) * pull.most * (1 - Math.exp(-Math.abs(far) / pull.most));
  });
}

interface Turning {
  place: SignPlace;
  /** Which sign it is from the top of the post. */
  index: number;
  size: number;
  /** How far the signpost has come, and how far a finger has turned the signs. */
  come: Animated.Value;
  turned: Moving;
  /** How much of its own direction the sign has, from 1 on the post to 0 as it faces the learner on the way to its page. */
  direction: Moving;
  /** How far it gives way under the finger, from 0 to 1, and how far that is, in dp. */
  held: Animated.Value;
  gives: number;
}

/** How the picture of a sign is turned in its view. */
export function signStyle({ place, index, size, come, turned, direction, held, gives }: Turning) {
  const from = coming.first + coming.apart * index;
  const own = along(
    come,
    from,
    from + coming.swing,
    (share) => place.direction + place.side * swing * (1 - soft(share)),
  );
  const angle = Animated.add(Animated.multiply(own, direction), turned);
  const most = 1.5;
  return {
    opacity: along(come, from, from + 0.03, (share) => share),
    transform: [
      { perspective: eyes.away * size },
      {
        translateX: Animated.add(
          along(angle, -most, most, (share) => front * size * Math.sin((2 * share - 1) * most)),
          held.interpolate({ inputRange: [0, 1], outputRange: [0, place.side * gives] }),
        ),
      },
      {
        rotateY: angle.interpolate({
          inputRange: [-most, most],
          outputRange: [`${String(-most)}rad`, `${String(most)}rad`],
          extrapolate: 'clamp',
        }),
      },
    ],
  };
}
