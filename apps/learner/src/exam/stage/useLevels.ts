import { useState } from 'react';

/** Questions of an exam to go through, and the place among them where the learner stands, counted from 0. */
export interface Walk {
  /** All of them, those that the learner missed, or those that a page named. */
  row: 'all' | 'missed' | 'named';
  at: number;
}

type Level = 'sheet' | Walk;

/**
 * Where the learner is in the review of an exam (S15): at its corrected answer
 * sheet or at one of its questions. Each opens over the one before it, and Back
 * goes one level up.
 */
export function useLevels(first: Level) {
  const [levels, setLevels] = useState<readonly Level[]>([first]);
  /** The questions that show, or that lie under the sheet. */
  const [walk, setWalk] = useState<Walk>(first === 'sheet' ? { row: 'missed', at: 0 } : first);
  const [visited, setVisited] = useState(first !== 'sheet');
  const under = levels.at(-2);
  return {
    sheet: levels.at(-1) === 'sheet',
    walk,
    /** Whether the learner has been at a question. */
    visited,
    /** Where Back leads, or undefined when it leaves the review. */
    under,
    open: (level: Level) => {
      setLevels([...levels, level]);
      if (level === 'sheet') return;
      setWalk(level);
      setVisited(true);
    },
    /** To another question of the same row. */
    go: (at: number) => {
      const next = { ...walk, at };
      setWalk(next);
      setLevels([...levels.slice(0, -1), next]);
    },
    up:
      under === undefined
        ? undefined
        : () => {
            setLevels(levels.slice(0, -1));
            if (under !== 'sheet') setWalk(under);
          },
  };
}
