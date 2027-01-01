// The ways on from a moment of a drive (EP-024): the film that shows how one does
// it, its lesson, its exercise in the simulator, and the questions about it. To
// know and to do go hand in hand, so every moment opens both. They are the same
// cards as on the other pages of the app (WP-258), and one that comes with Hela
// vägen has a lock and says why.
import { publishedMoments, type Database, type InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions } from 'react-native';

import type { Access } from '../../access/access';
import { useExplainLock, type LockRequest } from '../../access/LockProvider';
import type { Offer } from '../../access/offer';
import { useAccess, useOffer } from '../../access/useAccess';
import { lessonAbout } from '../../book/lessonAbout';
import { useFit } from '../../design/fit';
import { pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { practiceQuestionsOf } from '../../practice/offeredQuestions';
import { scopeParams } from '../../practice/session';
import { useStudyPackage } from '../../practice/useStudyPackage';
import { RelatedRow, type RelatedWay } from '../../related/RelatedRow';
import { relatedThings } from '../../related/relatedThings';
import { filmParams, roundParams } from '../../simulator/roundScope';
import { readSituationFacts } from '../../simulator/situationFacts';
import { useStore } from '../../store/StoreProvider';

import { exerciseAt, theoryAt, type MomentKind } from './lessons';
import { widest } from './pageWidth';

/** What the package on the phone has about a moment of a drive. */
function readWays(
  db: Database,
  release: InstalledRelease,
  [access, offer]: readonly [Access, Offer],
  kind: MomentKind,
) {
  const about = `-moment-${theoryAt[kind]}`;
  const moment = publishedMoments(db, release.package).find(({ id }) => id.endsWith(about));
  const lesson = lessonAbout(db, release, access, moment?.id);
  const questions =
    moment === undefined
      ? []
      : practiceQuestionsOf(db, release.package, offer).filter(({ knowledgePoint }) =>
          moment.knowledgePoints.includes(knowledgePoint),
        );
  const exercise = readSituationFacts(db, release, offer)
    .places.flatMap(({ exercises }) => exercises)
    .find((group) => group.exercise.id === exerciseAt[kind]);
  return { lesson, questions, exercise };
}

/** What the package on the phone has about a moment of a drive: its film, and the others in the order in which one learns. */
export function useWaysOn(kind: MomentKind, onLeave: () => void): readonly RelatedWay[] {
  const { t } = useTranslation();
  const db = useStore();
  const release = useStudyPackage();
  const [access, offer] = [useAccess(), useOffer()];
  const ways = useMemo(
    () => (release === undefined ? undefined : readWays(db, release, [access, offer], kind)),
    [db, release, access, offer, kind],
  );
  const router = useRouter();
  const explainLock = useExplainLock();
  if (ways === undefined) return none;
  const { lesson, questions, exercise } = ways;
  /** One of the ways. What screen readers hear says what is behind it, and that it is locked. */
  const wayTo = (
    id: RelatedWay['id'] & keyof typeof relatedThings,
    { word, line, locked = false }: { word: string; line: string; locked?: boolean },
    opens: () => void,
  ): RelatedWay => {
    const name = `${word}, ${line}`;
    return {
      id,
      word,
      spoken: locked ? t('access.lockedWholeWay', { name }) : name,
      art: relatedThings[id],
      locked,
      onPress: () => {
        onLeave();
        opens();
      },
    };
  };
  const goes = (locked: boolean, what: LockRequest['what'], target: Target) => () => {
    if (locked) explainLock({ what, target });
    else router.push(target);
  };
  const scope = { kind: 'exercise', exercise: exercise?.exercise.id ?? '' } as const;
  const locked = exercise?.open === false;
  const total = exercise?.situations.length ?? 0;
  return [
    ...(exercise === undefined || !(exercise.film || locked)
      ? []
      : [
          wayTo(
            'film',
            { word: t('driving.doors.film'), line: t('driving.doors.how'), locked },
            goes(locked, 'situations', {
              pathname: '/simulator/practice',
              params: filmParams(scope),
            }),
          ),
        ]),
    ...(lesson === undefined
      ? []
      : [
          wayTo(
            'lesson',
            {
              word: t('related.lesson'),
              line: t('driving.drives.short', { minutes: lesson.minutes }),
              locked: lesson.locked,
            },
            goes(lesson.locked, 'moment', {
              pathname: '/book/lesson',
              params: { moment: lesson.moment },
            }),
          ),
        ]),
    ...(exercise === undefined
      ? []
      : [
          wayTo(
            'exercise',
            {
              word: t('driving.doors.practice'),
              line: locked
                ? t('simulator.count', { count: total })
                : t('practice.page.ofCount', { done: exercise.counts.solved, total }),
              locked,
            },
            goes(locked, 'situations', {
              pathname: '/simulator/practice',
              params: roundParams(scope),
            }),
          ),
        ]),
    ...(questions.length === 0
      ? []
      : [
          wayTo(
            'questions',
            {
              word: t('related.questions'),
              line: t('driving.doors.questions', { count: questions.length }),
            },
            () => {
              const ids = questions.map(({ id }) => id);
              router.push({
                pathname: '/practice/session',
                params: scopeParams({ kind: 'step', step: 'questions', questions: ids }),
              });
            },
          ),
        ]),
  ];
}
type Target = NonNullable<LockRequest['target']>;
const none: readonly RelatedWay[] = [];

export function Doors({
  kind,
  onLeave,
}: {
  kind: MomentKind;
  /** The sheet that the doors stand in goes away before the page behind one comes. */
  onLeave: () => void;
}) {
  return <DoorRow ways={useWaysOn(kind, onLeave)} />;
}

/** The ways on beside each other, in the column of the page. */
export function DoorRow({ ways }: { ways: readonly RelatedWay[] }) {
  const fit = useFit();
  const { width } = useWindowDimensions();
  if (ways.length === 0) return null;
  return (
    <RelatedRow
      ways={ways}
      look={partColours.drive}
      room={Math.min(width / fit, widest) - 2 * pageMargin}
    />
  );
}
