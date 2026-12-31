// What moves on the road of Vägmärken (S18, WP-258): the row as a finger draws
// it past, one sign at a time (useRow); the sign in front as it turns round on
// its post and has another sign on its back; and a sign on its way between the
// poster of its group, or its sign on Home, and its post. The phone does all
// the moving by itself. JavaScript only says when, and puts up the signs that
// come.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Animated } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { tickHaptic } from '../../design/haptics';
import type { Arrival } from '../../part/arrival';
import { afterDrawing, even, move, native, soft, unseen } from '../../part/motion';
import { useRow } from '../../part/useRow';
import type { RowSign } from '../signFacts';

import { around, keyAt, oneMore, placesOf, signAt, type Row } from './row';

/**
 * In ms: the words and the others go out, the sign turns round, the words come
 * back and the others come in; a sign glides between the poster and its post;
 * and a sign comes to rest after its way from Home, or gets ready for its way
 * back.
 */
const time = {
  out: 160,
  turn: 520,
  words: 260,
  in: 480,
  glide: 500,
  land: 760,
  leave: 160,
  leaveTurn: 380,
} as const;

/**
 * How many signs stand on each side of the one in front: those that show are
 * always there. The phone takes a while to put up a sign, so the others are
 * put up one by one while nothing moves, and are ready when a finger comes.
 */
const beside = { shows: 1, ready: 4 } as const;
/** In ms: how long nothing has moved when one more sign is put up, and how much longer after a finger, whose spring is still on its last points. */
const rest = 110;
const comesToRest = 200;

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
  const [others] = useState(() => native(comes ? unseen : 1));
  const [words] = useState(() => native(comes ? 0 : 1));
  const [spin] = useState(() => native(0));
  const [enter] = useState(() => native(comes ? 0 : 1));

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
  /** The row has come to rest with this sign in front. */
  const settles = (now: number) => {
    moved.current = Date.now() + comesToRest;
    setStanding((before) => (before.at === now ? before : { row: before.row, at: now }));
  };
  const touches = () => {
    moved.current = Date.now() + 60_000;
  };
  const { from: first, to: last } = placesOf(row);
  const {
    list,
    follow,
    at,
    finger,
    jump,
    walk: walkTo,
    straighten,
  } = useRow({
    start: start.at,
    first,
    last,
    reach,
    enabled: rests,
    onPass: passes,
    onSettle: settles,
    onTouch: touches,
  });
  const values = useMemo<StageValues>(
    () => ({ at, others, words, spin, enter }),
    [at, others, words, spin, enter],
  );

  /** Another sign is in front, which nobody sees yet, and only that one is there. */
  const put = useCallback(
    (to: Place) => {
      setStanding(to);
      setThere({ from: to.at, to: to.at });
      jump(to.at);
    },
    [jump],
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
      walkTo(Math.min(last, Math.max(first, front + by)));
    },
    [rests, first, last, front, walkTo],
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
          straighten(front, time.leave);
          move(others, unseen, time.leave).start();
          move(words, 0, time.leave).start();
          move(enter, 0, time.leave, even).start(done);
        } else {
          whenHome.current = done;
          setTurn({ front: 'leaves', other: { key: 'home', item: home.item } });
        }
      }),
    [arrival, home, row, front, straighten, others, words, enter],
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
