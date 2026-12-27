import { inAnswerOrder, nextInterval } from './answers.ts';
import { askedInSitting } from './mix.ts';

const dayMs = 24 * 60 * 60 * 1000;

/** What the core needs of a traffic situation of the simulator in the installed content release. */
export interface PracticeSituation {
  id: string;
  /** The exercise of a place that it belongs to, such as a left turn in a crossing (SWR-CMS-077). */
  exercise: string;
}

/** One try of the learner in a traffic situation, as the app stores it (SWR-APP-398). */
export interface SituationAnswer {
  situationId: string;
  /** Whether the rules allow the order that the learner gave, or whether the drive had no fault (SWR-APP-430). */
  right: boolean;
  /** The round of practice in which the learner answered. */
  roundId: string;
  /** When the learner answered, in milliseconds since 1970-01-01 UTC. */
  answeredAt: number;
}

/**
 * Where the learner is with a situation (SWR-APP-392): "new" before the first
 * answer, "solved" when the latest one that counts was right, and otherwise
 * "missed".
 */
export type SituationState = 'new' | 'solved' | 'missed';

/** What the core knows about one situation that the learner has answered. */
export interface SituationRecord {
  state: Exclude<SituationState, 'new'>;
  /** The latest answer that counts. */
  last: SituationAnswer;
  /** How many times the learner has answered it, with those that do not count. */
  times: number;
  /** The days from the last answer until a solved situation is due again, and 0 for a missed one. */
  intervalDays: number;
}

/**
 * One record per answered situation. Only the first answer in a round counts,
 * as for the road signs: when a missed one comes back in the same round, it is
 * for learning, so it stays missed until a later round (SWR-APP-392).
 *
 * A solved situation is due after 1 day, and after 3, 8, 20 and 50 days when
 * the learner has it right each time it is due (SWR-APP-404). An answer before
 * that day keeps the interval.
 */
export function situationRecords(
  answers: readonly SituationAnswer[],
): Map<string, SituationRecord> {
  const records = new Map<string, SituationRecord>();
  const counted = new Set<string>();
  for (const answer of inAnswerOrder(answers)) {
    const before = records.get(answer.situationId);
    const times = (before?.times ?? 0) + 1;
    const inRound = JSON.stringify([answer.roundId, answer.situationId]);
    if (before !== undefined && counted.has(inRound)) {
      records.set(answer.situationId, { ...before, times });
      continue;
    }
    counted.add(inRound);
    records.set(answer.situationId, {
      state: answer.right ? 'solved' : 'missed',
      last: answer,
      times,
      intervalDays: answer.right ? intervalAfter(before, answer.answeredAt) : 0,
    });
  }
  return records;
}

function intervalAfter(before: SituationRecord | undefined, answeredAt: number): number {
  if (before?.state !== 'solved') return nextInterval(0);
  return answeredAt >= dueAt(before) ? nextInterval(before.intervalDays) : before.intervalDays;
}

function dueAt(record: SituationRecord): number {
  return record.last.answeredAt + record.intervalDays * dayMs;
}

/** How many of the situations the learner has in each state, such as those of a place. */
export function situationCounts(
  situations: readonly { id: string }[],
  records: ReadonlyMap<string, SituationRecord>,
): Record<SituationState, number> {
  const counts = { new: 0, solved: 0, missed: 0 };
  for (const { id } of situations) counts[records.get(id)?.state ?? 'new'] += 1;
  return counts;
}

/**
 * Where the learner is with an exercise (SWR-APP-393): "missed" while one of
 * its situations is to be practised again, "solved" when all of them are
 * solved, "new" before the first answer, and otherwise "started".
 */
export type ExerciseState = SituationState | 'started';

export function exerciseState(
  situations: readonly { id: string }[],
  records: ReadonlyMap<string, SituationRecord>,
): ExerciseState {
  const counts = situationCounts(situations, records);
  if (counts.missed > 0) return 'missed';
  if (counts.solved === 0) return 'new';
  return counts.new === 0 ? 'solved' : 'started';
}

/** How many situations a round has, or fewer when there are fewer to choose from (SWR-APP-394). */
export const situationRoundSize = 5;
/** The most solved situations in a round while there are others to meet. */
const solvedInRound = 2;

/**
 * The situations of the learner's next round, in the order in which they come
 * (SWR-APP-395): the missed ones, with the one missed longest ago first; then
 * at most two solved ones that are due; and then the new ones, the first of
 * each exercise before the second of any, so that the round is not about one
 * rule and no exercise waits for the others. When too few are left, the solved
 * ones that are due next fill the round, and last those that the learner
 * solved in this sitting. The first new one comes before the solved
 * ones, because a round should begin with something new, and because only a new
 * one looks like its picture (SWR-APP-397). In the round, the ones that the
 * learner met in this sitting come after the others.
 *
 * `scope` is the situations that the round may take, in the order of the
 * package: every one that the learner may open, those of a place or those of an
 * exercise. The same answers always give the same round, because the page of
 * the simulator shows the first of it.
 */
export function nextSituations<Situation extends PracticeSituation>(
  scope: readonly Situation[],
  records: ReadonlyMap<string, SituationRecord>,
  now: number,
): Situation[] {
  const latest = [...records.values()].map(({ last }) => ({
    id: last.situationId,
    answeredAt: last.answeredAt,
  }));
  const justMet = askedInSitting(latest, now);
  const answered = scope.flatMap((situation) => {
    const record = records.get(situation.id);
    return record === undefined ? [] : [{ situation, record }];
  });
  const missed = answered
    .filter(({ record }) => record.state === 'missed')
    .sort((a, b) => a.record.last.answeredAt - b.record.last.answeredAt);
  const solved = answered
    .filter(({ record }) => record.state === 'solved')
    .sort((a, b) => dueAt(a.record) - dueAt(b.record));
  const earlier = solved.filter(({ situation }) => !justMet.has(situation.id));
  const due = earlier.filter(({ record }) => dueAt(record) <= now);
  const fresh = inTurn(scope).filter(({ id }) => !records.has(id));

  const room = Math.max(0, situationRoundSize - missed.length);
  const dueInRound = Math.max(Math.min(solvedInRound, room), room - fresh.length);
  const inOrder = [...missed, ...due.slice(0, dueInRound)].map(({ situation }) => situation);
  const toFill = [...earlier, ...solved].map(({ situation }) => situation);
  const chosen = [...new Set([...inOrder, ...fresh, ...toFill])].slice(0, situationRoundSize);
  const begins = chosen.filter(
    (situation) => records.get(situation.id)?.state === 'missed' || situation === fresh[0],
  );
  const round = [...new Set([...begins, ...chosen])];
  return [
    ...round.filter(({ id }) => !justMet.has(id)),
    ...round.filter(({ id }) => justMet.has(id)),
  ];
}

/** The first situation of each exercise, then the second of each, and so on. */
function inTurn<Situation extends PracticeSituation>(
  situations: readonly Situation[],
): Situation[] {
  const turns = new Map<string, number>();
  const rounds: Situation[][] = [];
  for (const situation of situations) {
    const turn = turns.get(situation.exercise) ?? 0;
    turns.set(situation.exercise, turn + 1);
    (rounds[turn] ??= []).push(situation);
  }
  return rounds.flat();
}

/** How many other situations come before a missed one comes back in its round. */
const situationsBeforeReturn = 2;

/**
 * What is left of a round after a wrong answer: the missed situation comes back
 * after two others, or last when fewer are left (SWR-APP-396).
 */
export function meetAgain<Item>(left: readonly Item[], missed: Item): Item[] {
  return [...left.slice(0, situationsBeforeReturn), missed, ...left.slice(situationsBeforeReturn)];
}

/**
 * How much the teacher in the seat beside says in a drive (SYS-269): 0 almost
 * nothing, 1 what the learner forgets, and 2 everything before it comes.
 */
export type TeacherHelp = 0 | 1 | 2;

/**
 * The help in the learner's next drive (SWR-APP-432). The first one has the
 * most. A drive without remarks takes one step off, and one with a fault puts
 * one back. A drive that only needed a reminder leaves the help as it was.
 */
export function teacherHelp(
  drives: readonly {
    readonly right: boolean;
    /** What the teacher remarked on. */
    readonly given: readonly string[];
    readonly answeredAt: number;
  }[],
): TeacherHelp {
  let help = 2;
  for (const { right, given } of inAnswerOrder(drives)) {
    if (!right) help = Math.min(2, help + 1);
    else if (given.length === 0) help = Math.max(0, help - 1);
  }
  return help as TeacherHelp;
}

/**
 * The situations that are open without an entitlement to the package: the first
 * one of each place that has any (SWR-APP-401).
 */
export function freeSituations<Situation extends PracticeSituation>(
  places: readonly { exercises: readonly { id: string }[] }[],
  situations: readonly Situation[],
): Situation[] {
  return places.flatMap(({ exercises }) => {
    const own = new Set(exercises.map(({ id }) => id));
    return situations.find(({ exercise }) => own.has(exercise)) ?? [];
  });
}

/**
 * The situations in the order of the package: by place, by exercise, and in the
 * exercise by their number (SWR-CMS-077).
 */
export function inPlaceOrder<Situation extends PracticeSituation & { number: number }>(
  situations: readonly Situation[],
  places: readonly { exercises: readonly { id: string }[] }[],
): Situation[] {
  return places.flatMap(({ exercises }) =>
    exercises.flatMap(({ id }) =>
      situations
        .filter(({ exercise }) => exercise === id)
        .sort((one, other) => one.number - other.number),
    ),
  );
}
