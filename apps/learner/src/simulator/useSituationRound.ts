// A round of traffic situations (S36, SWR-APP-394 to SWR-APP-398): up to five
// that the app chooses. A missed one comes back in the same round, with others
// in it, until the learner has it right. Each answer is stored on the device:
// an order before anything plays, and a drive when it ends.
import { meetAgain, nextSituations, teacherHelp, type TeacherHelp } from '@teoriproffs/core';
import {
  recordSituationAnswer,
  uuidV7,
  type StoredDrive,
  type StoredOrder,
  type StoredRoadDrive,
  type StoredSituation,
  type StoredSituationAnswer,
} from '@teoriproffs/local-store';
import { seedOf, seedOnRoad, variantsOf } from '@teoriproffs/simulator';
import { getRandomBytes } from 'expo-crypto';
import { useState } from 'react';

import { useWithoutAccount } from '../access/useAccess';
import { useStore } from '../store/StoreProvider';

import type { RideTask } from './ride';
import { withFilm, type SituationFacts } from './situationFacts';

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;
/** So many seeds lie between those of two situations beside each other, so that they begin with other traffic. */
const seedsApart = 3;

interface MetNow {
  /** What gives the traffic. The same seed gives the same vehicles at the same time. */
  readonly seed: number;
  readonly help: TeacherHelp;
}
/** A drive, with the traffic of this time and the help that the learner needs now. */
export type MetDrive = (StoredDrive & MetNow) | (StoredRoadDrive & MetNow);

/** Where the learner drives, and what the teacher asks for there. */
export const taskOf = (situation: MetDrive): RideTask =>
  situation.task === 'road'
    ? { place: situation.place, event: situation.event }
    : {
        place: situation.place,
        to: situation.to,
        traffic: situation.traffic,
        walks: situation.walks,
      };

/** A situation as the learner meets it now, with others in it than the last time. */
export type MetSituation = StoredOrder | MetDrive;

export interface SituationRound {
  roundId: string;
  /** How many situations the round has. */
  size: number;
  /** The place of the situation on the screen among them, counted from 1, when it is there for the first time. */
  number: number;
  /** Whether it comes back after a wrong answer. */
  again: boolean;
  /** The situation on the screen, as the learner meets it now. */
  situation: MetSituation;
  /** How many of the round's situations have an answer. */
  answered: number;
  /** Whether none follows the one on the screen, which the learner has solved. */
  last: boolean;
  /** Stores the learner's order, or the remarks of the teacher. The situation on the screen has one answer. */
  answer: (given: readonly string[], right: boolean) => void;
  /** Gives the situation on the screen once more, with others in it (SWR-APP-418). Its answer counts too. */
  repeat: () => MetSituation | undefined;
  /** Goes on, and gives the situation that comes, or undefined when the round is over. */
  next: () => MetSituation | undefined;
}

/**
 * The situation as the learner meets it when they have answered it so many
 * times: as its picture shows it the first time, and then with other vehicles
 * or turned, so that nobody meets the same picture again (SWR-APP-397). A drive
 * has other traffic each time, and is turned as well (SWR-APP-418).
 */
function metAs(situation: StoredSituation, times: number, help: TeacherHelp): MetSituation {
  if (situation.task === 'drive') {
    const { place, traffic, number } = situation;
    return {
      ...situation,
      place: { ...place, turned: (place.turned + times) % 4 },
      // The situations of an exercise begin at seeds of their own.
      seed: seedOf(traffic, number * seedsApart + times),
      help,
    };
  }
  if (situation.task === 'road') {
    const { event, number } = situation;
    return { ...situation, seed: seedOnRoad(event, number * seedsApart + times), help };
  }
  const looks = [situation, ...variantsOf(situation)];
  return looks[times % looks.length] ?? situation;
}

/**
 * @param facts What the learner had solved when the round began.
 * @param scope The situations that the round may take, in the order of the package. It has at least one.
 * @param film Whether it begins with a situation that has an introduction: the next one that has, or else the first.
 */
export function useSituationRound(
  packageId: string,
  { all, answers, records }: Pick<SituationFacts, 'all' | 'answers' | 'records'>,
  scope: readonly StoredSituation[],
  film: boolean,
): SituationRound {
  const db = useStore();
  const withoutAccount = useWithoutAccount();
  const [start] = useState(() => {
    const now = Date.now();
    const chosen = nextSituations(scope, records, now);
    const begins = film ? (withFilm(chosen) ?? withFilm(scope)) : undefined;
    const inOrder = begins === undefined ? chosen : [...new Set([begins, ...chosen])];
    return {
      roundId: uuidV7(now, getRandomBytes(idBytes)),
      situations: inOrder.slice(0, chosen.length),
    };
  });
  const [first] = start.situations;
  if (first === undefined) throw new Error('A round needs a situation.');
  /** How many times the learner has answered each situation, before this round and in it. */
  const [times, setTimes] = useState<ReadonlyMap<string, number>>(
    () => new Map([...records].map(([id, record]) => [id, record.times])),
  );
  /** What the learner has driven, before this round and in it. */
  const [drives, setDrives] = useState<readonly StoredSituationAnswer[]>(() => {
    const own = new Set(all.flatMap(({ id, task }) => (task === 'order' ? [] : [id])));
    return answers.filter(({ situationId }) => own.has(situationId));
  });
  /** The situations that are left, with the one on the screen first. */
  const [left, setLeft] = useState<readonly StoredSituation[]>(start.situations);
  const [situation, setSituation] = useState(() => met(first));
  /** The situations of the round that have an answer. */
  const [asked, setAsked] = useState<ReadonlySet<string>>(new Set());
  const [event, setEvent] = useState<StoredSituationAnswer>();
  const [again, setAgain] = useState(false);

  /** The situation as the learner meets it when it comes now. */
  function met(one: StoredSituation): MetSituation {
    return metAs(one, times.get(one.id) ?? 0, teacherHelp(drives));
  }

  function answer(given: readonly string[], right: boolean) {
    if (event !== undefined) return;
    const { id: situationId, task } = situation;
    const stored = recordSituationAnswer(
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
    );
    setEvent(stored);
    setTimes(new Map([...times, [situationId, (times.get(situationId) ?? 0) + 1]]));
    setAsked(new Set([...asked, situationId]));
    if (task !== 'order') setDrives([...drives, stored]);
  }

  function repeat(): MetSituation | undefined {
    const [now] = left;
    if (now === undefined || event === undefined) return undefined;
    const comes = met(now);
    setSituation(comes);
    setEvent(undefined);
    return comes;
  }

  function next(): MetSituation | undefined {
    const [now, ...others] = left;
    if (now === undefined || event === undefined) return undefined;
    const rest = event.right ? others : meetAgain(others, now);
    const [following] = rest;
    if (following === undefined) return undefined;
    const comes = met(following);
    setLeft(rest);
    setSituation(comes);
    setAgain(asked.has(comes.id));
    setEvent(undefined);
    return comes;
  }

  return {
    roundId: start.roundId,
    size: start.situations.length,
    number: asked.size + (asked.has(situation.id) ? 0 : 1),
    again,
    situation,
    answered: asked.size,
    last: event?.right === true && left.length === 1,
    answer,
    repeat,
    next,
  };
}
