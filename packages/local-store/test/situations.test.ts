import { situationRecords } from '@teoriproffs/core';
import { buildRelease, type ContentRelease } from '@teoriproffs/content-schema';
import { loadTestPackage } from '@teoriproffs/test-package';
import { afterEach, describe, expect, it } from 'vitest';

import {
  answerEvents,
  installRelease,
  migrate,
  publishedSituations,
  recordSituationAnswer,
  signAnswers,
  situationAnswers,
  uuidV7,
  type Database,
  type NewSituationAnswer,
} from '../src/index.ts';

import { memoryDatabase } from './sqlite.ts';

const testPackage = loadTestPackage();
const random = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const start = Date.UTC(2026, 11, 26, 18);

/** A release of the test package with its traffic situations, numbered 3. */
function situationRelease(): ContentRelease {
  const { release, problems } = buildRelease(
    {
      definition: testPackage.definition,
      items: [
        ...testPackage.questions,
        ...testPackage.roadSigns,
        ...testPackage.theorySections,
        ...testPackage.moments,
        ...testPackage.lessons,
        ...testPackage.situations,
      ],
      provisions: testPackage.provisions,
      coursePlan: testPackage.coursePlan,
    },
    { builtAt: '2026-12-26T10:00:00.000Z' },
  );
  expect(problems).toEqual([]);
  return { ...release, number: 3 };
}

const databases: (Database & { close(): void })[] = [];

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

/** A new store with the test package. */
function storeWithSituations(): Database {
  const db = memoryDatabase();
  databases.push(db);
  migrate(db);
  installRelease(db, situationRelease(), '2026-12-26T11:00:00.000Z');
  return db;
}

const wrongAnswer: NewSituationAnswer = {
  package: 'test',
  situationId: 'test-situation-2',
  given: ['you', 'truck'],
  right: false,
  roundId: 'round-1',
};

describe('the answers in the traffic situations (SWR-APP-398)', () => {
  it('TC-APP-311 stores each answer as an event apart from the answers of the questions, and refuses any change to it', () => {
    const db = storeWithSituations();

    // The app plays what happens from the returned event, after it is stored.
    const event = recordSituationAnswer(db, wrongAnswer, { now: start, random });
    expect(event).toEqual({
      id: uuidV7(start, random),
      package: 'test',
      situationId: 'test-situation-2',
      situationVersion: 1,
      release: 3,
      given: ['you', 'truck'],
      right: false,
      roundId: 'round-1',
      answeredAt: start,
    });
    expect(situationAnswers(db, 'test')).toEqual([event]);
    expect(situationAnswers(db, 'other')).toEqual([]);

    // The estimates and the sync read the answer events, which never hold an answer in a situation.
    expect(answerEvents(db, 'test')).toEqual([]);
    expect(signAnswers(db, 'test')).toEqual([]);
    expect(() => db.runSync('UPDATE situation_answers SET correct = 1', [])).toThrow(
      'An answer in a traffic situation cannot change.',
    );
    expect(() => db.runSync('DELETE FROM situation_answers', [])).toThrow(
      'An answer in a traffic situation cannot be deleted.',
    );
  });

  it('gives the core which situations are solved, and keeps the order when the clock goes back', () => {
    const db = storeWithSituations();
    const solved = { ...wrongAnswer, right: true, given: ['truck', 'you'] };
    recordSituationAnswer(db, wrongAnswer, { now: start, random });
    recordSituationAnswer(db, { ...solved, roundId: 'round-2' }, { now: start - 60_000, random });
    recordSituationAnswer(
      db,
      { ...wrongAnswer, situationId: 'test-situation-4', roundId: 'round-2' },
      { now: start - 30_000, random },
    );
    const stored = situationAnswers(db, 'test');
    expect(stored.map(({ answeredAt }) => answeredAt)).toEqual([start, start + 1, start + 2]);
    const records = situationRecords(stored);
    expect(records.get('test-situation-2')).toMatchObject({ state: 'solved', times: 2 });
    expect(records.get('test-situation-4')?.state).toBe('missed');
  });

  it('refuses a situation that is not in the package on the device', () => {
    const db = storeWithSituations();
    const answer = (changes: Partial<NewSituationAnswer>) => () =>
      recordSituationAnswer(db, { ...wrongAnswer, ...changes }, { now: start, random });
    expect(answer({ situationId: 'test-situation-99' })).toThrow(
      /no traffic situation test-situation-99/,
    );
    expect(answer({ package: 'other' })).toThrow(/package other/);
    expect(situationAnswers(db, 'test')).toEqual([]);
  });

  it('gets its table in a store that an earlier version of the app made, and keeps what the store has', () => {
    const db = storeWithSituations();
    // The store as version 14 of the schema had it.
    db.execSync(`
      DROP TABLE situation_answers;
      PRAGMA user_version = 14;
    `);
    migrate(db);
    expect(publishedSituations(db, 'test')).toHaveLength(testPackage.situations.length);
    recordSituationAnswer(db, wrongAnswer, { now: start, random });
    expect(situationAnswers(db, 'test')).toHaveLength(1);
  });
});
