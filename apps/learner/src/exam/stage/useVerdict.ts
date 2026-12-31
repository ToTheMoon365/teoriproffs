import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { answerHaptic } from '../../design/haptics';
import { afterDrawing, move, native, soft, unseen } from '../../part/motion';

/** In ms: how long the hand sweeps at least and how much longer for a whole round, and then the score comes, its words, and the way on. */
const time = { sweep: 700, round: 900, score: 340, words: 320, way: 300 } as const;
/** In ms: how long the hand rests before it goes, and how long the words and the way on wait after the score. */
const waits = { hand: 160, words: 120, way: 300 } as const;

interface Verdict {
  /** Whether the learner has just handed the exam in, or still will on this page. */
  fresh: boolean;
  /** Whether its result is there and the watch stands in the middle. */
  ready: boolean;
  /** The share of right answers, from 0 to 1. */
  share: number;
  passed: boolean;
  /** What screen readers hear. */
  spoken: string;
}

/**
 * How the learner gets to know how an exam went (S14, SWR-APP-251): the hand
 * of the stopwatch sweeps up to the score, and then the score, the word and the
 * way on come one after another, with the haptic of a right answer for an exam
 * that they passed. An exam from Dina prov, and one with reduced motion, has
 * it all there at once.
 */
export function useVerdict({ fresh, ready, share, passed, spoken }: Verdict) {
  const still = useReducedMotion();
  const [sweeps] = useState(fresh && !still);
  /** Whether everything is there and nothing moves any more. */
  const [settled, setSettled] = useState(!fresh);
  const [values] = useState(() => {
    // The phone has drawn it all before it comes.
    const from = sweeps ? unseen : 1;
    return {
      /** How much shows of the hand, and how far it has gone, from 0 to 1. */
      hand: native(1),
      run: native(0),
      /** How much shows of the score, of its words and of the way on. */
      says: native(from),
      words: native(from),
      way: native(from),
    };
  });
  const say = useEffectEvent(() => {
    if (passed) answerHaptic(true);
    AccessibilityInfo.announceForAccessibility(spoken);
  });
  const said = useRef(!fresh);
  useEffect(() => {
    if (!ready || said.current) return undefined;
    said.current = true;
    if (!sweeps) {
      say();
      return afterDrawing(() => {
        setSettled(true);
      });
    }
    const { hand, run, says, words, way } = values;
    return afterDrawing(() => {
      Animated.sequence([
        Animated.delay(waits.hand),
        move(run, 1, time.sweep + time.round * share),
      ]).start(() => {
        say();
        Animated.parallel([
          move(hand, 0, time.score),
          move(says, 1, time.score, soft),
          Animated.sequence([Animated.delay(waits.words), move(words, 1, time.words, soft)]),
          Animated.sequence([Animated.delay(waits.way), move(way, 1, time.way, soft)]),
        ]).start(() => {
          setSettled(true);
        });
      });
    });
  }, [ready, sweeps, values, share]);
  return { ...values, sweeps, settled };
}
