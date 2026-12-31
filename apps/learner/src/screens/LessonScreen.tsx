import type { InstalledRelease, StoredLesson } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { atLessonEnd, checkMinutes, readingMinutes, readShare } from '../book/book';
import { BookBar, BookTag } from '../book/BookBar';
import { bookColours } from '../book/bookColours';
import { BookFooter } from '../book/BookFooter';
import { rememberLesson } from '../book/lastLesson';
import { LessonBlocks } from '../book/LessonBlocks';
import { MomentGate, type OpenMoment } from '../book/MomentGate';
import { chapterOf } from '../book/read/chapter';
import { LessonBook } from '../book/read/LessonBook';
import { takeOf } from '../book/take/takes';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { colours, fontSizes, pageMargin, partSizes, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { newActivityId, useStudyActivity } from '../studyTime/StudyClockProvider';

/**
 * S40 A lesson (SWR-APP-159): the moment's chapter and name, and the lesson
 * from the release on the device, block by block (LessonBlocks). The button
 * starts the check once the learner has read to the end, and fills as they
 * read until then (SWR-APP-185, D-160).
 */
export function LessonScreen() {
  const { t } = useTranslation();
  const { moment } = useLocalSearchParams<{ moment?: string }>();
  const release = useStudyPackage();
  if (release === undefined || moment === undefined) {
    return <MessageScreen message={t('book.missing')} />;
  }
  return (
    <Fit>
      <MomentGate
        release={release}
        momentId={moment}
        target={{ pathname: '/book/lesson', params: { moment } }}
      >
        {(open) => <Lesson release={release} open={open} />}
      </MomentGate>
    </Fit>
  );
}

/** The lesson of a moment: as a chapter whose pictures follow the text when it has them (D-242). */
function Lesson({ release, open }: { release: InstalledRelease; open: OpenMoment }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const { moment, lesson, chapter } = open;
  const questions = lesson.check.length;
  const [activityId] = useState(newActivityId);
  useStudyActivity({ package: release.package, activity: 'lesson', id: activityId });
  // Boken shows this lesson on top until the learner has understood its moment.
  useEffect(() => {
    rememberLesson(release.package, moment.id);
  }, [release.package, moment.id]);
  const over =
    chapter === undefined
      ? undefined
      : t('book.chapterOf', { number: chapter.number, name: textIn(chapter.name, language).text });
  const quiet = t('book.checkLength', {
    questions: t('practice.questionCount', { count: questions }),
    minutes: checkMinutes(questions),
  });
  const ways = {
    onOpenProvision: (id: string) => {
      router.push({ pathname: '/book/provision', params: { id } });
    },
    onCheck: () => {
      router.push({ pathname: '/book/check', params: { moment: moment.id, from: 'lesson' } });
    },
  };
  const take = takeOf(lesson.id);
  return take === undefined ? (
    <LessonPage release={release} lesson={lesson} over={over} quiet={quiet} {...ways} />
  ) : (
    <LessonBook
      take={take}
      chapter={chapterOf(lesson, language)}
      over={over}
      minutes={t('book.readingTime', { minutes: readingMinutes(lesson) })}
      quiet={quiet}
      provisions={release.provisions}
      {...ways}
    />
  );
}

/** A lesson as a page to read, block by block. */
function LessonPage({
  release,
  lesson,
  over,
  quiet,
  onOpenProvision,
  onCheck,
}: {
  release: InstalledRelease;
  lesson: StoredLesson;
  /** The chapter of the lesson, over its title. */
  over: string | undefined;
  /** How long the check is. */
  quiet: string;
  onOpenProvision: (id: string) => void;
  onCheck: () => void;
}) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const fit = useFit();
  const [offset, setOffset] = useState(0);
  const scrolled = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setOffset(event.nativeEvent.contentOffset.y);
  };
  const [contentHeight, setContentHeight] = useState(0);
  const [viewHeight, setViewHeight] = useState(0);
  const read = readShare(offset, contentHeight, viewHeight);
  // The check stays open once the learner has reached the end, also when
  // they scroll up again or a picture makes the page longer.
  const [ended, setEnded] = useState(false);
  const atEnd = atLessonEnd(offset, contentHeight, viewHeight);
  if (atEnd && !ended) setEnded(true);
  const title = textIn(lesson.title, language);

  return (
    <View style={[styles.screen, { direction }]} testID="lesson">
      <BookBar kind="back" scrolled={false}>
        <BookTag />
      </BookBar>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: spacing.m * fit,
          paddingBottom: spacing.l * fit,
        }}
        onScroll={scrolled}
        // Android leaves out what comes too close after the last it told, and that can be the
        // very end of the page. So the page also tells where it came to rest.
        onScrollEndDrag={scrolled}
        onMomentumScrollEnd={scrolled}
        onContentSizeChange={(_, height) => {
          setContentHeight(height);
        }}
        onLayout={(event) => {
          setViewHeight(event.nativeEvent.layout.height);
        }}
        scrollEventThrottle={16}
        testID="lesson-scroll"
      >
        {over === undefined ? null : <AppText style={styles.chapter}>{over}</AppText>}
        <ContentText
          language={title.language}
          accessibilityRole="header"
          style={[styles.title, { marginTop: 2 * fit }]}
        >
          {title.text}
        </ContentText>
        <LessonBlocks
          packageId={release.package}
          lesson={lesson}
          provisions={release.provisions}
          onOpenProvision={onOpenProvision}
        />
      </ScrollView>
      <BookFooter
        label={t('book.takeCheck')}
        quiet={quiet}
        gate={{ open: ended || atEnd, read, hint: t('book.readToEnd') }}
        onPress={onCheck}
        testID="lesson-check"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  chapter: {
    color: bookColours.ink,
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  title: {
    fontSize: partSizes.lessonTitle,
    fontWeight: '600',
  },
});
