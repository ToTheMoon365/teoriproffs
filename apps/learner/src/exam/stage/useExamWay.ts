// How the stopwatch goes through an exam (S11, S12, S14, WP-258). Before the
// exam it stands in the middle of the page with the time in its dial. As the
// exam starts it flies up into the bar and is its clock, while the first
// question comes up from under it. The phone does all the moving by itself,
// and what comes has been drawn before it moves.
import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { pageStaysUnder } from '../../home/homeFrame';
import { afterDrawing, move, native, soft, unseen } from '../../part/motion';

import { awayTime, untilBare } from './bareWatch';

/** In ms: the words come, the watch flies, and the first question begins to come up while it does. */
const time = { comes: 260, flight: 660, question: 170 } as const;
/** The share of its way at which what stands beside the watch in the bar begins to come. */
const barFrom = 0.82;

/**
 * @param fromWatch Whether Prov opened the page, whose watch stands in the same place.
 * @param runs Whether an exam goes on, so that its questions are there.
 */
export function useExamWay({ fromWatch, runs }: { fromWatch: boolean; runs: boolean }) {
  const still = useReducedMotion();
  const navigation = useNavigation();
  const [flies] = useState(fromWatch || !runs);
  const [values] = useState(() => {
    const fly = native(flies ? 0 : 1);
    return {
      /** Where the watch is, from 0 in the middle to 1 in the bar. */
      fly,
      /** How much shows of the ground and the watch, which lie over those of Prov. */
      here: native(fromWatch && pageStaysUnder ? unseen : 1),
      /** Of what stands round the watch before the exam. */
      start: native(fromWatch ? 0 : 1),
      /** Of what stands in the bar beside the watch, and of the foot. */
      bar: fly.interpolate({
        inputRange: [0, barFrom, 1],
        outputRange: [unseen, unseen, 1],
      }),
    };
  });
  const { fly, here, start } = values;
  /** Whether the page is in view, and whether the first question still waits. */
  const [entered, setEntered] = useState(!flies);
  const [waits, setWaits] = useState(flies);
  const goes = useRef(!flies);

  useFocusEffect(
    useCallback(() => {
      if (entered) return undefined;
      let stop: (() => void) | undefined;
      const timer = setTimeout(
        () => {
          stop = afterDrawing(() => {
            here.setValue(1);
            move(start, 1, still ? 0 : time.comes, soft).start();
            setEntered(true);
          });
        },
        fromWatch ? untilBare() : 0,
      );
      return () => {
        clearTimeout(timer);
        stop?.();
      };
    }, [entered, fromWatch, here, start, still]),
  );

  // The questions are there: the watch goes up.
  useEffect(() => {
    if (!entered || !runs || goes.current) return undefined;
    goes.current = true;
    const stop = afterDrawing(() => {
      start.setValue(0);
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
    return stop;
  }, [entered, runs, start, fly, still, navigation]);

  return {
    ...values,
    waits,
    /** What stands round the watch goes out, and then `make` makes the exam. */
    begin: (make: () => void) => {
      move(start, 0, still ? 0 : awayTime).start();
      afterDrawing(make);
    },
    /** What stands round the watch goes out, and then the page can go. */
    leave: (close: () => void) => {
      move(start, 0, fromWatch && !still ? awayTime : 0).start(close);
    },
  };
}
