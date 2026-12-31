import {
  latestChecks,
  lessonOf,
  momentsWithLessons,
  publishedMoments,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import openBook from '../../assets/chapters/book.webp';
import { useExplainLock } from '../access/LockProvider';
import type { LockedFunction } from '../access/locks';
import { UnlockRow } from '../access/UnlockRow';
import { useAccess } from '../access/useAccess';
import { bookOf, checkOutcome, readingMinutes } from '../book/book';
import { BookChapter } from '../book/BookChapter';
import { bookColours } from '../book/bookColours';
import { lastLesson } from '../book/lastLesson';
import { StateDialog } from '../book/StateDialog';
import { useCountWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { meaningColours, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { PartPage } from '../part/PartPage';
import { ProgressMeter } from '../practice/HeroCard';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

/**
 * S39 Boken (SWR-APP-047): Teoriproffs' own book of the package, from the
 * release on the device. On top stands the open book with how many moments
 * the learner has understood, and before the first one what to do. Under it
 * lie the test areas as chapters in the order of the package, all closed. A
 * tap on a chapter opens it, with its moments in the order of the book, each
 * with the symbol of its state (SWR-APP-164). A row opens the moment's
 * lesson, and its check button starts the check without the lesson
 * (SWR-APP-162). A tap on the symbol of a state opens what the state means
 * (C34, SWR-APP-184). The button at the foot names the lesson to read next.
 * Without access, the first three moments of the plan are open, and the others
 * show a lock that leads to the sign-in or the passes (SWR-APP-183).
 */
export function BookScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  // A sync that brings checks from another device shows them at once.
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('book.empty')} />;
  return (
    <Fit>
      <Book
        key={`${release.package}-${String(release.number)}-${String(revision)}`}
        release={release}
      />
    </Fit>
  );
}

function Book({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const access = useAccess();
  const explainLock = useExplainLock();
  const countWord = useCountWord();
  const packageId = release.package;

  const [moments] = useState(() => publishedMoments(db, packageId));
  const [withLessons] = useState(() => momentsWithLessons(db, packageId));
  // A check changes the state of its moment, and a lesson opened changes the
  // lesson on top, so both are read again each time Boken comes into view.
  // They are read in state and effects, not while rendering, because the
  // React Compiler may reuse a value computed while rendering.
  // useFocusEffect needs a stable callback.
  const [checks, setChecks] = useState(() => latestChecks(db, packageId));
  const [lastOpened, setLastOpened] = useState(() => lastLesson(packageId));
  useFocusEffect(
    useCallback(() => {
      setChecks(latestChecks(db, packageId));
      setLastOpened(lastLesson(packageId));
    }, [db, packageId]),
  );
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set());
  // The moment whose state the dialog explains, while it is shown.
  const [explained, setExplained] = useState<string | undefined>(undefined);

  const book = bookOf({
    testAreas: release.definition.testAreas,
    moments,
    withLessons,
    checks,
    access,
    lastOpened,
  });
  const { next } = book;
  const nextLesson = next === undefined ? undefined : lessonOf(db, packageId, next.moment.id);
  const withoutAccess = access === 'signed out' || access === 'none';
  const explainedItem =
    explained === undefined
      ? undefined
      : book.chapters
          .flatMap((chapter) => chapter.moments)
          .find((item) => item.moment.id === explained);

  function openLesson(moment: string) {
    router.push({ pathname: '/book/lesson', params: { moment } });
  }

  function openCheck(moment: string) {
    router.push({ pathname: '/book/check', params: { moment } });
  }

  /** Says in a popup why a moment is locked, or what opens them all (SWR-APP-262). */
  function unlock(target: LockedFunction) {
    explainLock({ what: 'moment', target });
  }

  function toggle(chapter: string) {
    const next = new Set(opened);
    if (!next.delete(chapter)) next.add(chapter);
    setOpened(next);
  }

  const understood = book.chapters.reduce((sum, chapter) => sum + chapter.understood, 0);

  return (
    <>
      <PartPage
        name={t('book.title')}
        title={t('book.heading')}
        picture={{ source: openBook, aspect: 640 / 416 }}
        look={partColours.book}
        standing={
          understood === 0 ? (
            <Beginning
              text={t('book.subtitle', {
                moments: book.momentCount,
                chapters: countWord(book.chapters.length),
              })}
            />
          ) : (
            <Understood done={understood} total={book.momentCount} />
          )
        }
        foot={
          next === undefined || nextLesson === undefined
            ? undefined
            : {
                label:
                  understood >= book.momentCount
                    ? t('book.readAgain')
                    : book.started
                      ? t('book.readLesson')
                      : t('book.startReading'),
                time: t('plan.session.minutes', { minutes: readingMinutes(nextLesson) }),
                detail: textIn(next.moment.name, language).text,
                onPress: () => {
                  openLesson(next.moment.id);
                },
                testID: 'book-read',
              }
        }
        testID="book"
      >
        {withoutAccess ? (
          <View style={{ marginBottom: spacing.s }}>
            <UnlockRow
              title={t('book.unlockAll', { moments: book.momentCount })}
              line={t('book.freeMoments')}
              look={partColours.book}
              onPress={() => {
                unlock({ pathname: '/book' });
              }}
              testID="book-unlock"
            />
          </View>
        ) : null}
        {book.chapters.map((chapter, index) => (
          <BookChapter
            key={chapter.id}
            chapter={chapter}
            open={opened.has(chapter.id)}
            first={index === 0}
            now={book.started ? next?.moment.id : undefined}
            onToggle={() => {
              toggle(chapter.id);
            }}
            onLesson={openLesson}
            onCheck={openCheck}
            onExplain={setExplained}
            onLocked={(moment) => {
              unlock({ pathname: '/book/lesson', params: { moment } });
            }}
          />
        ))}
      </PartPage>
      {explainedItem === undefined ? null : (
        <StateDialog
          state={explainedItem.state}
          name={explainedItem.moment.name}
          outcome={checkOutcome(
            checks.get(explainedItem.moment.id),
            lessonOf(db, packageId, explainedItem.moment.id)?.check ?? [],
          )}
          onClosed={() => {
            setExplained(undefined);
          }}
          onLesson={() => {
            setExplained(undefined);
            openLesson(explainedItem.moment.id);
          }}
          onCheck={() => {
            setExplained(undefined);
            openCheck(explainedItem.moment.id);
          }}
        />
      )}
    </>
  );
}

/** Before the first moment is understood: what the book holds, and what to do. */
function Beginning({ text }: { text: string }) {
  const fit = useFit();
  return <AppText style={[styles.beginning, { marginTop: spacing.m * fit }]}>{text}</AppText>;
}

/** How many moments the learner has understood, as a figure and as a bar that is full when they have understood them all (SWR-APP-240). */
function Understood({ done, total }: { done: number; total: number }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      accessible
      accessibilityLabel={t('book.understoodSpoken', { done, total })}
      style={{ marginTop: spacing.m * fit }}
      testID="book-standing"
    >
      <View style={[styles.figureRow, { gap: spacing.s * fit }]}>
        <AppText style={[styles.figure, done >= total && styles.whole]} testID="book-understood">
          {String(done)}
        </AppText>
        <AppText style={styles.of}>{t('book.ofMoments', { count: total })}</AppText>
      </View>
      <View style={{ marginTop: 10 * fit }}>
        <ProgressMeter share={total === 0 ? 0 : done / total} testID="book-bar-understood" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  beginning: { color: bookColours.ink },
  figureRow: { flexDirection: 'row', alignItems: 'baseline' },
  figure: { fontSize: 50, lineHeight: 56, fontWeight: '600', letterSpacing: -1.6 },
  whole: { color: meaningColours.good.ink },
  of: { color: bookColours.ink, fontSize: 17, lineHeight: 24 },
});
