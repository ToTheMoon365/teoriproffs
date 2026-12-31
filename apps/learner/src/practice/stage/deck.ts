// How the cards of Övning lie (S43, WP-258): on the sign of Home, where three
// of them are fanned out, and on the page, where a finger takes one at a time
// from the deck. Everything is measured from the middle of the card in front,
// in heights of a card, so that it is the same on every phone.
import { rooms } from '../../part/rooms';
import type { Way } from '../../part/turning';

/** How wide a card is against its height, how round its corners are, and the room that its shadow needs round it. */
export const card = { aspect: 0.721, round: 0.095, air: 0.17 } as const;

export type Colour = 'white' | 'mint' | 'navy';

const degrees = (by: number) => (by * Math.PI) / 180;

/** Where the middle of a card is, and how far it leans to the right, in radians. */
interface Lie {
  x: number;
  y: number;
  turn: number;
}

/** The three cards as in the picture on the sign, measured there, and as the deck lies on the page. */
export const lies: Readonly<Record<'sign' | 'page', Readonly<Record<Colour, Lie>>>> = {
  sign: {
    white: { x: 0.2, y: 0, turn: degrees(9.5) },
    mint: { x: -0.023, y: -0.036, turn: degrees(-3.2) },
    navy: { x: -0.233, y: 0.046, turn: degrees(-17.8) },
  },
  page: {
    white: { x: 0, y: 0, turn: 0 },
    mint: { x: 0, y: 0, turn: degrees(-5) },
    navy: { x: 0, y: 0, turn: degrees(-10) },
  },
};
/** The square of that picture. */
export const square = { x: -0.044, y: 0.046, side: 1.493 } as const;

/** How high the words of a card are, in dp at a fit of 1. */
const wordsHigh = 112;
/** How high a card is against the phone, how wide at most, and the least and the most in dp at a fit of 1. */
const sizes = { high: 0.36, wide: 0.6, least: 190, most: 350 } as const;
/** The air over the deck and under it that its leaning cards need, in heights of a card. */
const around = 0.09;
/** The share of the air on a tall phone that lies over the deck, whose words stand close under it. */
const over = 0.56;

export interface DeckLayout {
  /** How high a card is. */
  card: number;
  /** How high the stage of the deck is, and how far down on it the middle of the card in front is. */
  stage: number;
  middle: number;
  /** How far down on the page that middle is. */
  down: number;
  words: number;
  /** How high the whole page is. On a phone that is too low, or with a large text, it scrolls. */
  height: number;
}

export function deckLayout(
  screen: { width: number; height: number },
  bars: { top: number; bottom: number },
  fit: number,
  fontScale: number,
): DeckLayout {
  const words = wordsHigh * fit * fontScale;
  const rest =
    bars.top +
    (rooms.bar + rooms.dots + rooms.over + rooms.foot + rooms.under) * fit +
    words +
    bars.bottom;
  const room = screen.height - rest;
  const high = Math.max(
    sizes.least * fit,
    Math.min(
      sizes.most * fit,
      sizes.high * screen.height,
      (sizes.wide * screen.width) / card.aspect,
      room / (1 + 2 * around),
    ),
  );
  const needs = high * (1 + 2 * around);
  const stage = Math.max(room, needs);
  const middle = needs / 2 + (stage - needs) * over;
  return {
    card: high,
    stage,
    middle,
    down: bars.top + rooms.bar * fit + middle,
    words,
    height: rest + stage,
  };
}

/** How far a card leans as it goes off to the left, and how far on its way it leaves the finger and goes ahead. */
const leans = degrees(-9);
const leaves = 0.45;
/** How the next card shows its edge beside the one in front: how far out, how it leans, and how much smaller it is. */
const next = { x: 0.036, turn: degrees(3.6), size: 0.985 } as const;
const steps = 24;

/**
 * How a card goes with how far it is from the front of the deck: 0 is in
 * front, 1 the next one under it, and -1 the one before, which has gone off to
 * the left. The one after the next lies hidden under that.
 *
 * @param reach How far a finger goes from one card to the next, in dp.
 * @param off How far off a card is that has gone, in dp.
 * @param height How high a card is, in dp.
 */
export function waysOf(reach: number, off: number, height: number) {
  const gone = Array.from({ length: steps + 1 }, (_, step) => step / steps);
  /** A number that goes with a card as it goes off, by how far it has gone, and from the front down into the deck. */
  const way = (
    goes: (gone: number) => number,
    under: readonly (readonly [far: number, value: number])[],
  ): Way<number> => ({
    inputRange: [...gone.map((by) => by - 1), ...under.map(([far]) => far)],
    outputRange: [...gone.map((by) => goes(1 - by)), ...under.map(([, value]) => value)],
    extrapolate: 'clamp',
  });
  const deep = (value: number) => [[1, value]] as const;
  return {
    // It lies still under the finger, and goes ahead once it is on its way off.
    x: way(
      (by) => -(reach * by + (off - reach) * Math.max(0, (by - leaves) / (1 - leaves)) ** 3),
      deep(next.x * height),
    ),
    turn: way((by) => leans * by, deep(next.turn)),
    size: way(() => 1, deep(next.size)),
    /** How much shows of it: nothing once it has gone, nor under the next card, where it lies hidden. */
    shown: way(
      (by) => (by > 0.999 ? 0 : 1),
      [
        [1.98, 1],
        [2, 0],
      ],
    ),
    /** How much shows of its shadow. */
    shade: way(
      () => 1,
      [
        [1, 0.45],
        [2, 0],
      ],
    ),
    /** Whether it is the card in front, from 0 to 1. */
    front: {
      inputRange: [-0.6, -0.4, 0.4, 0.6],
      outputRange: [0, 1, 1, 0],
      extrapolate: 'clamp',
    } satisfies Way<number>,
  };
}
