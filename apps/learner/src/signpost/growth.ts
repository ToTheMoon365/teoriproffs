// The way from a sign to its page and back (WP-258). The sign comes off the
// post, takes the colour of its page and grows until it fills the screen, and
// nothing else moves. Then the page shows in that colour. On the way back it
// fades out into the colour, which goes back into the sign.
//
// Only positions, sizes, corners and how much shows of a thing change, with
// React Native's own Animated and its native driver, so that the phone draws
// every step by itself while the page is being built. A thing cannot change
// its width or height that way. The size of the card is one scale, and its
// lower edge a frame that goes down over it.
import { Animated, Easing } from 'react-native';

import type { Place } from './layout';

/** What a page grows out of. */
export interface Opening {
  /** Where it stands on the screen, and how round its corners are. */
  from: Place;
  round: number;
  screen: { width: number; height: number };
  /** Its own colour, and the colour that it takes before the page shows in it. */
  colour: string;
  page: string;
  /** Whether it grows only once there is a page, since a popup may come instead. */
  waits?: boolean;
  /** Its words, which go with the card while this is 1 and stand on the post while it is 0. */
  words?: Animated.Value;
}

/** How far the page has grown: 0 as the sign on the post, and 1 as the whole screen. */
export const grown = new Animated.Value(0, { useNativeDriver: true });

/**
 * In ms: the way to the page is calm, and the way back a little quicker. The
 * card has all but come to rest at `restAt` of the way there, when the page
 * shows (`page`). On the way back the page fades out (`out`), and the card
 * starts when most of that is done (`fade`). Home takes a touch again at
 * `backAt` of the way back.
 */
export const times = {
  there: 760,
  restAt: 0.86,
  page: 220,
  out: 200,
  fade: 130,
  back: 720,
  backAt: 0.7,
} as const;
/** From rest and back to rest, as softly at both ends, and never quick between them. */
export const calm = Easing.bezier(0.36, 0, 0.36, 1);

/** The corners of the card on its way, and how far over the edges of the screen it ends, so that they go out of sight. */
const card = { round: 14, roundAt: 0.4, over: 5 } as const;
const steps = 32;

const between = (from: number, to: number, at: number) => from + (to - from) * at;
/** From 0 to 1 while `at` goes from `from` to `to`, without a corner at either end. */
export function eased(from: number, to: number, at: number): number {
  const share = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return share * share * (3 - 2 * share);
}

/** Where a card that is as large as the screen lies, once it has grown to `at`. */
interface InCard {
  /** Its size against the screen, and how far its middle is from that of the screen. */
  scale: number;
  x: number;
  y: number;
  /** How far its lower edge is over that of its frame, in dp of the frame: 0 or less. */
  edge: number;
  /** Its corners, in dp of the frame. */
  round: number;
}

export function inCard({ from, round, screen }: Opening, at: number): InCard {
  const width = between(from.width, screen.width + 2 * card.over, at);
  const top = between(from.y, -card.over, at) + card.over * eased(0.85, 1, at);
  const bottom = between(from.y + from.height, screen.height + card.over, at);
  const middle = between(from.x + from.width / 2, screen.width / 2, at);
  const scale = Math.min(1, width / screen.width);
  return {
    scale,
    x: middle - screen.width / 2,
    y: top + (screen.height * scale) / 2 - screen.height / 2,
    edge: Math.min(0, (bottom - top) / scale - screen.height),
    round: between(round, card.round, eased(0, card.roundAt, at)) / scale,
  };
}

const places = Array.from({ length: steps + 1 }, (_, step) => step / steps);

/** A number that follows how far the page has grown. */
export function follows(of: (at: number) => number): Animated.AnimatedInterpolation<number> {
  return grown.interpolate({ inputRange: places, outputRange: places.map(of) });
}

/** The styles of a card on the way: its frame with the upper corners, and the lower edge in it. */
export function cardStyles(opening: Opening) {
  const value = (key: keyof InCard) => follows((at) => inCard(opening, at)[key]);
  const round = value('round');
  return {
    frame: {
      width: opening.screen.width,
      height: opening.screen.height,
      borderTopLeftRadius: round,
      borderTopRightRadius: round,
      transform: [
        { translateX: value('x') },
        { translateY: value('y') },
        { scale: value('scale') },
      ],
    },
    edge: {
      borderBottomLeftRadius: round,
      borderBottomRightRadius: round,
      transform: [{ translateY: value('edge') }],
    },
  };
}

/**
 * How the words of a sign go with the middle and the width of its card, and go
 * out at once. Every sign keeps this style all the time, also while another
 * one opens, because Android leaves a view as it stood when it is let go.
 */
export function wordStyle(from: Place, screen: Opening['screen'], words: Animated.Value) {
  const gone = Animated.multiply(grown, words);
  const along = (rest: number, end: number) =>
    gone.interpolate({ inputRange: [0, 1], outputRange: [rest, end] });
  return {
    opacity: gone.interpolate({
      inputRange: places,
      outputRange: places.map((at) => 1 - eased(0.03, 0.15, at)),
    }),
    transform: [
      { translateX: along(0, screen.width / 2 - from.x - from.width / 2) },
      { translateY: along(0, screen.height / 2 - from.y - from.height / 2) },
      { scale: along(1, (screen.width + 2 * card.over) / from.width) },
    ],
  };
}

/** How much of its own direction a sign has: all of it on the post, and none as it faces the learner on the way to its page. */
export const directionLeft = (words: Animated.Value) =>
  Animated.multiply(grown, words).interpolate({
    inputRange: places,
    outputRange: places.map((at) => 1 - eased(0, 0.08, at)),
  });

/** How much shows of the card, which comes out from under its sign, and of the page's colour on it. */
export const cardShown = follows((at) => eased(0, 0.05, at));
export const colourShown = follows((at) => eased(0, 0.3, at));
/** How much shows of the greeting and the buttons, which make room for the page. */
export const restShown = follows((at) => 1 - eased(0, 0.14, at));
