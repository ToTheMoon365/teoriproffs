// What the learner has done in a right-of-way situation, from the first number
// to the right order (S36). The scene and the sheet both follow it.
import type { RightOfWay } from '@teoriproffs/simulator';

/**
 * The learner gives the order, everyone drives, and then two almost touch or
 * everyone has passed.
 */
export type Phase = 'ask' | 'drive' | 'mistake' | 'solved';

export interface Answer {
  readonly phase: Phase;
  /** Those who have a number, from the first, and then the order in which everyone drives. */
  readonly order: readonly string[];
  /** Goes up by one each time that everyone drives. */
  readonly run: number;
  /** Whether the learner's own order was right, once it has been tried. */
  readonly right: boolean | undefined;
}

export const noAnswer: Answer = { phase: 'ask', order: [], run: 0, right: undefined };

export type Step =
  /** A tap on a road user: it gets the next number, or gives its number back (SWR-APP-358). */
  | { readonly type: 'pick'; readonly id: string }
  /** Kör. */
  | { readonly type: 'drive' }
  /** Everyone has driven, or two almost touch. */
  | { readonly type: 'played' }
  /** Se rätt ordning and Se igen (SWR-APP-366). */
  | { readonly type: 'show' }
  /** Another situation. */
  | { readonly type: 'begin' };

/** The next moment of an answer. What does not fit the moment, such as a tap that comes late, changes nothing. */
export function next(task: RightOfWay, answer: Answer, step: Step): Answer {
  const { phase, order, run } = answer;
  const everyone = order.length === task.waiting.length;
  switch (step.type) {
    case 'pick': {
      if (phase !== 'ask' || !task.waiting.some(({ id }) => id === step.id)) return answer;
      const picked = order.includes(step.id)
        ? order.filter((id) => id !== step.id)
        : [...order, step.id];
      return { ...answer, order: picked };
    }
    case 'drive':
      return phase === 'ask' && everyone
        ? {
            phase: 'drive',
            order,
            run: run + 1,
            right: task.mistakeIn(order) === undefined,
          }
        : answer;
    case 'played':
      return phase === 'drive'
        ? { ...answer, phase: task.mistakeIn(order) === undefined ? 'solved' : 'mistake' }
        : answer;
    case 'show':
      return phase === 'mistake'
        ? { ...answer, phase: 'drive', order: task.order ?? order, run: run + 1 }
        : phase === 'solved'
          ? { ...answer, phase: 'drive', run: run + 1 }
          : answer;
    case 'begin':
      return noAnswer;
  }
}
