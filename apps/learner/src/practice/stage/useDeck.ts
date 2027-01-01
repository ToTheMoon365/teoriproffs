// What moves on Övning (S43, WP-258): the deck as a finger takes one card at a
// time from it (useRow), and the deck on its way from the sign of Home, where
// the white card has its question mark on top, to its place on the page. There
// the card turns over and shows what to practise. The phone does all the moving
// by itself, and JavaScript only says when.
import { useEffect, useMemo, useState } from 'react';
import type { Animated } from 'react-native';

import { tickHaptic } from '../../design/haptics';
import type { Arrival } from '../../part/arrival';
import { afterDrawing, even, move, native, soft, unseen } from '../../part/motion';
import { useRow } from '../../part/useRow';

/** In ms: the deck comes to rest and its card turns over, the words come, and the cards under it; and the way back. */
const time = { land: 700, turn: 560, words: 280, others: 320, leave: 140, leaveTurn: 380 } as const;
/** The words come once the card has turned this far. */
const wordsAt = 0.58;

/** The values that the phone moves. */
export interface DeckValues {
  /** How far the row has gone, in cards. */
  at: Animated.AnimatedSubtraction;
  /** How much shows of the cards under the one in front, and of the words. */
  others: Animated.Value | Animated.AnimatedMultiplication;
  words: Animated.Value;
  /** How far the card in front has turned from its question mark to what it practises, from 0 to 1. */
  spin: Animated.Value;
  /** How far the deck has come from how it lies on the sign to how it lies on the page, from 0 to 1. */
  enter: Animated.Value;
}

/**
 * @param count How many cards the deck has.
 * @param reach How far a finger goes from one card to the next, in dp.
 * @param arrival The way of the page out of its sign on Home, when it has one.
 */
export function useDeck(count: number, reach: number, arrival: Arrival | undefined) {
  const comes = arrival !== undefined;
  const [others] = useState(() => native(comes ? unseen : 1));
  const [words] = useState(() => native(comes ? 0 : 1));
  const [spin] = useState(() => native(comes ? 0 : 1));
  const [enter] = useState(() => native(comes ? 0 : 1));
  const [front, setFront] = useState(0);
  /** Whether the card in front has its question mark on its back, which only shows as it turns over. */
  const [turns, setTurns] = useState(comes);
  /** Whether nothing is on its way, so that a finger may take a card. */
  const [rests, setRests] = useState(!comes);
  /** Whether the deck has landed. Until then only the card in front has its ring, which takes the phone a while to draw. */
  const [landed, setLanded] = useState(!comes);
  const row = useRow({
    start: 0,
    first: 0,
    last: count - 1,
    reach,
    enabled: rests,
    // The button and its words change as the next card comes to the front.
    onPass: (now) => {
      tickHaptic();
      setFront(now);
    },
    onSettle: setFront,
  });
  const { at, straighten } = row;
  const values = useMemo(
    (): DeckValues => ({ at, others, words, spin, enter }),
    [at, others, words, spin, enter],
  );

  useEffect(
    () =>
      arrival?.onRest(() => {
        move(enter, 1, time.land, soft).start();
        move(spin, 1, time.turn, even).start(() => {
          setTurns(false);
          setRests(true);
          setLanded(true);
          move(others, 1, time.others, soft).start();
        });
        setTimeout(() => {
          move(words, 1, time.words, soft).start();
        }, time.turn * wordsAt);
      }),
    [arrival, enter, spin, others, words],
  );
  useEffect(
    () =>
      arrival?.onLeave((done) => {
        setRests(false);
        setTurns(true);
        straighten(front, time.leave);
        afterDrawing(() => {
          move(others, unseen, time.leave).start();
          move(words, 0, time.leave).start();
          move(enter, 0, time.leaveTurn, even).start();
          move(spin, 0, time.leaveTurn, even).start(done);
        });
      }),
    [arrival, front, straighten, others, words, enter, spin],
  );

  return { ...row, values, front, turns, rests, landed };
}

export type DeckMoves = ReturnType<typeof useDeck>;
