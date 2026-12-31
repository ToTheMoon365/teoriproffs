import { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';

import { useFit } from '../../design/fit';

import { airOf, closenessOf } from './closeness';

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
  /** Whether the right answer shows. */
  answered: boolean;
  /** How much of the page the feedback covers, in dp. */
  under: number;
  /** How softly the page goes out over its foot, in dp. */
  fade: number;
  still: boolean;
}

/**
 * Lets the learner see the answers: before their own, that all of them show or
 * that more follow, and after it, their own and the right one over the
 * feedback, without a finger.
 */
export function useAnswersInView({ options, marked, answered, under, fade, still }: AnswersInView) {
  const fit = useFit();
  const scroll = useRef<ScrollViewInstance>(null);
  const page = useRef(0);
  const card = useRef<Stretch>(undefined);
  const answers = useRef(0);
  const stand = useRef(new Map<string, Stretch>());
  const [closeness, setCloseness] = useState(0);
  // They keep their places once the learner has answered.
  function place() {
    const heights = options.flatMap((id) => stand.current.get(id)?.height ?? []);
    if (answered || page.current === 0 || card.current === undefined) return;
    if (heights.length < options.length) return;
    const end = card.current.y + card.current.height;
    setCloseness(closenessOf(page.current - fade - end, heights, fit));
  }

  const ids = marked.join(' ');
  const [high, setHigh] = useState(0);
  const room = answered && under > 0 ? high - under : undefined;
  useEffect(() => {
    if (room === undefined || room <= 0) return;
    const lowest = ids.split(' ').reduce((low, id) => {
      const at = stand.current.get(id);
      return at === undefined ? low : Math.max(low, at.y + at.height);
    }, 0);
    const over = answers.current + lowest + 14 * fit - room;
    if (over > 0) scroll.current?.scrollTo({ y: over, animated: !still });
  }, [ids, room, still, fit]);

  return {
    scroll,
    air: airOf(closeness),
    pageAt: (height: number) => {
      page.current = height;
      setHigh(height);
      place();
    },
    cardAt: (at: Stretch) => {
      card.current = at;
      place();
    },
    answersAt: (y: number) => {
      answers.current = y;
    },
    optionAt: (id: string, { y, height }: Stretch) => {
      stand.current.set(id, { y, height });
      place();
    },
  };
}
