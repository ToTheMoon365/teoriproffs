// The way from a sign to its page and back (WP-258), as in the sketch. The
// sign comes off the post as a card that grows until it is the screen. The
// colour of the page spreads over it from the tile on the sign, the whole
// page lies in it and comes forward, and the thing on the tile glides to its
// place on the page. On the way back everything goes the same way.
//
// Only positions, sizes, corners and how much shows of a thing change, with
// React Native's own Animated and its native driver, so that the phone draws
// every step by itself. A thing cannot change its width or height that way.
// The size of the card is one scale, and its lower edge a frame that goes down
// over it.
import { Animated, type ImageSourcePropType } from 'react-native';

import type { Landing } from '../part/arrival';
import { eased } from '../part/eased';
import { calm, native, unseen } from '../part/motion';

import type { Place } from './layout';

/** The coloured tile of a sign, from which the colour of its page spreads, and the thing on it. */
export interface Tile {
  /** Its middle on the screen, and half its width. */
  x: number;
  y: number;
  half: number;
  /** The picture of the thing when that flies to the page, or undefined while it is painted on the sign. */
  thing: ImageSourcePropType | undefined;
  /** How large the picture of the thing is there, and how much narrower its sign makes it, which leans. */
  side: number;
  wide: number;
  /** 1 while the thing flies with its card, and 0 while it stays in its tile. */
  flies: Animated.Value;
  /** How far the sign gives way under the finger, from 0 to 1, and how far to the side that takes it, in dp. */
  held: Animated.Value;
  gives: number;
}

/** What a page grows out of. */
export interface Opening {
  /** What it is on Home, such as the sign of a part. */
  thing: string;
  /** Where it stands on the screen, and how round its corners are. */
  from: Place;
  round: number;
  screen: { width: number; height: number };
  /** Its own colour, and the colour that it takes before the page shows in it. */
  colour: string;
  page: string;
  tile?: Tile;
  /** Whether a popup may come instead of a page. */
  waits?: boolean;
  /** How far it gives way under the finger, from 0 to 1. It stays so until its page is there. */
  held?: Animated.Value;
  /** Its words, which go with the card while this is 1 and stand on the post while it is 0. */
  words?: Animated.Value;
}

/** How far the page has grown: 0 as the sign on the post, and 1 as the whole screen. */
export const grown = native(0);

/**
 * In ms: the way to the page is calm, and the way back a little quicker. At
 * `landsAt` of the way there the page goes on from the thing that has flown
 * there, so that nothing halts between them. Home takes a touch again at
 * `backAt` of the way back.
 */
export const times = {
  there: 780,
  landsAt: 0.92,
  back: 640,
  backAt: 0.7,
} as const;

/** The corners of the card on its way, and how far over the edges of the screen it ends, so that they go out of sight. */
const card = { round: 14, roundAt: 0.4, over: 5 } as const;
/** When the colour of the page, which spreads from the tile, lies all over the card. */
const spread = { from: 0.2, to: 0.3 } as const;
/** When the page comes forward in the card, and when the thing has reached its place on it and faces the learner. */
const page = { from: 0.13, to: 0.55 } as const;
const thingAt = 0.42;
const straightAt = 0.22;
/** Enough for a screen of 120 pictures a second. */
const steps = 56;

const between = (from: number, to: number, at: number) => from + (to - from) * at;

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

/** The edges of the card on the screen, and its size against the screen. */
function cardAt({ from, screen }: Opening, at: number) {
  const width = between(from.width, screen.width + 2 * card.over, at);
  return {
    scale: Math.min(1, width / screen.width),
    middle: between(from.x + from.width / 2, screen.width / 2, at),
    top: between(from.y, -card.over, at) + card.over * eased(0.85, 1, at),
    bottom: between(from.y + from.height, screen.height + card.over, at),
  };
}

export function inCard(opening: Opening, at: number): InCard {
  const { round, screen } = opening;
  const { scale, middle, top, bottom } = cardAt(opening, at);
  return {
    scale,
    x: middle - screen.width / 2,
    y: top + (screen.height * scale) / 2 - screen.height / 2,
    edge: Math.min(0, (bottom - top) / scale - screen.height),
    // The corners go out as they reach those of the screen.
    round:
      (between(round, card.round, eased(0, card.roundAt, at)) * (1 - eased(0.9, 0.99, at))) / scale,
  };
}

const places = Array.from({ length: steps + 1 }, (_, step) => step / steps);

/** A number that follows how far the page has grown. */
function follows(of: (at: number) => number): Animated.AnimatedInterpolation<number> {
  return grown.interpolate({ inputRange: places, outputRange: places.map(of) });
}

/** The styles of a card on the way: its frame with the upper corners, and the lower edge in it. What lies in it keeps its place with `inside`. */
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
    inside: {
      transform: [{ translateY: follows((at) => -inCard(opening, at).edge) }],
    },
  };
}

/**
 * The soft shadow round the card, in dp of its frame, as its pictures are
 * drawn: how far it reaches, and how much of the corners lies in the picture of
 * the upper edge.
 */
const shade = { reach: 104, corner: 40 } as const;

/**
 * The shadow of a card lies round its frame: the upper edge, the sides, which
 * grow with the card, and the lower edge, which is the upper one turned over.
 */
export function shadeStyles(opening: Opening) {
  const { width, height } = opening.screen;
  const { reach, corner } = shade;
  const wide = { left: -reach, width: width + 2 * reach };
  const edge = (at: number) => inCard(opening, at).edge;
  const sides = height - 2 * corner;
  return {
    upper: { ...wide, top: -reach, height: reach + corner },
    sides: {
      ...wide,
      top: corner,
      height: sides,
      transform: [
        { translateY: follows((at) => edge(at) / 2) },
        { scaleY: follows((at) => Math.max(0, sides + edge(at)) / sides) },
      ],
    },
    lower: {
      ...wide,
      top: height - corner,
      height: reach + corner,
      transform: [{ translateY: follows(edge) }, { scaleY: -1 }],
    },
  };
}

/** The soft disc that spreads the colour of the page over the card: how wide its picture is in dp, and how much of it is solid. */
const disc = { width: 256, solid: 0.6 } as const;

/** How the colour spreads from the tile until it covers the card, in dp of its frame. */
export function spreadStyle(opening: Opening, tile: Tile) {
  const { screen } = opening;
  const rest = cardAt(opening, 0);
  const x = (tile.x - rest.middle) / rest.scale + screen.width / 2;
  const y = (tile.y - rest.top) / rest.scale;
  const last = cardAt(opening, spread.to);
  const high = (last.bottom - last.top) / last.scale;
  const far = Math.hypot(Math.max(x, screen.width - x), Math.max(y, high - y));
  const solid = (disc.width / 2) * disc.solid;
  return {
    left: x - disc.width / 2,
    top: y - disc.width / 2,
    width: disc.width,
    height: disc.width,
    transform: [
      {
        scale: follows((at) =>
          between(tile.half / rest.scale / (disc.width / 2), far / solid, eased(0, spread.to, at)),
        ),
      },
    ],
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

/** How much shows of the card, which comes out from under its sign, and of the page's colour all over it, which only a sign spreads from its tile. */
export const cardShown = follows((at) => eased(0, 0.05, at));
export const colourShown = (tile: boolean) =>
  follows((at) => eased(tile ? spread.from : 0, spread.to, at));
/** The shadow comes softly as the card leaves its post. */
export const shadeShown = follows((at) => eased(0, 0.3, at));
/** How much shows of the page in its card. */
export const pageShown = follows((at) => Math.max(unseen, eased(page.from, page.to, at)));
/** How much shows of the greeting and the buttons, which make room for the page. */
export const restShown = follows((at) => 1 - eased(0, 0.14, at));

/**
 * How the thing glides from its tile to its place, round its foot: first it
 * goes with the card, and then with its place on the page in the card.
 */
export function flyingStyle(opening: Opening, tile: Tile, { foot, square, scrolled }: Landing) {
  const { screen } = opening;
  const rest = cardAt(opening, 0);
  const flown = (at: number) => {
    const { scale, middle, top, bottom } = cardAt(opening, at);
    const there = eased(0, thingAt, at);
    const high = between(tile.side / square.side, scale, there);
    const wide = high * between(tile.wide, 1, eased(0, straightAt, at));
    const x = between(
      tile.x + middle - rest.middle,
      middle + (foot.x + square.x - screen.width / 2) * scale,
      there,
    );
    const y = between(
      tile.y + (top + bottom - rest.top - rest.bottom) / 2,
      top + (foot.y + square.y) * scale,
      there,
    );
    return { wide, high, x: x - square.x * wide - foot.x, y: y - square.y * high - foot.y };
  };
  return {
    transform: [
      {
        translateX: Animated.add(
          follows((at) => flown(at).x),
          // The finger has just let go of the sign, which still has a bit of its way back.
          Animated.multiply(
            tile.held,
            follows((at) => tile.gives * (1 - eased(0, thingAt, at))),
          ),
        ),
      },
      {
        translateY:
          scrolled === undefined
            ? follows((at) => flown(at).y)
            : Animated.subtract(
                follows((at) => flown(at).y),
                Animated.multiply(
                  scrolled,
                  follows((at) => cardAt(opening, at).scale * eased(0, thingAt, at)),
                ),
              ),
      },
      { scaleX: follows((at) => flown(at).wide) },
      { scaleY: follows((at) => flown(at).high) },
    ],
  };
}

/** Between these the thing is on its way, and stands neither in its tile nor on the page. */
const away = { first: 0.0001, last: calm(times.landsAt) } as const;
const whileFlying = (flies: Animated.Value, still: number, flying: number, landed: number) =>
  Animated.multiply(grown, flies).interpolate({
    inputRange: [0, away.first, away.last - away.first, away.last, 1],
    outputRange: [still, flying, flying, landed, landed],
  });
/** What may fly is drawn already while Home stands still, and out of sight. */
const restsOnHome = grown.interpolate({
  inputRange: [0, away.first, 1],
  outputRange: [unseen, 0, 0],
});
/** How much shows of the thing in its tile and on the page, where it stands, and on its way between them. */
export const stands = (flies: Animated.Value) => whileFlying(flies, 1, 0, 1);
export const onWay = (flies: Animated.Value) =>
  Animated.add(whileFlying(flies, 0, 1, 0), restsOnHome);
/** The small picture of the thing, as it is in its tile, gives way to the thing of the page as it grows. */
export const largeShown = follows((at) => Math.max(unseen, eased(0.05, 0.15, at)));
export const smallShown = follows((at) => 1 - eased(0.15, 0.32, at));
/** All of it, all the way. */
export const always = follows(() => 1);
