// How the stopwatch goes through an exam (S11, S12, S14, WP-258). Before the
// exam it stands in the middle of the page with the time in its dial. As the
// exam starts it flies up into the bar and is its clock, while the first
// question comes up from under it, and once the exam is over it flies back to
// the middle. The phone does all the moving by itself, and what comes has been
// drawn before it moves.
import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { pageStaysUnder } from '../../part/pageStaysUnder';
import { afterDrawing, move, native, soft, unseen } from '../../part/motion';

import { awayTime, untilBare } from './bareWatch';

/** In ms: what stands round the watch comes, the watch flies, and the first question begins to come up while it does. The sheet over the exam goes before the watch flies back. */
const time = { comes: 260, flight: 660, question: 170, sheet: 240 } as const;
/** The share of its way at which what stands beside the watch in the bar begins to come. */
const barFrom = 0.82;

/** What the page of an exam has: its start, its questions or its result. */
export type ExamPhase = 'start' | 'questions' | 'result';

/**
 * @param fromWatch Whether Prov opened the page, whose watch stands in the same place.
 * @param made Whether what stands round the watch with the result has been put up, out of sight.
 */
export function useExamWay({
  fromWatch,
  phase,
  made,
}: {
  fromWatch: boolean;
  phase: ExamPhase;
  made: boolean;
}) {
  const still = useReducedMotion();
  const navigation = useNavigation();
  /** Whether the page opens at the questions, with the watch in the bar. */
  const [inBar] = useState(phase === 'questions' && !fromWatch);
  const [values] = useState(() => {
    const fly = native(inBar ? 1 : 0);
    return {
      /** Where the watch is, from 0 in the middle to 1 in the bar. */
      fly,
      /** How much shows of the ground and the watch, which lie over those of Prov. */
      here: native(fromWatch && pageStaysUnder ? unseen : 1),
      /** Of what stands round the watch in the middle. */
      round: native(fromWatch ? 0 : 1),
      /** Of the questions. */
      asks: native(1),
      /** Of what stands in the bar beside the watch, and of the foot. */
      bar: fly.interpolate({
        inputRange: [0, barFrom, 1],
        outputRange: [unseen, unseen, 1],
      }),
      /** Of what the dial has as the watch comes to the middle. */
      lands: fly.interpolate({
        inputRange: [0, 0.35, 1],
        outputRange: [1, unseen, unseen],
      }),
    };
  });
  const { fly, here, round, asks } = values;
  /** Whether the page is in view, whether the first question still waits, and whether the watch is in the middle for good. */
  const [entered, setEntered] = useState(inBar);
  const [waits, setWaits] = useState(!inBar);
  const [landed, setLanded] = useState(phase === 'result');
  const up = useRef(inBar);

  useFocusEffect(
    useCallback(() => {
      if (entered) return undefined;
      let stop: (() => void) | undefined;
      const timer = setTimeout(
        () => {
          stop = afterDrawing(() => {
            here.setValue(1);
            move(round, 1, still ? 0 : time.comes, soft).start();
            setEntered(true);
          });
        },
        fromWatch ? untilBare() : 0,
      );
      return () => {
        clearTimeout(timer);
        stop?.();
      };
    }, [entered, fromWatch, here, round, still]),
  );

  // The questions are there: the watch goes up.
  const asking = entered && phase === 'questions';
  useEffect(() => {
    if (!asking || up.current) return undefined;
    up.current = true;
    return afterDrawing(() => {
      round.setValue(0);
      move(fly, 1, still ? 0 : time.flight).start();
      setTimeout(
        () => {
          setWaits(false);
        },
        still ? 0 : time.question,
      );
      // From here on it is a page of its own, and goes softly over the one that it came from.
      navigation.setOptions({ animation: 'fade' });
    });
  }, [asking, round, fly, still, navigation]);

  /** The questions go out, and the watch flies back to the middle, once the sheet over the exam has gone. */
  const back = useCallback(
    (since: number, then: () => void) => {
      up.current = false;
      setTimeout(
        () => {
          move(asks, 0, still ? 0 : awayTime).start();
          move(fly, 0, still ? 0 : time.flight).start(then);
        },
        still ? 0 : Math.max(0, since + time.sheet - Date.now()),
      );
    },
    [asks, fly, still],
  );

  /** When the exam was handed in. */
  const since = useRef(0);
  const over = phase === 'result';
  useEffect(() => {
    if (over) since.current = Date.now();
  }, [over]);
  // Its result has been put up out of sight, so that nothing halts as the watch flies to it.
  useEffect(() => {
    if (!over || !made || !up.current) return undefined;
    round.setValue(1);
    return afterDrawing(() => {
      back(since.current, () => {
        setLanded(true);
      });
    });
  }, [over, made, back, round]);

  return {
    ...values,
    waits,
    /** Whether the watch stands in the middle with the result. */
    landed,
    /** What stands round the watch goes out, and then `make` makes the exam. */
    begin: (make: () => void) => {
      move(round, 0, still ? 0 : awayTime).start();
      afterDrawing(make);
    },
    /** The questions go out, before the watch flies back. */
    clears: () => {
      move(asks, 0, still ? 0 : awayTime).start();
    },
    /** The exam goes, and then the page can go. */
    end: (close: () => void) => {
      if (!fromWatch) {
        close();
        return;
      }
      navigation.setOptions({ animation: 'none' });
      back(Date.now(), close);
    },
    /** What stands round the watch goes out, and then the page can go. */
    leave: (close: () => void) => {
      if (fromWatch) navigation.setOptions({ animation: 'none' });
      move(round, 0, fromWatch && !still ? awayTime : 0).start(close);
    },
  };
}
