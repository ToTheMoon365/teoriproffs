// A round of road sign practice (S19, SWR-APP-272 to SWR-APP-276): ten signs
// that the app chooses, or every sign in no order, each asked the way that the
// learner needs next. A
// missed sign comes back in the same round until the learner has it right.
// Each answer is stored on the device before the feedback shows.
import { askAgain, mixedSigns, signRound, type SignQuestion } from '@teoriproffs/core';
import {
  recordSignAnswer,
  uuidV7,
  type StoredRoadSign,
  type StoredSignAnswer,
} from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useState } from 'react';

import { useWithoutAccount } from '../access/useAccess';
import { useStore } from '../store/StoreProvider';

import { toRoundSign, type SignFacts } from './signFacts';

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;
/** A mixed round may hold hundreds of signs. So many of its questions are made at a time, once so few are left. */
const atATime = { made: 10, left: 5 } as const;

interface SignRound {
  roundId: string;
  /** How many signs the round asks about. */
  size: number;
  /** The place of the sign on the screen among the signs of the round, counted from 1. */
  number: number;
  /** Whether the sign on the screen comes back after a wrong answer. */
  again: boolean;
  /** The question on the screen, or undefined when none is left. */
  question: SignQuestion | undefined;
  /** The sign that the learner has chosen and not yet answered with. */
  selected: string | undefined;
  /** The stored answer to the question on the screen, once the learner has answered. */
  answer: StoredSignAnswer | undefined;
  /** Whether no question follows the answered one, so that the end comes next. */
  last: boolean;
  /** How many of the round's signs have an answer. */
  answered: number;
  select: (signId: string) => void;
  /** Stores the answer. The feedback comes from the stored event. */
  submit: () => StoredSignAnswer | undefined;
  next: () => void;
}

/**
 * @param facts What the learner knew when the round began.
 * @param scope The signs that the round may ask about: every sign that the learner may study, or a group.
 * @param every Whether it asks about all of them.
 */
export function useSignRound(
  packageId: string,
  facts: SignFacts,
  scope: readonly StoredRoadSign[],
  every: boolean,
): SignRound {
  const db = useStore();
  const withoutAccount = useWithoutAccount();
  /** The questions about these signs. */
  const ask = (signs: readonly StoredRoadSign[], now: number) =>
    signRound(
      {
        scope: signs.map(toRoundSign),
        pool: facts.open.map(toRoundSign),
        answers: facts.answers,
        now,
        every,
      },
      Math.random,
    );
  const [start] = useState(() => {
    const now = Date.now();
    const signs = every ? mixedSigns(scope, facts.answers, now, Math.random) : scope;
    const questions = ask(every ? signs.slice(0, atATime.made) : signs, now);
    return {
      roundId: uuidV7(now, getRandomBytes(idBytes)),
      signs,
      questions,
      size: every ? signs.length : questions.length,
    };
  });
  /** The questions that are left, with the one on the screen first, and how many signs of the round have had theirs made. */
  const [left, setLeft] = useState<readonly SignQuestion[]>(start.questions);
  const [made, setMade] = useState(start.questions.length);
  /** The signs of the round that have an answer. */
  const [asked, setAsked] = useState<ReadonlySet<string>>(new Set());
  /** The signs that the learner has missed, which come back. */
  const [missed, setMissed] = useState<ReadonlySet<string>>(new Set());
  const [selected, setSelected] = useState<string>();
  const [answer, setAnswer] = useState<StoredSignAnswer>();

  const question = left[0];
  const again = question !== undefined && missed.has(question.signId);

  function select(signId: string) {
    if (answer === undefined) setSelected(signId);
  }

  function submit(): StoredSignAnswer | undefined {
    if (question === undefined || selected === undefined || answer !== undefined) return undefined;
    const event = recordSignAnswer(
      db,
      {
        package: packageId,
        signId: question.signId,
        direction: question.direction,
        chosenId: selected,
        roundId: start.roundId,
        withoutAccount,
      },
      { now: Date.now(), random: getRandomBytes(idBytes) },
    );
    setAnswer(event);
    setSelected(undefined);
    setAsked(new Set([...asked, question.signId]));
    if (made < start.size && left.length <= atATime.left) {
      const more = start.signs.slice(made, made + atATime.made);
      setLeft([...left, ...ask(more, Date.now())]);
      setMade(made + more.length);
    }
    return event;
  }

  function next() {
    if (question === undefined || answer === undefined) return;
    const rest = left.slice(1);
    if (answer.chosenId === answer.signId) {
      setLeft(rest);
    } else {
      setLeft(askAgain(rest, question, Math.random));
      setMissed(new Set([...missed, question.signId]));
    }
    setAnswer(undefined);
  }

  return {
    roundId: start.roundId,
    size: start.size,
    number: asked.size + (answer === undefined && !again ? 1 : 0),
    again,
    question,
    selected,
    answer,
    last: answer !== undefined && answer.chosenId === answer.signId && left.length === 1,
    answered: asked.size,
    select,
    submit,
    next,
  };
}
