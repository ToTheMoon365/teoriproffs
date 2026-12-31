import { examShortfalls } from '@teoriproffs/core';
import { ongoingExam, type Database, type InstalledRelease } from '@teoriproffs/local-store';

import type { Offer } from '../access/offer';
import { readConversations } from '../coach/conversations';
import { dateOf } from '../dates';

import { examOfferOf, examQuestionsOf } from './examOffer';
import { examsOf, readLeftToPractise } from './exams';

/** What Prov (S33) shows of what is on the phone. */
export function readExams(db: Database, release: InstalledRelease, offer: Offer) {
  const offered = examOfferOf(release, offer);
  const exams = examsOf(db, release.package, offered.free);
  const [latest] = exams;
  return {
    offered,
    /** The exam in progress, with which the learner goes on. */
    ongoing: ongoingExam(db),
    /** The learner's exams, the newest first. */
    exams,
    /** The questions missed in the latest one that are left to practise. */
    left:
      latest === undefined
        ? []
        : readLeftToPractise(db, { ...latest, package: release.package }, offer),
    /** Whether the package has enough questions for an exam. */
    ready: examShortfalls(examQuestionsOf(db, release, offered), offered.format).length === 0,
    conversations: readConversations(db, release.package).length,
    today: dateOf(new Date()),
  };
}

export type ExamFacts = ReturnType<typeof readExams>;
