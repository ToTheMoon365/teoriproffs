// What moves on the road of Vägmärken (S18, WP-258): the row as a finger draws
// it past, one sign at a time; the sign in front as it turns round on its post
// and has another sign on its back; and a sign on its way between the poster
// of its group, or its sign on Home, and its post. The phone does all the
// moving by itself. JavaScript only says when, and puts up the signs that come.
//
// A finger is followed on the phone's own thread (Reanimated), and the row
// comes to rest as a soft spring that goes on with the speed of the finger.
// That thread only rolls an empty list along (`scrollTo`). Everything that is
// drawn follows the list with the native driver, so that no picture waits for
// JavaScript or for a new layout.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, type ScrollView } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  Easing as Curve,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { tickHaptic } from '../../design/haptics';
import type { Arrival } from '../../part/arrival';
import type { RowSign } from '../signFacts';
import { swipeTo } from '../swipe';

import { around, farthest, keyAt, oneMore, placesOf, signAt, type Row } from './row';

/**
 * In ms: the words and the others go out, the sign turns round, the words come
 * back and the others come in; the row walks to the next sign after a tap; a
 * sign glides between the poster and its post; and a sign comes to rest after
 * its way from Home, or gets ready for its way back.
 */
const time = {
  out: 160,
  turn: 520,
  words: 260,
  in: 480,
  walk: 520,
  glide: 500,
  land: 760,
  leave: 160,
  leaveTurn: 380,
} as const;
const soft = Easing.bezier(0.22, 0.8, 0.24, 1);
const calm = Easing.bezier(0.38, 0, 0.18, 1);
/** At one speed: what turns is soft at its ends by itself. */
const even = (share: number) => share;

/** How the row comes to rest after a finger: a spring, and how much of the finger's speed it takes over, for each sign that is left and at least, in signs a second. */
const settling = { stiffness: 86, damping: 18, mass: 1 } as const;
const speeds = { forWay: 11, least: 0.6 } as const;
/** How much the row gives past the next sign, and past the ends of a row that has them. */
const give = 0.16;
/** So near its place, in signs, the row has come to rest to the eye. */
const nearly = 0.02;
/** How far the empty list goes for a sign, in dp: so far that its whole points are finer than those of the screen. */
export const stride = 1000;

/**
 * How many signs stand on each side of the one in front: those that show are
 * always there. The phone takes a while to put up a sign, so the others are
 * put up one by one while nothing moves, and are ready when a finger comes.
 */
const beside = { shows: 1, ready: 4 } as const;
/** In ms: how long nothing has moved when one more sign is put up, and how much longer after a finger, whose spring is still on its last points. */
const rest = 110;
const comesToRest = 200;
/** So little shows of a thing that nobody sees it, but the phone has drawn it before it comes. */
export const unseen = 0.004;

export const native = (value: number) => new Animated.Value(value, { useNativeDriver: true });
export const move = (
  value: Animated.Value,
  toValue: number,
  duration: number,
  easing: (share: number) => number = calm,
) => Animated.timing(value, { toValue, duration, easing, useNativeDriver: true });

/** Calls `then` once what has been put up is on the screen. */
export function afterDrawing(then: () => void): () => void {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(then);
  });
  return () => {
    cancelAnimationFrame(frame);
  };
}

/** A sign in front, by its row and its place there. */
export interface Place {
  row: Row;
  at: number;
}

/** The sign in front turns round on its post, and has another one on its back. */
export interface Turn {
  /** What the one in the row does: it turns away, or it comes round. */
  front: 'leaves' | 'comes';
  /** The other one, which is not in the row: the sign of Home, or one of the row that comes. */
  other: { key: string; item: RowSign } | undefined;
  /** The place that comes to the front. Without it, the sign of Home does. */
  to?: Place;
}

/** Where a sign is seen on the poster: its middle, in dp from the foot of its post, and its width. */
export interface Seen {
  x: number;
  y: number;
  width: number;
}

/** The values that the phone moves. */
export interface StageValues {
  /** How far the row has gone, in signs. */
  at: Animated.AnimatedSubtraction;
  /** How much shows of everything but the sign in front, and of the words. */
  others: Animated.Value;
  words: Animated.Value;
  /** How far the sign in front has turned round to the one on its back, from 0 to 1. */
  spin: Animated.Value;
  /** How far a sign that comes from the poster or from Home has come to its post, from 0 to 1. */
  enter: Animated.Value;
}

/**
 * @param start The sign in front as the page opens, in its row.
 * @param reach How far a finger goes from one sign to the next, in dp.
 * @param home The sign on Home that the page comes out of, with its way.
 */
export function useStage(start: Place, reach: number, home?: { item: RowSign; arrival: Arrival }) {
  const still = useReducedMotion();
  const comes = home !== undefined;
  const list = useAnimatedRef<ScrollView>();
  const [gone] = useState(() => native((start.at + farthest) * stride));
  const [others] = useState(() => native(comes ? unseen : 1));
  const [words] = useState(() => native(comes ? 0 : 1));
  const [spin] = useState(() => native(0));
  const [enter] = useState(() => native(comes ? 0 : 1));
  const values = useMemo<StageValues>(
    () => ({
      at: Animated.subtract(Animated.divide(gone, stride), farthest),
      others,
      words,
      spin,
      enter,
    }),
    [gone, others, words, spin, enter],
  );
  const [follow] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { x: gone } } }], { useNativeDriver: true }),
  );

  const [standing, setStanding] = useState(start);
  const { row, at: front } = standing;
  const [there, setThere] = useState(() => around(start.row, start.at, beside.shows));
  const [turn, setTurn] = useState<Turn | undefined>(() =>
    home === undefined || home.item.sign.id === signAt(start.row, start.at)?.sign.id
      ? undefined
      : { front: 'comes', other: { key: 'home', item: home.item } },
  );
  const [seen, setSeen] = useState<Seen>();
  /** Whether nothing is on its way to the post or from it, so that a finger may take the row. */
  const [rests, setRests] = useState(!comes);
  /** When the row last moved, or will have moved. */
  const moved = useRef(0);

  // How far the row has gone, in signs, and the place that it goes to.
  const along = useSharedValue(start.at);
  const goal = useSharedValue(start.at);
  /** Where the row was as a finger took it, and the place that it was at or on its way to. */
  const taken = useSharedValue({ at: start.at, place: start.at });
  useAnimatedReaction(
    () => along.get(),
    (at, before) => {
      if (at !== before) scrollTo(list, (at + farthest) * stride, 0, false);
    },
  );
  /** Another sign is the nearest to the front now, while the row still moves. */
  const passes = (now: number) => {
    moved.current = Date.now() + time.in;
    tickHaptic();
    const shows = around(row, now, beside.shows);
    setThere((range) =>
      range.from <= shows.from && range.to >= shows.to
        ? range
        : { from: Math.min(range.from, shows.from), to: Math.max(range.to, shows.to) },
    );
  };
  useAnimatedReaction(
    () => Math.round(along.get()),
    (now, before) => {
      if (before === null || Math.abs(now - before) !== 1) return;
      scheduleOnRN(passes, now);
    },
  );
  /** The row has come to rest with this sign in front. */
  const settles = (now: number) => {
    moved.current = Date.now() + comesToRest;
    setStanding((before) => (before.at === now ? before : { row: before.row, at: now }));
  };
  useAnimatedReaction(
    () => (Math.abs(along.get() - goal.get()) < nearly ? goal.get() : undefined),
    (now, before) => {
      if (now !== undefined && now !== before) scheduleOnRN(settles, now);
    },
  );
  const touches = () => {
    moved.current = Date.now() + 60_000;
  };
  const { from: first, to: last } = placesOf(row);
  const finger = usePanGesture({
    enabled: rests,
    activeOffsetX: [-8, 8],
    failOffsetY: [-20, 20],
    onActivate: () => {
      'worklet';
      taken.set({ at: along.get(), place: Math.round(goal.get()) });
      scheduleOnRN(touches);
    },
    onUpdate: ({ translationX }) => {
      'worklet';
      const { at, place } = taken.get();
      const to = at - translationX / reach;
      const least = Math.max(first, place - 1);
      const most = Math.min(last, place + 1);
      along.set(
        to < least ? least - (least - to) * give : to > most ? most + (to - most) * give : to,
      );
    },
    onDeactivate: ({ velocityX }) => {
      'worklet';
      const at = along.get();
      const speed = -velocityX / reach;
      const to = swipeTo(taken.get().place, at, speed, first, last);
      const most = speeds.forWay * Math.abs(to - at) + speeds.least;
      goal.set(to);
      along.set(
        still
          ? to
          : withSpring(to, { ...settling, velocity: Math.max(-most, Math.min(most, speed)) }),
      );
    },
  });

  /** Another sign is in front, which nobody sees yet, and only that one is there. */
  const put = useCallback(
    (to: Place) => {
      setStanding(to);
      setThere({ from: to.at, to: to.at });
      goal.set(to.at);
      along.set(to.at);
    },
    [goal, along],
  );

  /** Another sign is in front with those beside it, on a road that is out of sight. */
  const show = useCallback(
    (to: Place) => {
      put(to);
      setThere(around(to.row, to.at, beside.shows));
    },
    [put],
  );

  /** The others are put up beside the sign in front, and come in from the sides. */
  const comeIn = useCallback(
    (to: Place) => {
      setTurn(undefined);
      setSeen(undefined);
      setThere(around(to.row, to.at, beside.shows));
      afterDrawing(() => {
        spin.setValue(0);
        move(others, 1, time.in, soft).start();
        // More signs are put up only when these have come.
        moved.current = Date.now() + time.in;
        setRests(true);
      });
    },
    [spin, others],
  );

  /** The row walks to the next sign or to the one before. */
  const walk = useCallback(
    (by: -1 | 1) => {
      if (!rests) return;
      const to = Math.min(last, Math.max(first, front + by));
      goal.set(to);
      along.set(
        still
          ? to
          : withTiming(to, { duration: time.walk, easing: Curve.bezier(0.38, 0, 0.18, 1) }),
      );
    },
    [rests, first, last, front, still, goal, along],
  );

  /** The sign in front turns round on its post and has a sign of another row on its back. */
  const turnTo = useCallback(
    (to: Place) => {
      const item = signAt(to.row, to.at);
      if (item === undefined) return;
      if (still) {
        put(to);
        comeIn(to);
        return;
      }
      setRests(false);
      setTurn({ front: 'leaves', other: { key: keyAt(to.row, to.at), item }, to });
    },
    [still, put, comeIn],
  );
  // The other sign hangs on the back of the one in front, out of sight, and now they turn round.
  const whenHome = useRef<() => void>(undefined);
  useEffect(() => {
    if (turn?.front !== 'leaves') return undefined;
    const { to } = turn;
    let over: ReturnType<typeof setTimeout> | undefined;
    const stop = afterDrawing(() => {
      move(others, unseen, time.out).start();
      move(words, 0, time.out).start();
      if (to === undefined) {
        move(enter, 0, time.leaveTurn, even).start();
        move(spin, 1, time.leaveTurn, even).start(() => whenHome.current?.());
        return;
      }
      move(spin, 1, time.turn, even).start(() => {
        comeIn(to);
      });
      // Nobody sees the row as it goes over to the other sign, which has just come round.
      over = setTimeout(() => {
        put(to);
        setTurn({ front: 'comes', other: undefined });
        afterDrawing(() => {
          move(words, 1, time.words, soft).start();
        });
      }, time.turn * 0.62);
    });
    return () => {
      stop();
      clearTimeout(over);
    };
  }, [turn, others, words, spin, enter, comeIn, put]);

  /** A sign goes from its place on the poster of its group to its post. `begins` is called as it leaves, while the road is still out of sight. */
  const comeFrom = useCallback(
    (from: Seen, to: Place, begins: () => void) => {
      others.setValue(unseen);
      words.setValue(0);
      put(to);
      setRests(false);
      if (still) {
        afterDrawing(() => {
          begins();
          move(words, 1, time.words).start();
          comeIn(to);
        });
        return;
      }
      enter.setValue(0);
      setSeen(from);
      afterDrawing(() => {
        begins();
        move(enter, 1, time.glide).start(() => {
          comeIn(to);
        });
        setTimeout(() => {
          move(words, 1, time.words, soft).start();
        }, time.glide * 0.6);
      });
    },
    [others, words, enter, still, put, comeIn],
  );

  /** The sign in front goes back to its place on the poster, and `then` is called as it hangs there. */
  const goTo = useCallback(
    (to: Seen, then: () => void) => {
      const over = () => {
        then();
        afterDrawing(() => {
          enter.setValue(1);
          others.setValue(1);
          words.setValue(1);
          setSeen(undefined);
          setRests(true);
        });
      };
      setRests(false);
      if (still) {
        over();
        return;
      }
      setSeen(to);
      move(others, unseen, time.out).start();
      move(words, 0, time.out).start();
      afterDrawing(() => {
        move(enter, 0, time.glide).start(over);
      });
    },
    [still, enter, others, words],
  );

  // A page that comes out of its sign on Home begins with the sign that flew there. It
  // turns round to the one that the learner practises next.
  const arrival = home?.arrival;
  const turnsFirst = turn?.front === 'comes' && turn.other !== undefined;
  useEffect(
    () =>
      arrival?.onRest(() => {
        move(enter, 1, time.land, soft).start();
        if (!turnsFirst) {
          move(words, 1, time.words, soft).start();
          move(others, 1, time.land, soft).start();
          moved.current = Date.now() + time.land;
          setRests(true);
          return;
        }
        move(spin, 1, time.turn, even).start(() => {
          comeIn(start);
        });
        setTimeout(() => {
          move(words, 1, time.words, soft).start();
        }, time.turn * 0.62);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it lands once, on the sign that the page opened with
    [arrival],
  );
  useEffect(
    () =>
      arrival?.onLeave((done) => {
        setRests(false);
        if (home === undefined || signAt(row, front)?.sign.id === home.item.sign.id) {
          along.set(withTiming(front, { duration: time.leave }));
          move(others, unseen, time.leave).start();
          move(words, 0, time.leave).start();
          move(enter, 0, time.leave, even).start(done);
        } else {
          whenHome.current = done;
          setTurn({ front: 'leaves', other: { key: 'home', item: home.item } });
        }
      }),
    [arrival, home, row, front, along, others, words, enter],
  );

  // The next signs are put up one by one while nothing moves.
  useEffect(() => {
    if (!rests) return undefined;
    const most = Math.max(beside.shows, Math.min(beside.ready, (row.signs.length - 1) >> 1));
    const all = around(row, front, most);
    if (there.from === all.from && there.to === all.to) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const wait = (long: number) => {
      timer = setTimeout(() => {
        const left = rest - (Date.now() - moved.current);
        if (left > 0) wait(left);
        else setThere(oneMore(there, all, front));
      }, long);
    };
    wait(rest);
    return () => {
      clearTimeout(timer);
    };
  }, [rests, row, front, there]);

  return {
    list,
    finger,
    values,
    follow,
    row,
    front,
    there,
    turn,
    seen,
    rests,
    walk,
    show,
    turnTo,
    comeFrom,
    goTo,
  };
}

export type Moving = ReturnType<typeof useStage>;
