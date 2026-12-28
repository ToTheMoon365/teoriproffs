// The ways on from a moment of a drive (EP-024): its lesson, the film that shows
// how one does it, its exercise in the simulator, and the questions about it. To
// know and to do go hand in hand, so every moment opens both. Each says what is
// behind it, and one that comes with Hela vägen has a lock and says why.
import { publishedMoments, type Database, type InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import BookOpen from 'lucide-react-native/icons/book-open';
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark';
import { useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { Access } from '../../access/access';
import { LockCorner } from '../../access/LockCorner';
import { useExplainLock, type LockRequest } from '../../access/LockProvider';
import type { Offer } from '../../access/offer';
import { useAccess, useOffer } from '../../access/useAccess';
import { lessonAbout } from '../../book/lessonAbout';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { partColours } from '../../home/parts';
import { practiceQuestionsOf } from '../../practice/offeredQuestions';
import { scopeParams } from '../../practice/session';
import { useStudyPackage } from '../../practice/useStudyPackage';
import { filmParams, roundParams } from '../../simulator/roundScope';
import { SceneIcon } from '../../simulator/SceneIcon';
import { readSituationFacts } from '../../simulator/situationFacts';
import { useStore } from '../../store/StoreProvider';

import { exerciseAt, theoryAt, type MomentKind } from './lessons';

const look = partColours.drive;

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

/** A way on from a moment, as a door or as the button on its picture. */
interface Way {
  readonly id: 'theory' | 'film' | 'practice' | 'questions';
  readonly name: string;
  readonly line: string;
  readonly locked: boolean;
  readonly onPress: () => void;
}

/** What the package on the phone has about a moment of a drive: its film, and the others in the order in which one learns. */
export function useWaysOn(kind: MomentKind, onLeave: () => void) {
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
  const { lesson, questions = [], exercise } = ways ?? {};
  const opens =
    (locked: boolean, what: Locked, target: NonNullable<LockRequest['target']>) => () => {
      onLeave();
      if (locked) explainLock({ what, target });
      else router.push(target);
    };
  const scope = { kind: 'exercise', exercise: exercise?.exercise.id ?? '' } as const;
  const locked = exercise?.open === false;
  const total = exercise?.situations.length ?? 0;
  const film: Way | undefined =
    exercise === undefined || !(exercise.film || locked)
      ? undefined
      : {
          id: 'film',
          name: t('driving.doors.film'),
          line: t('driving.doors.how'),
          locked,
          onPress: opens(locked, 'situations', {
            pathname: '/simulator/practice',
            params: filmParams(scope),
          }),
        };
  const theory: Way | undefined = lesson && {
    id: 'theory',
    name: t('driving.doors.theory'),
    line: t('driving.drives.short', { minutes: lesson.minutes }),
    locked: lesson.locked,
    onPress: opens(lesson.locked, 'moment', {
      pathname: '/book/lesson',
      params: { moment: lesson.moment },
    }),
  };
  const practice: Way | undefined = exercise && {
    id: 'practice',
    name: t('driving.doors.practice'),
    line: locked
      ? t('simulator.count', { count: total })
      : t('practice.page.ofCount', { done: exercise.counts.solved, total }),
    locked,
    onPress: opens(locked, 'situations', {
      pathname: '/simulator/practice',
      params: roundParams(scope),
    }),
  };
  const asks: Way | undefined =
    questions.length === 0
      ? undefined
      : {
          id: 'questions',
          name: t('driving.doors.questionsName'),
          line: t('driving.doors.questions', { count: questions.length }),
          locked: false,
          onPress: () => {
            const ids = questions.map(({ id }) => id);
            const params = scopeParams({ kind: 'step', step: 'questions', questions: ids });
            onLeave();
            router.push({ pathname: '/practice/session', params });
          },
        };
  return { film, others: [theory, practice, asks].filter((way) => way !== undefined) };
}

export function Doors({
  kind,
  onLeave,
}: {
  kind: MomentKind;
  /** The sheet that the doors stand in goes away before the page behind one comes. */
  onLeave: () => void;
}) {
  const { film, others } = useWaysOn(kind, onLeave);
  return <DoorRow ways={film === undefined ? others : [film, ...others]} />;
}

/** The ways on as doors beside each other. */
export function DoorRow({ ways }: { ways: readonly Way[] }) {
  const fit = useFit();
  return (
    <View style={[styles.doors, { gap: 10 * fit }]}>
      {ways.map((way) => (
        <Door key={way.id} way={way} />
      ))}
    </View>
  );
}
type Locked = LockRequest['what'];

function Door({ way: { id, name, line, locked, onPress } }: { way: Way }) {
  const { t } = useTranslation();
  const fit = useFit();
  const spoken = `${name}, ${line}`;
  const icons: Readonly<Record<Way['id'], ReactNode>> = {
    theory: <Icon icon={BookOpen} colour={look.ink} />,
    film: <SceneIcon of="film" colour={look.ink} />,
    practice: <SceneIcon of="seat" colour={look.ink} />,
    questions: <Icon icon={CircleQuestionMark} colour={look.ink} />,
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={locked ? t('access.lockedWholeWay', { name: spoken }) : spoken}
      onPress={onPress}
      style={({ pressed }) => [
        styles.door,
        {
          minHeight: 104 * fit,
          borderRadius: 22 * fit,
          paddingVertical: 12 * fit,
          paddingHorizontal: 6 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={`door-${id}`}
    >
      <View style={[styles.icon, { width: 42 * fit, height: 42 * fit, borderRadius: 21 * fit }]}>
        {icons[id]}
      </View>
      <AppText style={[styles.name, { marginTop: 7 * fit }]}>{name}</AppText>
      <AppText style={styles.line}>{line}</AppText>
      {locked ? <LockCorner size={56 * fit} look={look} round={22 / 56} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  doors: {
    flexDirection: 'row',
  },
  door: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    backgroundColor: look.tint,
  },
  pressed: {
    backgroundColor: look.pill,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  name: {
    color: look.ink,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
    textAlign: 'center',
  },
  line: {
    color: look.ink,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
