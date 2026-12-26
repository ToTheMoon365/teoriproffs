import { describe, expect, it } from 'vitest';

import {
  exerciseState,
  freeSituations,
  inPlaceOrder,
  meetAgain,
  nextSituations,
  situationCounts,
  situationRecords,
  situationRoundSize,
  teacherHelp,
  type PracticeSituation,
  type SituationAnswer,
} from '../src/index.ts';

const hourMs = 60 * 60 * 1000;
const dayMs = 24 * hourMs;
const start = Date.UTC(2026, 11, 26, 18);

/** Situations such as left-1 to left-4 in an exercise. */
function exercise(id: string, count: number): PracticeSituation[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${id}-${String(index + 1)}`,
    exercise: id,
  }));
}

/** Three exercises, with four, three and two situations. */
const situations = [...exercise('signs', 4), ...exercise('left', 3), ...exercise('right', 2)];

/** An answer, right or not, some milliseconds after the start. */
function answer(situationId: string, right: boolean, roundId: string, at = 0): SituationAnswer {
  return { situationId, right, roundId, answeredAt: start + at };
}

const recordOf = (answers: SituationAnswer[]) => situationRecords(answers).get('left-1');
const idsOf = (round: readonly PracticeSituation[]) => round.map(({ id }) => id);

/** The IDs of the next round after the answers. */
function roundAfter(answers: SituationAnswer[], at = 0, scope = situations): string[] {
  return idsOf(nextSituations(scope, situationRecords(answers), start + at));
}

describe('TC-APP-307 where the learner is with the situations (SWR-APP-392, SWR-APP-393)', () => {
  it('is new, then solved after a right answer and missed after a wrong one', () => {
    expect(recordOf([])).toBeUndefined();
    const solved = answer('left-1', true, 'r1');
    expect(recordOf([solved])).toMatchObject({ state: 'solved', last: solved, times: 1 });
    const missed = answer('left-1', false, 'r2', 1);
    // The order of the events in the list does not matter, only their times.
    expect(recordOf([missed, solved])).toMatchObject({ state: 'missed', last: missed, times: 2 });
    expect(recordOf([solved, missed, answer('left-1', true, 'r3', 2)])?.state).toBe('solved');
  });

  it('counts only the first answer about a situation in a round', () => {
    const round = [answer('left-1', false, 'r1'), answer('left-1', true, 'r1', 1)];
    expect(recordOf(round)).toMatchObject({ state: 'missed', last: round[0], times: 2 });
    expect(recordOf([...round, answer('left-1', true, 'r2', 2)])).toMatchObject({
      state: 'solved',
      times: 3,
    });
  });

  it('makes a solved one due after 1, 3 and 8 days, and an earlier answer changes nothing', () => {
    const days = (...ats: number[]) =>
      recordOf(ats.map((day, index) => answer('left-1', true, String(index), day * dayMs)))
        ?.intervalDays;
    expect(days(0)).toBe(1);
    expect(days(0, 1)).toBe(3);
    expect(days(0, 1, 2)).toBe(3);
    expect(days(0, 1, 5)).toBe(8);
    expect(recordOf([answer('left-1', false, 'r1')])?.intervalDays).toBe(0);
  });

  it('counts the situations in each state, and gives an exercise the state that its symbol shows', () => {
    const left = exercise('left', 3);
    const stateOf = (...answers: SituationAnswer[]) =>
      exerciseState(left, situationRecords(answers));
    const [one, two, three] = [1, 2, 3].map((n) => answer(`left-${String(n)}`, true, 'r1', n));
    if (one === undefined || two === undefined || three === undefined) throw new Error();
    expect(stateOf()).toBe('new');
    // An answer in another exercise does not begin this one.
    expect(stateOf(answer('right-1', true, 'r1'))).toBe('new');
    expect(stateOf(one)).toBe('started');
    expect(stateOf(one, two, three)).toBe('solved');
    expect(stateOf(one, two, three, answer('left-2', false, 'r2', 9))).toBe('missed');
    expect(
      situationCounts(left, situationRecords([one, answer('left-2', false, 'r1', 2)])),
    ).toEqual({ new: 1, solved: 1, missed: 1 });
  });
});

describe('TC-APP-308 the situations of a round (SWR-APP-394, SWR-APP-395)', () => {
  it('begins with the first of each exercise in turn, in the order of the package', () => {
    expect(roundAfter([])).toEqual(['signs-1', 'left-1', 'right-1', 'signs-2', 'left-2']);
    expect(roundAfter([], 0, exercise('left', 3))).toEqual(['left-1', 'left-2', 'left-3']);
    expect(roundAfter([], 0, [])).toEqual([]);
  });

  it('lets no exercise wait for the others, also when a round has no room for them all', () => {
    const six = ['a', 'b', 'c', 'd', 'e', 'f'].flatMap((id) => exercise(id, 4));
    const first = roundAfter([], 0, six);
    expect(first).toEqual(['a-1', 'b-1', 'c-1', 'd-1', 'e-1']);
    const solved = first.map((id, at) => answer(id, true, 'r1', at));
    expect(roundAfter(solved, 2 * hourMs, six)).toEqual(['f-1', 'a-2', 'b-2', 'c-2', 'd-2']);
    // Two days later two solved ones take their places, and the sixth exercise still comes first.
    expect(roundAfter(solved, 2 * dayMs, six)).toEqual(['f-1', 'a-1', 'b-1', 'a-2', 'b-2']);
  });

  it('gives the same round for the same answers, so that the page shows what comes', () => {
    const answers = [answer('left-1', false, 'r1'), answer('signs-1', true, 'r1', 1)];
    expect(roundAfter(answers, dayMs)).toEqual(roundAfter(answers, dayMs));
  });

  it('puts the missed ones first, the one missed longest ago before the others', () => {
    const missed = [answer('right-1', false, 'r1', 5), answer('signs-3', false, 'r1', 1)];
    expect(roundAfter(missed, 2 * hourMs)).toEqual([
      'signs-3',
      'right-1',
      'signs-1',
      'left-1',
      'signs-2',
    ]);
  });

  it('puts the ones that the learner met in this sitting after the others', () => {
    // Missed a minute ago: it is in the next round, but not at once.
    const round = roundAfter([answer('left-1', false, 'r1')], 60_000);
    expect(round).toHaveLength(situationRoundSize);
    expect(round.at(-1)).toBe('left-1');
    expect(round[0]).toBe('signs-1');
  });

  it('repeats at most two solved ones while there are new ones, and more when there are none', () => {
    const solved = (ids: string[]) => ids.map((id, index) => answer(id, true, 'r1', index));
    const four = solved(['signs-1', 'signs-2', 'left-1', 'right-1']);
    // Two days later all four are due. The round begins with a new one all the same.
    expect(roundAfter(four, 2 * dayMs)).toEqual([
      'left-2',
      'signs-1',
      'signs-2',
      'right-2',
      'signs-3',
    ]);
    // Before that day none of them comes while there are enough new ones.
    expect(roundAfter(four, 2 * hourMs)).toEqual([
      'left-2',
      'right-2',
      'signs-3',
      'left-3',
      'signs-4',
    ]);
    // With one new one left, the due ones fill the round.
    const most = solved(idsOf(situations).filter((id) => id !== 'left-3'));
    expect(roundAfter(most, 2 * dayMs)).toEqual([
      'left-3',
      'signs-1',
      'signs-2',
      'signs-3',
      'signs-4',
    ]);
  });

  it('puts a missed one before the new one, and the new one before the solved ones', () => {
    const answers = [
      answer('signs-1', true, 'r1'),
      answer('left-1', false, 'r1', 1),
      answer('right-1', true, 'r1', 2),
    ];
    expect(roundAfter(answers, 2 * dayMs)).toEqual([
      'left-1',
      'signs-2',
      'signs-1',
      'right-1',
      'left-2',
    ]);
  });

  it('fills the round with those solved in this sitting last of all', () => {
    const all = idsOf(situations).map((id, index) => answer(id, true, 'r1', index));
    // Everything is solved just now: the ones due next come first.
    expect(roundAfter(all, 60_000)).toEqual(idsOf(situations).slice(0, 5));
    // Solved an hour ago but not due: before the one that was solved now.
    const again = answer('signs-1', true, 'r2', 3 * hourMs);
    expect(roundAfter([...all, again], 3 * hourMs + 1)).toEqual([
      'signs-2',
      'signs-3',
      'signs-4',
      'left-1',
      'left-2',
    ]);
  });

  it('gives new situations round after round, until the learner has met them all', () => {
    const answers: SituationAnswer[] = [];
    const met: string[] = [];
    for (const [round, size] of [5, 4].entries()) {
      const next = roundAfter(answers, round * 60_000).slice(0, size);
      met.push(...next);
      answers.push(...next.map((id, at) => answer(id, true, String(round), round * 60_000 + at)));
    }
    expect([...met].sort()).toEqual([...idsOf(situations)].sort());
  });
});

describe('TC-APP-309 a missed situation comes back (SWR-APP-396)', () => {
  it('comes back after two others, or last when fewer are left', () => {
    expect(meetAgain(['a', 'b', 'c', 'd'], 'x')).toEqual(['a', 'b', 'x', 'c', 'd']);
    expect(meetAgain(['a'], 'x')).toEqual(['a', 'x']);
    expect(meetAgain([], 'x')).toEqual(['x']);
  });
});

describe('the order and the free situations of the package (SWR-CMS-077, SWR-APP-401)', () => {
  const places = [
    { exercises: [{ id: 'signs' }, { id: 'left' }] },
    { exercises: [] },
    { exercises: [{ id: 'empty' }, { id: 'right' }] },
  ];
  const numbered = situations.map((situation) => ({
    ...situation,
    number: Number(situation.id.slice(-1)),
  }));

  it('puts the situations by place, by exercise and by their number', () => {
    expect(idsOf(inPlaceOrder([...numbered].reverse(), places))).toEqual(idsOf(situations));
  });

  it('opens the first situation of each place that has any', () => {
    expect(idsOf(freeSituations(places, situations))).toEqual(['signs-1', 'right-1']);
    expect(freeSituations(places, [])).toEqual([]);
  });
});

describe('TC-APP-323 help that fades (SWR-APP-432, SYS-269)', () => {
  const drive = (index: number, right: boolean, ...given: readonly string[]) => ({
    right,
    given,
    answeredAt: start + index,
  });
  const drives = [
    drive(0, true),
    drive(1, true),
    drive(2, false, 'yielding:braked'),
    drive(3, true, 'signals:late'),
  ];

  it('starts with the most, and follows the last drives', () => {
    const helps = [0, 1, 2, 3, 4].map((count) => teacherHelp(drives.slice(0, count)));
    expect(helps).toEqual([2, 1, 0, 1, 1]);
    // In the order in which the learner drove, and not in the order of the list.
    expect(teacherHelp([...drives].reverse())).toBe(1);
  });

  it('never goes under the least or over the most', () => {
    const good = [0, 1, 2, 3, 4].map((index) => drive(index, true));
    expect(teacherHelp(good)).toBe(0);
    expect(teacherHelp([...good, drive(5, false, 'flow:stood')])).toBe(1);
    expect(teacherHelp([drive(0, false, 'flow:stood'), drive(1, false, 'flow:stood')])).toBe(2);
  });
});
