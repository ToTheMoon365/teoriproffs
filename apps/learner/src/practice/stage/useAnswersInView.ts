import { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';

import { useFit } from '../../design/fit';

import { airOf, closenessOf } from './closeness';

/** In dp at a fit of 1: the air between the answers that must show and the feedback. */
const overFeedback = 14;

/** Where something stands on its page, in dp. */
interface Stretch {
  y: number;
  height: number;
}

interface AnswersInView {
  /** The IDs of the options in their order. */
  options: readonly string[];
  /** Those that must show after the answer: the learner's own and the right one. */
  marked: readonly string[];
  /** Whether the right answer shows, and whether it has from the beginning, as in the review of an exam. */
  answered: boolean;
  revealed: boolean;
  /** How high the picture of the question is, and how low it may be in a review, in dp. */
  picture: { usual: number; least: number };
  /** How much of the page the feedback covers, in dp. */
  under: number;
  /** How softly the page goes out over its foot, in dp. */
  fade: number;
  still: boolean;
}

/**
 * Lets the learner see the answers: before their own, that all of them show or
 * that more follow, and after it, their own and the right one over the
 * feedback, without a finger. In a review, the picture gives them room, so that
 * the question shows with them.
 */
export function useAnswersInView({
  options,
  marked,
  answered,
  revealed,
  picture: { usual, least },
  under,
  fade,
  still,
}: AnswersInView) {
  const fit = useFit();
  const scroll = useRef<ScrollViewInstance>(null);
  const page = useRef(0);
  const card = useRef<Stretch>(undefined);
  const answers = useRef(0);
  const stand = useRef(new Map<string, Stretch>());
  const [closeness, setCloseness] = useState(0);
  /** How high the page is, what of the card is not its picture, with the air over it, and where the lowest of the marked answers ends. */
  const [high, setHigh] = useState(0);
  const [words, setWords] = useState(0);
  const [lowest, setLowest] = useState(0);
  function place() {
    const heights = options.flatMap((id) => stand.current.get(id)?.height ?? []);
    if (heights.length < options.length) return;
    setLowest(
      marked.reduce((low, id) => {
        const at = stand.current.get(id);
        return at === undefined ? low : Math.max(low, at.y + at.height);
      }, 0),
    );
    // They keep their places once the learner has answered.
    if (answered || page.current === 0 || card.current === undefined) return;
    const end = card.current.y + card.current.height;
    setCloseness(closenessOf(page.current - fade - end, heights, fit));
  }

  const air = airOf(closeness);
  const room = answered && under > 0 ? high - under : undefined;
  const rest = words + (air.under + overFeedback) * fit + lowest;
  const picture =
    revealed && room !== undefined && words > 0 && lowest > 0
      ? Math.min(usual, Math.max(least, room - rest))
      : usual;
  useEffect(() => {
    if (room === undefined || room <= 0 || lowest === 0) return;
    const over = revealed
      ? rest + picture - room
      : answers.current + lowest + overFeedback * fit - room;
    if (over > 0) scroll.current?.scrollTo({ y: over, animated: !still });
  }, [room, lowest, rest, picture, revealed, still, fit]);

  return {
    scroll,
    air,
    /** How high the picture is, in dp. */
    picture,
    pageAt: (height: number) => {
      page.current = height;
      setHigh(height);
      place();
    },
    cardAt: (at: Stretch) => {
      card.current = at;
      place();
    },
    /** What of the card is not its picture, with the air over the card. */
    wordsAt: setWords,
    answersAt: (y: number) => {
      answers.current = y;
    },
    optionAt: (id: string, { y, height }: Stretch) => {
      stand.current.set(id, { y, height });
      place();
    },
  };
}
