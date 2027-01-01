// What belongs together in the app (WP-258): the lesson in the book, the road
// sign, the questions and the exercise in the simulator that are about the same
// thing. The moment ties them together: every question and every situation is
// about a knowledge point of one moment. So each of them leads to the others,
// one tap away.
import { freeMoments } from '@teoriproffs/core';
import {
  publishedMoments,
  publishedQuestions,
  publishedRoadSigns,
  type Database,
  type InstalledRelease,
  type StoredMoment,
  type StoredQuestion,
  type StoredRoadSign,
  type StoredSituation,
} from '@teoriproffs/local-store';

import type { Access } from '../access/access';
import { offeredPracticeQuestions, type Offer } from '../access/offer';
import { lessonAbout, type LessonAbout } from '../book/lessonAbout';
import { mostOf, signOf } from '../simulator/signIn';

/** What the release on the phone holds. It stays the same until another one is installed, so it is read once. */
interface Content {
  /** The moment of each knowledge point. */
  momentOf: ReadonlyMap<string, StoredMoment>;
  free: ReadonlySet<string>;
  questions: readonly StoredQuestion[];
  signs: ReadonlyMap<string, StoredRoadSign>;
}
const read = new WeakMap<InstalledRelease, Content>();

function contentOf(db: Database, release: InstalledRelease): Content {
  const before = read.get(release);
  if (before !== undefined) return before;
  const moments = publishedMoments(db, release.package);
  const content: Content = {
    momentOf: new Map(
      moments.flatMap((moment) => moment.knowledgePoints.map((point) => [point, moment] as const)),
    ),
    free: freeMoments(moments),
    questions: publishedQuestions(db, release.package),
    signs: new Map(publishedRoadSigns(db, release.package).map((sign) => [sign.code, sign])),
  };
  read.set(release, content);
  return content;
}

/** Every sign of the release, as it has been read already. */
export const signsOf = (db: Database, release: InstalledRelease): StoredRoadSign[] => [
  ...contentOf(db, release).signs.values(),
];

/** What belongs to something that the learner is at. */
export interface Related {
  lesson: LessonAbout | undefined;
  sign: StoredRoadSign | undefined;
  /** The questions about it that the learner may practise, or none when they all come with Hela vägen. */
  questions: readonly string[] | undefined;
}

/** What belongs to an exercise of the simulator, by its situations. */
export function relatedToExercise(
  situations: readonly StoredSituation[],
  db: Database,
  release: InstalledRelease,
  { access, offer }: { access: Access; offer: Offer },
): Related {
  const { momentOf, free, questions, signs } = contentOf(db, release);
  const moment = mostOf(
    situations.flatMap(({ knowledgePoint }) => momentOf.get(knowledgePoint) ?? []),
  );
  const about = questions.filter(
    ({ knowledgePoint }) => moment?.knowledgePoints.includes(knowledgePoint) === true,
  );
  const code = signOf(situations);
  return {
    lesson: lessonAbout(db, release, access, moment?.id, free),
    sign: code === undefined ? undefined : signs.get(code),
    questions:
      about.length === 0
        ? undefined
        : offeredPracticeQuestions(about, offer, release.definition.freeTier).map(({ id }) => id),
  };
}
