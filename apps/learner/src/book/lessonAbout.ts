import { freeMoments } from '@teoriproffs/core';
import {
  lessonOf,
  publishedMoments,
  type Database,
  type InstalledRelease,
} from '@teoriproffs/local-store';

import type { Access } from '../access/access';
import { momentLock } from '../access/locks';

import { readingMinutes } from './book';

/** A lesson that a page outside Teorikunskap leads to. */
export interface LessonAbout {
  moment: string;
  minutes: number;
  /** Whether it comes with Hela vägen, so that a press says why (SWR-APP-262). */
  locked: boolean;
}

/** The lesson of a moment, when the release has one that the learner may see. */
export function lessonAbout(
  db: Database,
  release: InstalledRelease,
  access: Access,
  moment: string | undefined,
): LessonAbout | undefined {
  if (moment === undefined) return undefined;
  const lesson = lessonOf(db, release.package, moment);
  if (lesson === undefined) return undefined;
  const free = freeMoments(publishedMoments(db, release.package)).has(moment);
  const lock = momentLock(access, free);
  return lock === 'hidden'
    ? undefined
    : { moment, minutes: readingMinutes(lesson), locked: lock === 'locked' };
}
