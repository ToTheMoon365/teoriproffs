import {
  installedRelease,
  questionOutcomes,
  storedExam,
  storedQuestion,
  submittedExams,
  type Database,
} from '@teoriproffs/local-store';

import type { Access } from '../access/access';
import type { Offer } from '../access/offer';
import { readMomentsBehind } from '../book/momentsBehind';
import { openQuestionsOf } from '../practice/offeredQuestions';

import { examsOf, missedQuestions, readLeftToPractise, wentOf } from './exams';

/** What the result of an exam shows (S14), or undefined when the device has no submitted exam with the ID. */
export function readResult(db: Database, examId: string, offer: Offer, access: Access) {
  const stored = storedExam(db, examId);
  const outcomes = questionOutcomes(db, examId);
  if (stored === undefined || outcomes === undefined) return undefined;
  const { package: packageId } = stored;
  const exam = submittedExams(db, packageId).find(({ id }) => id === examId);
  if (exam === undefined) return undefined;
  const release = installedRelease(db, packageId);
  const testAreas = release?.definition.testAreas ?? [];
  const missed = missedQuestions(outcomes);
  const open = openQuestionsOf(db, packageId, offer);
  return {
    exam,
    packageId,
    /** Whether the app handed it in, because its time was over (SWR-APP-017). */
    timeRanOut: exam.submittedAt >= stored.endsAt,
    went: wentOf(db, release, examsOf(db, packageId, exam.free), exam),
    testAreas,
    /** The test areas that have questions for the learner to practise. */
    practised: new Set(open.map(({ testArea }) => testArea)),
    /** The moments behind the mistakes (SWR-APP-253). */
    behind: readMomentsBehind(
      db,
      packageId,
      testAreas,
      access,
      missed.flatMap((id) => storedQuestion(db, packageId, id) ?? []),
    ),
    /** The missed questions that are left to practise (SWR-APP-245). */
    left: readLeftToPractise(db, { ...exam, package: packageId }, offer),
    // A free exam leads on to the whole one, as Prov does (SWR-APP-262).
    unlocks: exam.free && offer === 'free tier' ? release : undefined,
  };
}

export type ExamResultFacts = NonNullable<ReturnType<typeof readResult>>;
