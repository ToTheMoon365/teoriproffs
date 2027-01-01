// What moves on a page that shows one thing of a long row at a time, large in
// front with a faint one on each side (WP-258): the worlds of Simulator (S34) and
// the drives of Övningskörning (S35). A finger draws them past (useRow), and the
// page comes out of its sign on Home and goes back into it. The phone does all
// the moving by itself, and JavaScript only says when.
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Animated } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { tickHaptic } from '../design/haptics';

import type { Arrival } from './arrival';
import { afterDrawing, move, native, soft, unseen } from './motion';
import { useNear, type Near } from './useNear';
import { useRow } from './useRow';

/** In ms: the things beside come in and the words come, as the page has come out of its sign, and go again; another thing takes the place of the one in front; and the one in front comes near, and goes back to its place. */
const time = {
  others: 520,
  words: 300,
  leave: 160,
  out: 170,
  in: 300,
  near: 760,
  back: 460,
} as const;
/** How many things stand on each side of the one in front: those that show, and those that are ready. */
const beside = { shows: 1, ready: 2 } as const;

/** The values that the phone moves. */
export interface InFrontValues {
  /** How far the row has gone, in things. */
  at: Animated.AnimatedSubtraction;
  /** How much shows of the things beside the one in front, and of what stands under it. */
  others: Animated.Value;
  words: Animated.Value;
  /** How much shows of them all, while another one takes the place in front. */
  all: Animated.Value;
  /** How far the learner has gone into the thing in front, from 0 to 1. */
  near: Animated.Value;
}

/**
 * @param partOf The part of the row that a finger stays in when this thing is in front: all of it, or the exercises of one place.
 * @param start The one in front as the page opens.
 * @param reach How far a finger goes from one to the next, in dp.
 * @param arrival The way of the page out of its sign on Home, when it has one.
 */
export function useInFront(
  partOf: (place: number) => Near,
  start: number,
  reach: number,
  arrival: Arrival | undefined,
) {
  const still = useReducedMotion();
  const comes = arrival !== undefined;
  const [others] = useState(() => native(comes ? unseen : 1));
  const [words] = useState(() => native(comes ? 0 : 1));
  const [all] = useState(() => native(1));
  const [near] = useState(() => native(0));
  const [front, setFront] = useState(start);
  /** The one that the row came to rest at, which goes back into the sign on Home. */
  const [standing, setStanding] = useState(start);
  /** Whether nothing is on its way, so that a finger may take the row. */
  const [rests, setRests] = useState(!comes);
  const { there, passes, settles, touches } = useNear({ start, partOf, ...beside, rests });
  const part = partOf(front);
  const row = useRow({
    start,
    first: part.from,
    last: part.to,
    reach,
    enabled: rests,
    onPass: (now) => {
      tickHaptic();
      passes(now);
      setFront(now);
    },
    onSettle: (now) => {
      settles();
      setFront(now);
      setStanding(now);
    },
    onTouch: touches,
  });
  const { at, straighten, walk, jump } = row;
  const values = useMemo(
    (): InFrontValues => ({ at, others, words, all, near }),
    [at, others, words, all, near],
  );

  useEffect(
    () =>
      arrival?.onRest(() => {
        setRests(true);
        move(words, 1, time.words, soft).start();
        move(others, 1, time.others, soft).start();
      }),
    [arrival, others, words],
  );
  useEffect(
    () =>
      arrival?.onLeave((done) => {
        setRests(false);
        straighten(front, time.leave);
        afterDrawing(() => {
          move(others, unseen, time.leave).start();
          move(words, 0, time.leave).start(done);
        });
      }),
    [arrival, front, straighten, others, words],
  );

  /** Another thing is in front at once, where nobody sees the row. */
  function put(to: number) {
    passes(to);
    setFront(to);
    setStanding(to);
    jump(to);
  }
  /** The row goes on to another thing: the next one comes forward, and one that is farther away takes the place of the one in front. */
  function goTo(to: number) {
    if (to === front) return;
    if (Math.abs(to - front) === 1) {
      walk(to);
      return;
    }
    move(all, 0, still ? 0 : time.out).start(() => {
      put(to);
      afterDrawing(() => {
        move(all, 1, still ? 0 : time.in, soft).start();
      });
    });
  }

  /** Whether the learner has gone into the thing in front, which opens another page. */
  const goneIn = useRef(false);
  /** The learner goes into the thing in front: it comes near, and what stands round it goes out. `then` runs as it is on its way, and everything goes back to its place as the page comes into view again. */
  function goIn(then: () => void) {
    goneIn.current = true;
    setRests(false);
    move(words, 0, time.leave).start();
    move(others, unseen, time.leave).start();
    if (!still) move(near, 1, time.near, soft).start();
    afterDrawing(then);
  }
  useFocusEffect(
    useCallback(() => {
      if (!goneIn.current) return;
      goneIn.current = false;
      setRests(true);
      move(near, 0, time.back, soft).start();
      move(words, 1, time.words, soft).start();
      move(others, 1, time.others, soft).start();
    }, [near, words, others]),
  );

  return { ...row, values, front, standing, part, there, rests, put, goTo, goIn };
}

export type InFrontMoves = ReturnType<typeof useInFront>;
