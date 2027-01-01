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

/**
 * The lesson of a moment, when the release has one that the learner may see.
 *
 * @param free The moments that are open without access, when the caller knows them already.
 */
export function lessonAbout(
  db: Database,
  release: InstalledRelease,
  access: Access,
  moment: string | undefined,
  free: ReadonlySet<string> = freeMoments(publishedMoments(db, release.package)),
): LessonAbout | undefined {
  if (moment === undefined) return undefined;
  const lesson = lessonOf(db, release.package, moment);
  if (lesson === undefined) return undefined;
  const lock = momentLock(access, free.has(moment));
  return lock === 'hidden'
    ? undefined
    : { moment, minutes: readingMinutes(lesson), locked: lock === 'locked' };
}
