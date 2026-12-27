import type { SituationAnswer } from '@teoriproffs/core';

import { installedRelease } from './content.ts';
import type { Database } from './database.ts';
import { uuidV7 } from './ids.ts';

/**
 * An answer in a traffic situation, as the store keeps it: an event that never
 * changes, apart from the answer events of the questions, so that the estimates
 * never count it (SWR-APP-398).
 */
export interface StoredSituationAnswer extends SituationAnswer {
  /** A UUID version 7, made on the device. */
  id: string;
  package: string;
  /** The version of the situation that the learner answered. */
  situationVersion: number;
  /** The number of the content release that held that version. */
  release: number;
  /**
   * What the learner did: the road users in the order in which the learner let
   * them drive, or after a drive what the teacher remarked on, such as
   * `signals:late`, and nothing when all went well.
   */
  given: readonly string[];
}

/** What the app knows when the learner answers in a traffic situation. */
export interface NewSituationAnswer {
  package: string;
  situationId: string;
  /** The order that the learner gives, or the remarks of the teacher after a drive. */
  given: readonly string[];
  /** Whether the rules allow that order, or whether the drive had no fault. */
  right: boolean;
  /** The round of practice, the same for each answer of one round. */
  roundId: string;
  /** Whether the learner answered without being signed in to an account. False when left out. */
  withoutAccount?: boolean;
}

interface SituationAnswerRow {
  id: string;
  package: string;
  situation: string;
  situation_version: number;
  release: number;
  given: string;
  correct: number;
  round_id: string;
  answered_at: number;
}

/**
 * Stores the learner's answer in a traffic situation as an event and returns it
 * (SWR-APP-398). The app plays an order after that, so it is stored before the
 * learner sees whether it is right. A drive is stored when it ends.
 */
export function recordSituationAnswer(
  db: Database,
  answer: NewSituationAnswer,
  at: { now: number; random: Uint8Array },
): StoredSituationAnswer {
  const release = installedRelease(db, answer.package);
  const [situation] = db.getAllSync<{ version: number }>(
    'SELECT version FROM situations WHERE package = ? AND id = ?',
    [answer.package, answer.situationId],
  );
  if (release === undefined || situation === undefined) {
    throw new Error(
      `The package ${answer.package} on the device has no traffic situation ${answer.situationId}.`,
    );
  }
  const [row] = db.getAllSync<{ latest: number | null }>(
    'SELECT MAX(answered_at) AS latest FROM situation_answers',
    [],
  );
  const answeredAt = Math.max(at.now, (row?.latest ?? -1) + 1);
  const event: StoredSituationAnswer = {
    id: uuidV7(answeredAt, at.random),
    package: answer.package,
    situationId: answer.situationId,
    situationVersion: situation.version,
    release: release.number,
    given: answer.given,
    right: answer.right,
    roundId: answer.roundId,
    answeredAt,
  };
  db.runSync(
    `INSERT INTO situation_answers
      (id, package, situation, situation_version, release, given, correct, round_id, answered_at,
       without_account)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      event.id,
      event.package,
      event.situationId,
      event.situationVersion,
      event.release,
      JSON.stringify(event.given),
      event.right ? 1 : 0,
      event.roundId,
      event.answeredAt,
      answer.withoutAccount === true ? 1 : 0,
    ],
  );
  return event;
}

/** The learner's answers in the traffic situations of the package, in the order they were given. */
export function situationAnswers(db: Database, packageId: string): StoredSituationAnswer[] {
  return db
    .getAllSync<SituationAnswerRow>(
      'SELECT * FROM situation_answers WHERE package = ? ORDER BY answered_at',
      [packageId],
    )
    .map((row) => ({
      id: row.id,
      package: row.package,
      situationId: row.situation,
      situationVersion: row.situation_version,
      release: row.release,
      given: JSON.parse(row.given) as string[],
      right: row.correct === 1,
      roundId: row.round_id,
      answeredAt: row.answered_at,
    }));
}
