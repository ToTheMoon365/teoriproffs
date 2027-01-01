// The way from a card of Övning into the first question of its session (S43 to
// S07, WP-258): the card turns round and has the question on its back, while it
// grows and goes to where the question stands. The page of the session does all
// of it: it comes up over the page of the cards out of sight, with the same
// card in the same place, and takes over in one frame.
import type { ReactNode } from 'react';
import { Animated } from 'react-native';

import { eased } from '../../part/eased';
import { unseen } from '../../part/motion';
import { angle, turnsRound } from '../../part/turning';

import { card, lies } from './deck';

/** In ms: what lies round the card goes out under the finger, the card turns, and the page of the cards comes back after the session. */
export const turnTime = { away: 170, turn: 680, back: 240 } as const;

/** Where a card lies on its page: its size and its middle, in dp. */
interface Place {
  width: number;
  height: number;
  x: number;
  y: number;
}

/** A card that turns into a question. */
export interface TurningCard extends Place {
  /** What it shows, drawn round its middle. */
  face: ReactNode;
  /** Whether it lies on the mint and the navy one of the deck, or alone on the table. */
  onDeck: boolean;
}

/** The card with how far it has turned, from 0 to 1, which the page of the cards owns. */
export interface HandedCard extends TurningCard {
  turn: Animated.Value;
}

let handed: HandedCard | undefined;

/** The page of the cards gives one of them to the session that it opens. */
export function handOver(one: HandedCard): void {
  handed = one;
}

/** The session takes it, once. */
export function takeOver(): HandedCard | undefined {
  const one = handed;
  handed = undefined;
  return one;
}

/** The card shows on its own page until the session has it. */
export const shownUntilTaken = (turn: Animated.Value) =>
  turn.interpolate({ inputRange: [0, 0.001], outputRange: [1, 0], extrapolate: 'clamp' });

/** How high the mint and the navy card are drawn, in dp, before they take the size of what lies on them. */
export const drawnHigh = 320;

const steps = 32;
const shares = Array.from({ length: steps + 1 }, (_, step) => step / steps);
const degrees = (radians: number) => (radians * 180) / Math.PI;
const inDegrees = (by: number) => `${String(by)}deg`;
/** How the cards under the question lean, in degrees. */
const leans = { navy: -2.4, mint: -1.2 } as const;
type Under = keyof typeof leans;
/** A card on the table hides the two that come out from under it. */
const hidden = 0.94;
/** A card this wide against its height turns over its long side, as one turns a ticket. */
const flat = 1.4;
/** How far below their places the answers begin, in dp. */
const low = 26;

/** How the mint or the navy card lies before the turn, in degrees and in shares of the card on it. */
const before = (colour: Under, onDeck: boolean) =>
  onDeck ? { lean: degrees(lies.page[colour].turn), size: 1 } : { lean: 0, size: hidden };

/**
 * @param from The card as it lies on its page.
 * @param to The card of the question where it comes to rest.
 */
export function turningOf(from: HandedCard, to: Place) {
  const { turn } = from;
  const goes = (value: (share: number) => number) =>
    turn.interpolate({
      inputRange: shares,
      outputRange: shares.map((share) => value(share)),
      extrapolate: 'clamp',
    });
  const between = (first: number, last: number) => (share: number) =>
    first + (last - first) * eased(0, 1, share);
  const high = between(from.height, to.height);
  const wide = between(from.width, to.width);
  const x = between(from.x, to.x);
  const y = between(from.y, to.y);
  const away = turnsRound(turn, false);
  const here = turnsRound(turn, true);
  const over = from.width > flat * from.height;
  const seen = { perspective: 4.5 * Math.max(from.height, to.height) };
  /** The two are as long as each other along the side over which they turn, so that one takes over from the other when both are seen from the edge. */
  const turns = (own: Place, turned: Animated.AnimatedInterpolation<number>) => [
    { translateX: goes((share) => x(share) - own.x) },
    { translateY: goes((share) => y(share) - own.y) },
    {
      scale: goes((share) => (over ? wide(share) / own.width : high(share) / own.height)),
    },
    seen,
    over ? { rotateX: angle(turned) } : { rotateY: angle(turned) },
  ];
  const under = (colour: Under) => {
    const first = before(colour, from.onDeck);
    const lean = between(first.lean, leans[colour]);
    const size = between(first.size, 1);
    return {
      transform: [
        { translateX: goes((share) => x(share) - from.x) },
        { translateY: goes((share) => y(share) - from.y) },
        {
          rotate: turn.interpolate({
            inputRange: shares,
            outputRange: shares.map((share) => inDegrees(lean(share))),
            extrapolate: 'clamp',
          }),
        },
        { scaleX: goes((share) => (size(share) * wide(share)) / (drawnHigh * card.aspect)) },
        { scaleY: goes((share) => (size(share) * high(share)) / drawnHigh) },
      ],
    };
  };
  return {
    /** The card with the two under it in the session's page. Those of the question take over as it comes to rest. */
    cards: {
      opacity: turn.interpolate({
        inputRange: [0, 0.001, 0.9, 1],
        outputRange: [unseen, 1, 1, 0],
        extrapolate: 'clamp',
      }),
    },
    navy: under('navy'),
    mint: under('mint'),
    /** The card itself, until it is seen from its edge. */
    front: { opacity: away.shown, transform: turns(from, away.turned) },
    /** The card of the question, from there on. */
    question: {
      opacity: turn.interpolate({
        inputRange: [0, 0.499, 0.501, 1],
        outputRange: [unseen, unseen, 1, 1],
        extrapolate: 'clamp',
      }),
      transform: turns(to, here.turned),
    },
    behind: { opacity: goes((share) => eased(0.84, 0.98, share)) },
    answers: {
      opacity: goes((share) => Math.max(unseen, eased(0.52, 0.94, share))),
      transform: [{ translateY: goes((share) => low * (1 - eased(0.5, 1, share))) }],
    },
    bar: { opacity: goes((share) => Math.max(unseen, eased(0.08, 0.5, share))) },
    foot: { opacity: goes((share) => Math.max(unseen, eased(0.55, 0.95, share))) },
  };
}

/** How everything lies until the session knows where its question stands: drawn, but out of sight. */
export function waitingWith({ onDeck, width, height }: TurningCard) {
  const out = { opacity: unseen };
  const lying = (colour: Under) => {
    const { lean, size } = before(colour, onDeck);
    return {
      transform: [
        { rotate: inDegrees(lean) },
        { scaleX: (size * width) / (drawnHigh * card.aspect) },
        { scaleY: (size * height) / drawnHigh },
      ],
    };
  };
  return {
    cards: out,
    navy: lying('navy'),
    mint: lying('mint'),
    front: undefined,
    question: out,
    behind: { opacity: 0 },
    answers: out,
    bar: out,
    foot: out,
  };
}

export type Turning = ReturnType<typeof turningOf> | ReturnType<typeof waitingWith>;
