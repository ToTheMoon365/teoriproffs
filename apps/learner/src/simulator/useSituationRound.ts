// A round of traffic situations (S36, SWR-APP-394 to SWR-APP-398): up to five
// that the app chooses. A missed one comes back in the same round, with others
// in it, until the learner has it right. Each answer is stored on the device
// before anything plays.
import { meetAgain, nextSituations } from '@teoriproffs/core';
import {
  recordSituationAnswer,
  uuidV7,
  type StoredSituation,
  type StoredSituationAnswer,
} from '@teoriproffs/local-store';
import { variantsOf } from '@teoriproffs/simulator';
import { getRandomBytes } from 'expo-crypto';
import { useState } from 'react';

import { useWithoutAccount } from '../access/useAccess';
import { useStore } from '../store/StoreProvider';

import type { SituationFacts } from './situationFacts';

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;

export interface SituationRound {
  roundId: string;
  /** How many situations the round has. */
  size: number;
  /** The place of the situation on the screen among them, counted from 1, when it is there for the first time. */
  number: number;
  /** Whether it comes back after a wrong answer. */
  again: boolean;
  /** The situation on the screen, as the learner meets it now. */
  situation: StoredSituation;
  /** How many of the round's situations have an answer. */
  answered: number;
  /** Whether none follows the one on the screen, which the learner has solved. */
  last: boolean;
  /** Stores the learner's order. Only the first try of the situation on the screen is an answer. */
  answer: (given: readonly string[], right: boolean) => void;
  /** Goes on, and gives the situation that comes, or undefined when the round is over. */
  next: () => StoredSituation | undefined;
}

/**
 * The situation as the learner meets it when they have answered it so many
 * times: as its picture shows it the first time, and then with other vehicles
 * or turned, so that nobody meets the same picture again (SWR-APP-397).
 */
function metAs(situation: StoredSituation, times: number): StoredSituation {
  const looks = [situation, ...variantsOf(situation)];
  return looks[times % looks.length] ?? situation;
}

/**
 * @param facts What the learner had solved when the round began.
 * @param scope The situations that the round may take, in the order of the package. It has at least one.
 */
export function useSituationRound(
  packageId: string,
  { records }: Pick<SituationFacts, 'records'>,
  scope: readonly StoredSituation[],
): SituationRound {
  const db = useStore();
  const withoutAccount = useWithoutAccount();
  const [start] = useState(() => {
    const now = Date.now();
    return {
      roundId: uuidV7(now, getRandomBytes(idBytes)),
      situations: nextSituations(scope, records, now),
    };
  });
  const [first] = start.situations;
  if (first === undefined) throw new Error('A round needs a situation.');
  /** How many times the learner has answered each situation, before this round and in it. */
  const [times, setTimes] = useState<ReadonlyMap<string, number>>(
    () => new Map([...records].map(([id, record]) => [id, record.times])),
  );
  /** The situations that are left, with the one on the screen first. */
  const [left, setLeft] = useState<readonly StoredSituation[]>(start.situations);
  const [situation, setSituation] = useState(() => metAs(first, times.get(first.id) ?? 0));
  /** The situations of the round that have an answer. */
  const [asked, setAsked] = useState<ReadonlySet<string>>(new Set());
  const [event, setEvent] = useState<StoredSituationAnswer>();
  const [again, setAgain] = useState(false);

  function answer(given: readonly string[], right: boolean) {
    if (event !== undefined) return;
    const { id: situationId } = situation;
    setEvent(
      recordSituationAnswer(
        db,
        {
          package: packageId,
          situationId,
          given,
          right,
          roundId: start.roundId,
          withoutAccount,
        },
        { now: Date.now(), random: getRandomBytes(idBytes) },
      ),
    );
    setTimes(new Map([...times, [situationId, (times.get(situationId) ?? 0) + 1]]));
    setAsked(new Set([...asked, situationId]));
  }

  function next(): StoredSituation | undefined {
    const [now, ...others] = left;
    if (now === undefined || event === undefined) return undefined;
    const rest = event.right ? others : meetAgain(others, now);
    const [following] = rest;
    if (following === undefined) return undefined;
    const met = metAs(following, times.get(following.id) ?? 0);
    setLeft(rest);
    setSituation(met);
    setAgain(asked.has(met.id));
    setEvent(undefined);
    return met;
  }

  return {
    roundId: start.roundId,
    size: start.situations.length,
    number: asked.size + (event === undefined ? 1 : 0),
    again,
    situation,
    answered: asked.size,
    last: event?.right === true && left.length === 1,
    answer,
    next,
  };
}
