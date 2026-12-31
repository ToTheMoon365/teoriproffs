// The review of an exam that is handed in (S15, WP-258), as the exam itself with
// its answers opened: the corrected answer sheet, on which every question shows
// at once (SWR-APP-254), and the questions on their cards, with the learner's
// answer and the right one, and the explanation over the foot (SWR-APP-021).
// Din plan opens the questions that it practises without the sheet
// (SWR-APP-208).
import { useRouter } from 'expo-router';
import Bookmark from 'lucide-react-native/icons/bookmark';
import BookmarkCheck from 'lucide-react-native/icons/bookmark-check';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { dateOf, dayAndMonth } from '../../dates';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { ShortNote, useShortNote } from '../../design/ShortNote';
import { pageMargin } from '../../design/tokens';
import { areaNameIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { Foot } from '../../part/Foot';
import { PageBar } from '../../part/PageBar';
import { Parts } from '../../part/Parts';
import { useBack } from '../../part/useBack';
import { useWaits } from '../../part/useWaits';
import { AnswerPanel } from '../../practice/AnswerPanel';
import { explanationOf } from '../../practice/explanation';
import { LanguageButton, useQuestionLanguage } from '../../practice/QuestionLanguageSwitch';
import { SaveToggle } from '../../practice/SaveToggle';
import { QuestionStage, type Asked } from '../../practice/stage/QuestionStage';
import { examSuit } from '../../practice/stage/suits';
import { useLying } from '../../practice/stage/useLying';
import { areaThing } from '../../practice/things';
import { ReadAloudButton } from '../../readAloud/ReadAloudButton';
import { readAloudTexts } from '../../readAloud/texts';
import { examLook as look } from '../examLook';
import { OverviewButton } from '../OverviewButton';
import { standing, type ExamReview, type ReviewItem } from '../review';

import { CorrectedSheet, spokenAs } from './CorrectedSheet';
import { useLevels } from './useLevels';
import { useOverview } from './useOverview';

interface ReviewOfExamProps {
  review: ExamReview;
  /** The questions that a page named, which open at once, if any. */
  named: readonly ReviewItem[];
  /** Back to the page that it opened from. */
  onLeave: () => void;
}

export function ReviewOfExam({ review, named, onLeave }: ReviewOfExamProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const router = useRouter();
  const { width } = useSafeAreaFrame();
  const { sheet, walk, visited, under, ...levels } = useLevels(
    named.length === 0 ? 'sheet' : { row: 'named', at: 0 },
  );
  const { front, up, ...made } = useOverview(sheet);
  const waits = useWaits(named.length > 0);
  const [scrolled, setScrolled] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const [footHeight, setFootHeight] = useState(0);
  const [notice, setNotice] = useState<string>();
  // What the learner just did with Spara, which a note under the bar says for a moment.
  const [note, showNote] = useShortNote();
  const rows = { all: review.items, missed: review.missed, named };
  const items = rows[walk.row];
  const item = items[walk.at];
  const question = item?.question;
  const shown = useQuestionLanguage(question);
  const { lying, goes, opens } = useLying(walk.at, shown.language, waits);
  const day = t('exam.answers.examOf', {
    day: dayAndMonth(dateOf(new Date(review.submittedAt)), language),
  });
  useBack(levels.up === undefined ? undefined : back);

  function clear() {
    setScrolled(false);
    setNotice(undefined);
    showNote(undefined);
  }

  function back() {
    clear();
    (levels.up ?? onLeave)();
  }

  function open(row: 'all' | 'missed', at: number) {
    clear();
    opens(at);
    levels.open({ row, at });
  }

  function go(to: number) {
    clear();
    goes(to);
    levels.go(to);
    const next = items[to];
    if (next === undefined) return;
    AccessibilityInfo.announceForAccessibility(
      t(spokenAs[standing(next)], { number: next.number }),
    );
  }

  const last = walk.at === items.length - 1;
  const done = { label: t('exam.done'), onPress: back, testID: 'review-done' };
  const pages = lying.flatMap(({ place, language: shownIn }): Asked[] => {
    const one = items[place];
    if (one?.question === undefined) return [];
    return [
      {
        number: place + 1,
        question: one.question,
        language: shownIn,
        selected: undefined,
        answered: one.answer?.answer,
        revealed: true,
      },
    ];
  });
  return (
    <>
      <View
        onLayout={(event) => {
          setBarHeight(event.nativeEvent.layout.height);
        }}
      >
        <PageBar
          look={look}
          testID="review"
          onPress={back}
          title={{
            text: sheet
              ? t('exam.stage.answers')
              : t('exam.questionOf', { number: item?.number ?? 0, total: review.items.length }),
            language,
          }}
          line={
            sheet || walk.row === 'all'
              ? day
              : t('exam.answers.wrongOf', { number: walk.at + 1, total: items.length })
          }
          tools={
            sheet || question === undefined ? undefined : (
              <>
                {/* A question that opened from the sheet goes back to it. */}
                {under === undefined ? (
                  <OverviewButton
                    onPress={() => {
                      clear();
                      levels.open('sheet');
                    }}
                  />
                ) : null}
                <LanguageButton question={shown} onMissing={setNotice} />
                <ReadAloudButton
                  key={`${question.id}-${shown.language}`}
                  {...readAloudTexts(
                    question,
                    shown.language,
                    explanationOf(question, item?.answer?.answer, shown.language),
                  )}
                  onNotice={setNotice}
                />
              </>
            )
          }
        />
        <Animated.View style={{ opacity: front }}>
          <Parts
            number={walk.at + 1}
            size={items.length}
            look={look}
            line={scrolled}
            testID="review-parts"
          />
        </Animated.View>
      </View>
      <View style={styles.fill}>
        {made.question ? (
          <Animated.View
            pointerEvents={sheet ? 'none' : 'auto'}
            accessibilityElementsHidden={sheet}
            importantForAccessibility={sheet ? 'no-hide-descendants' : 'auto'}
            style={[StyleSheet.absoluteFill, { opacity: front }]}
          >
            {question === undefined ? (
              <AppText style={{ margin: pageMargin * fit }}>{t('exam.missing')}</AppText>
            ) : (
              <QuestionStage
                key={walk.row}
                suit={examSuit}
                pages={pages}
                number={walk.at + 1}
                waits={waits}
                areaOf={(id, shownIn) => ({
                  thing: areaThing(id).small,
                  name: areaNameIn(review.testAreas, id, shownIn).text,
                })}
                corner={({ id }) => (
                  <SaveToggle
                    on="picture"
                    packageId={review.package}
                    questionId={id}
                    ink={look.ink}
                    onChange={(saved) => {
                      const text = t(saved ? 'practice.savedNote' : 'practice.unsavedNote');
                      AccessibilityInfo.announceForAccessibility(text);
                      showNote({ text, icon: saved ? BookmarkCheck : Bookmark });
                    }}
                  />
                )}
                notice={notice}
                width={width}
                over={{
                  foot: footHeight,
                  panel: (asked, onHeight) => (
                    <AnswerPanel
                      question={asked.question}
                      answer={items[asked.number - 1]?.answer}
                      language={asked.language}
                      provisions={review.provisions}
                      look={look}
                      part="exam"
                      footerHeight={footHeight}
                      onHeight={onHeight}
                    />
                  ),
                }}
                onSelect={() => undefined}
                onOpenImage={() => {
                  router.push({
                    pathname: '/image',
                    params: { package: question.package, question: question.id },
                  });
                }}
                onScrolled={setScrolled}
              />
            )}
          </Animated.View>
        ) : null}
        {made.sheet ? (
          <Animated.View
            pointerEvents={sheet ? 'auto' : 'none'}
            accessibilityElementsHidden={!sheet}
            importantForAccessibility={sheet ? 'auto' : 'no-hide-descendants'}
            style={[StyleSheet.absoluteFill, up]}
            testID="corrected-sheet"
          >
            <CorrectedSheet
              review={review}
              current={visited && item !== undefined ? item.number - 1 : undefined}
              onOpen={(at) => {
                open('all', at);
              }}
              onScrolled={setScrolled}
            />
          </Animated.View>
        ) : null}
      </View>
      <View
        onLayout={(event) => {
          setFootHeight(event.nativeEvent.layout.height);
        }}
      >
        {!sheet ? (
          <Foot
            look={look}
            {...(last
              ? done
              : {
                  on: true,
                  label: t('exam.stage.next'),
                  onPress: () => {
                    go(walk.at + 1);
                  },
                  testID: 'next',
                })}
            quiet={{
              label: t('exam.previous'),
              onPress: () => {
                go(walk.at - 1);
              },
              waits: walk.at === 0,
              testID: 'previous',
            }}
          />
        ) : review.missed.length === 0 ? (
          <Foot look={look} {...done} />
        ) : (
          <Foot
            look={look}
            on
            label={t('exam.answers.goThrough', { count: review.missed.length })}
            onPress={() => {
              // From the missed questions themselves, the learner goes on where they were.
              if (under !== undefined && under !== 'sheet' && named.length === review.missed.length)
                back();
              else open('missed', 0);
            }}
            testID="review-missed"
          />
        )}
      </View>
      <ShortNote note={note} top={barHeight} ground={look.ink} testID="saved-note" />
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
