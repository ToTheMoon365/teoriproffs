import { assembleExam, lastMet } from '@teoriproffs/core';
import {
  answerEvents,
  questionOutcomes,
  startExam,
  submittedExams,
  type Database,
  type InstalledRelease,
  type StoredExam,
} from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';

import { examQuestionsOf, type ExamOffer } from './examOffer';

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;

/** When the learner last met each question: as they answered it, or as they left it without an answer in an exam (SWR-APP-297). */
function metQuestions(db: Database, packageId: string): Map<string, number> {
  const leftOpen = submittedExams(db, packageId).flatMap((exam) =>
    [...(questionOutcomes(db, exam.id) ?? [])].flatMap(([questionId, outcome]) =>
      outcome === 'no answer' ? [{ questionId, at: exam.submittedAt }] : [],
    ),
  );
  return lastMet(answerEvents(db, packageId), leftOpen);
}

/**
 * Starts an exam now: assembled after the format of the package, or of its
 * free tier without access (SWR-APP-012, SWR-APP-096), from the questions that
 * the learner has not met as far as they last (SWR-APP-297).
 */
export function newExam(
  db: Database,
  release: InstalledRelease,
  exam: ExamOffer,
  { minutes, withoutAccount }: { minutes: number; withoutAccount: boolean },
): StoredExam {
  return startExam(
    db,
    {
      package: release.package,
      assembled: assembleExam(
        examQuestionsOf(db, release, exam),
        exam.format,
        Math.random,
        metQuestions(db, release.package),
      ),
      timeLimitMinutes: minutes,
      free: exam.free,
      withoutAccount,
    },
    { now: Date.now(), random: getRandomBytes(idBytes) },
  );
}
