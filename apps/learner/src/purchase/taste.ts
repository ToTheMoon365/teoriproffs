// Where a taste of each part of Hela vägen is (S28, WP-258): right in what the
// free version has of it, such as its first lesson. With access it is the part
// itself.
import { freeMoments, freeSignCategory } from '@teoriproffs/core';
import {
  answerEvents,
  publishedMoments,
  publishedRoadSigns,
  type Database,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import type { Href } from 'expo-router';

import type { HeldPart } from '../access/HeldThings';
import { partColours, progressColours, type PartColours } from '../home/parts';
import type { Language } from '../i18n/languages';
import { countAnswered, practiceQuestionsOf } from '../practice/offeredQuestions';
import { scopeParams } from '../practice/session';
import { settingsColours } from '../settings/settingsLook';
import { filmParams } from '../simulator/roundScope';
import { readSituationFacts } from '../simulator/situationFacts';

/** What the page tells about: a part with how much of it opens, the practice drives, or Framsteg, which says when the learner is ready. */
export type Told = HeldPart | 'drive' | 'progress';

/** The colours of each. The coach, which belongs to no part, has those of the page. */
export function toldLook(told: Told): PartColours {
  if (told === 'coach') return settingsColours;
  return told === 'progress' ? progressColours : partColours[told];
}

/** The page of each part. */
export const pageOf = {
  book: '/book',
  signs: '/signs',
  practice: '/practice',
  exam: '/exam',
  sim: '/simulator',
  drive: '/driving',
  coach: '/coach/conversations',
  progress: '/progress',
} as const satisfies Record<Told, Href>;

/** Where a learner in the free version tries the part. */
export function tasteOf(
  part: Told,
  db: Database,
  release: InstalledRelease,
  language: Language,
): Href {
  const { package: packageId, definition } = release;
  switch (part) {
    case 'book': {
      const moments = publishedMoments(db, packageId);
      const free = freeMoments(moments);
      const moment = moments.find(({ id }) => free.has(id))?.id;
      return moment === undefined ? pageOf.book : { pathname: '/book/lesson', params: { moment } };
    }
    case 'signs': {
      const id = freeSignCategory(definition.roadSignCategories, publishedRoadSigns(db, packageId));
      return id === undefined ? pageOf.signs : { pathname: '/signs/group', params: { id } };
    }
    case 'practice': {
      const free = practiceQuestionsOf(db, packageId, 'free tier');
      // Once they are answered, the page of the part says what is left to do with them.
      if (countAnswered(free, answerEvents(db, packageId)) >= free.length) return pageOf.practice;
      return { pathname: '/practice/session', params: scopeParams({ kind: 'all' }) };
    }
    case 'sim': {
      const [first] = readSituationFacts(db, release, 'free tier').open;
      if (first === undefined) return pageOf.sim;
      const params = filmParams({ kind: 'exercise', exercise: first.exercise });
      return { pathname: '/simulator/practice', params };
    }
    case 'drive':
      // Without a drive of the learner's own, the page shows the example.
      return '/driving/round';
    case 'coach': {
      // The coach answers about a question, here the first one that is free.
      const [question] = practiceQuestionsOf(db, packageId, 'free tier');
      if (question === undefined) return pageOf.coach;
      const params = { package: packageId, question: question.id, language, part: 'practice' };
      return { pathname: '/coach', params };
    }
    case 'exam':
    case 'progress':
      return pageOf[part];
  }
}
