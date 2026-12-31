import { estimateLikelyScore, examShortfalls, readinessData } from '@teoriproffs/core';
import {
  answerEvents,
  publishedQuestions,
  submittedExamIds,
  type Database,
  type InstalledRelease,
} from '@teoriproffs/local-store';

import type { Offer } from '../access/offer';
import { readConversations } from '../coach/conversations';
import { answersTowards } from '../home/home';

import { countAnswered, countMistakes, countSaved, practiceQuestionsOf } from './offeredQuestions';
import { practicePageOf } from './practicePage';

/** What Övning (S43) shows of what is on the phone. */
export function readPractice(db: Database, release: InstalledRelease, offer: Offer) {
  const packageId = release.package;
  const format = release.definition.examFormat;
  const questions = publishedQuestions(db, packageId);
  const offered = practiceQuestionsOf(db, packageId, offer);
  const request = {
    questions,
    events: answerEvents(db, packageId),
    examSessionIds: submittedExamIds(db, packageId),
    format,
    now: Date.now(),
  };
  // The shares are those of the likely score, which stands for an exam that the package can assemble (SWR-APP-174).
  const estimate =
    examShortfalls(questions, format).length === 0 ? estimateLikelyScore(request).areas : undefined;
  return {
    page: practicePageOf({
      testAreas: release.definition.testAreas.map((area) => area.id),
      offered,
      answers: answersTowards(readinessData(request), offer === 'free tier'),
      freeAnswered: offer === 'free tier' ? countAnswered(offered, request.events) : undefined,
      estimate,
      pass: format.passMark / format.scored,
    }),
    all: questions.length,
    offered: offered.length,
    mistakes: countMistakes(db, packageId, offer),
    saved: countSaved(db, packageId, offer),
    conversations: readConversations(db, packageId).length,
  };
}

export type PracticeFacts = ReturnType<typeof readPractice>;
