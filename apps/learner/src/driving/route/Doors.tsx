// The ways on from a moment of a drive (EP-024): its theory, the film that shows
// how one does it, and its exercise in the simulator. To know and to do go hand
// in hand, so every moment opens both. Each door has the colours of the part of
// the app behind it, and one that comes with Hela vägen has a lock and says why.
import { publishedMoments, type Database, type InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import BookOpen from 'lucide-react-native/icons/book-open';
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
import { partColours, type PartColours } from '../../home/parts';
import { practiceQuestionsOf } from '../../practice/offeredQuestions';
import { scopeParams } from '../../practice/session';
import { useStudyPackage } from '../../practice/useStudyPackage';
import { filmParams, roundParams } from '../../simulator/roundScope';
import { SceneIcon } from '../../simulator/SceneIcon';
import { readSituationFacts } from '../../simulator/situationFacts';
import { useStore } from '../../store/StoreProvider';

import { exerciseAt, theoryAt, type MomentKind } from './lessons';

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
  // In the pilot the lessons come a few at a time, and until then the questions about it teach it.
  const questions =
    lesson !== undefined || moment === undefined
      ? []
      : practiceQuestionsOf(db, release.package, offer).filter(({ knowledgePoint }) =>
          moment.knowledgePoints.includes(knowledgePoint),
        );
  const exercise = readSituationFacts(db, release, offer)
    .places.flatMap(({ exercises }) => exercises)
    .find((group) => group.exercise.id === exerciseAt[kind]);
  return { lesson, questions, exercise };
}

export function Doors({
  kind,
  onLeave,
}: {
  kind: MomentKind;
  /** The sheet that the doors stand in goes away before the page behind one comes. */
  onLeave: () => void;
}) {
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
  const fit = useFit();
  if (ways === undefined) return null;
  const { lesson, questions, exercise } = ways;
  const opens = (locked: boolean, target: NonNullable<LockRequest['target']>, what: Locked) => {
    onLeave();
    if (locked) explainLock({ what, target });
    else router.push(target);
  };
  const scope = { kind: 'exercise', exercise: exercise?.exercise.id ?? '' } as const;
  const locked = exercise?.open === false;
  const total = exercise?.situations.length ?? 0;
  return (
    <View style={[styles.doors, { gap: 10 * fit }]}>
      {lesson === undefined ? null : (
        <Door
          look={partColours.book}
          icon={<Icon icon={BookOpen} colour={partColours.book.ink} />}
          name={t('driving.doors.theory')}
          line={t('driving.drives.minutes', { minutes: lesson.minutes })}
          locked={lesson.locked}
          onPress={() => {
            const target = { pathname: '/book/lesson', params: { moment: lesson.moment } } as const;
            opens(lesson.locked, target, 'moment');
          }}
          testID="door-theory"
        />
      )}
      {questions.length === 0 ? null : (
        <Door
          look={partColours.practice}
          icon={<Icon icon={BookOpen} colour={partColours.practice.ink} />}
          name={t('driving.doors.theory')}
          line={t('driving.doors.questions', { count: questions.length })}
          onPress={() => {
            const ids = questions.map(({ id }) => id);
            const params = scopeParams({ kind: 'step', step: 'questions', questions: ids });
            onLeave();
            router.push({ pathname: '/practice/session', params });
          }}
          testID="door-theory"
        />
      )}
      {exercise === undefined ? null : (
        <>
          {exercise.film || locked ? (
            <Door
              look={partColours.sim}
              icon={<SceneIcon of="film" colour={partColours.sim.ink} />}
              name={t('driving.doors.film')}
              line={t('driving.doors.how')}
              locked={locked}
              onPress={() => {
                const target = {
                  pathname: '/simulator/practice',
                  params: filmParams(scope),
                } as const;
                opens(locked, target, 'situations');
              }}
              testID="door-film"
            />
          ) : null}
          <Door
            look={partColours.sim}
            icon={<SceneIcon of="seat" colour={partColours.sim.ink} />}
            name={t('driving.doors.practice')}
            line={
              locked
                ? t('simulator.count', { count: total })
                : t('practice.page.ofCount', { done: exercise.counts.solved, total })
            }
            locked={locked}
            onPress={() => {
              const target = {
                pathname: '/simulator/practice',
                params: roundParams(scope),
              } as const;
              opens(locked, target, 'situations');
            }}
            testID="door-practice"
          />
        </>
      )}
    </View>
  );
}
type Locked = LockRequest['what'];

function Door({
  look,
  icon,
  name,
  line,
  locked = false,
  onPress,
  testID,
}: {
  look: PartColours;
  icon: ReactNode;
  name: string;
  line: string;
  locked?: boolean;
  onPress: () => void;
  testID: string;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const spoken = `${name}, ${line}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={locked ? t('access.lockedWholeWay', { name: spoken }) : spoken}
      onPress={onPress}
      style={({ pressed }) => [
        styles.door,
        {
          minHeight: 104 * fit,
          borderRadius: 18 * fit,
          paddingVertical: 12 * fit,
          paddingHorizontal: 6 * fit,
          backgroundColor: pressed ? look.pill : look.tint,
        },
      ]}
      testID={testID}
    >
      <View style={[styles.icon, { width: 42 * fit, height: 42 * fit, borderRadius: 21 * fit }]}>
        {icon}
      </View>
      <AppText style={[styles.name, { color: look.ink, marginTop: 7 * fit }]}>{name}</AppText>
      <AppText style={[styles.line, { color: look.ink }]}>{line}</AppText>
      {locked ? <LockCorner size={56 * fit} look={look} round={18 / 56} /> : null}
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
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  name: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
    textAlign: 'center',
  },
  line: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
