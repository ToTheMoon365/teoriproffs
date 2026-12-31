// S19 A round of road signs (D-189, D-196, WP-258): ten signs that the app
// chooses (SWR-APP-272), or in Blandat every sign in no order (the PO,
// 2026-12-31), each as a picture with four names or as a name with four
// pictures (SWR-APP-273), with small parts at the top that show how far the
// round has come. After each answer the feedback rises from the foot, and
// a missed sign comes back until the learner has it right (SWR-APP-275). The
// end of the round (S44) shows when no sign is left, or when the learner
// closes a round with answers.
import { signRoundSize } from '@teoriproffs/core';
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { LockedPage } from '../access/LockedPage';
import { useOffer } from '../access/useAccess';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { answerHaptic } from '../design/haptics';
import { MessageScreen } from '../design/MessageScreen';
import { pageMargin, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { Foot } from '../part/Foot';
import { groundOf } from '../part/ground';
import { PageBar } from '../part/PageBar';
import { LanguageButton, useQuestionLanguage } from '../practice/QuestionLanguageSwitch';
import { useStudyPackage } from '../practice/useStudyPackage';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';
import { EndOfRound } from '../signs/EndOfRound';
import { RoundFeedback } from '../signs/RoundFeedback';
import { RoundQuestion } from '../signs/RoundQuestion';
import { roundParams, roundScopeOf, signsOf, type RoundScope } from '../signs/roundScope';
import { canPractise, readSignFacts, type SignFacts } from '../signs/signFacts';
import { useSignRound } from '../signs/useSignRound';
import { useStore } from '../store/StoreProvider';
import { useStudyActivity } from '../studyTime/StudyClockProvider';

const look = partColours.signs;

/** The parts at the top that are still to come. */
const restColour = 'rgba(107, 82, 16, 0.16)';
/** The most signs that have a part each. A longer round has one line that fills. */
const mostParts = 16;

export function SignRoundScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const scope = roundScopeOf(useLocalSearchParams());
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate
      what="signs"
      freeTier
      target={{ pathname: '/signs/practice', params: { ...roundParams(scope) } }}
    >
      <Fit>
        <RoundOfPackage release={release} scope={scope} />
      </Fit>
    </AccessGate>
  );
}

function RoundOfPackage({ release, scope }: { release: InstalledRelease; scope: RoundScope }) {
  const { t } = useTranslation();
  const db = useStore();
  const offer = useOffer();
  // The round goes on with what the learner knew when it began.
  const [facts] = useState(() => readSignFacts(db, release, offer));
  const { signs, locked } = signsOf(scope, facts);
  if (locked) {
    return (
      <LockedPage
        what="signs"
        target={{ pathname: '/signs/practice', params: { ...roundParams(scope) } }}
      />
    );
  }
  if (signs.length === 0 || !canPractise(facts.open)) {
    return <MessageScreen message={t('signs.none')} />;
  }
  return <Round release={release} scope={scope} facts={facts} />;
}

function Round({
  release,
  scope,
  facts,
}: {
  release: InstalledRelease;
  scope: RoundScope;
  facts: SignFacts;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { direction, language } = useLanguage();
  const fit = useFit();
  const { signs, group } = signsOf(scope, facts);
  const mixed = scope.kind === 'mixed';
  const round = useSignRound(release.package, facts, signs, mixed);
  const { question, answer } = round;
  const [ended, setEnded] = useState(false);
  const showsEnd = round.answered > 0 && (ended || question === undefined);
  // The round's study time is kept as the end shows, so that the end can say its minutes.
  useStudyActivity(
    showsEnd
      ? undefined
      : {
          package: release.package,
          activity: 'signs',
          id: round.roundId,
          questions: round.answered,
        },
  );
  const scroll = useRef<ScrollViewInstance>(null);
  const [scrolled, setScrolled] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const [feedbackHeight, setFeedbackHeight] = useState(0);
  const [notice, setNotice] = useState<string>();
  const signOf = (id: string | undefined) => facts.all.find((sign) => sign.id === id);
  const sign = signOf(question?.signId);
  const chosen = signOf(answer?.chosenId);
  const shown = useQuestionLanguage(
    sign === undefined ? undefined : { id: sign.id, text: sign.name },
  );

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/signs');
  }

  // A round after the check of a moment ends where the check does, in Teorikunskap (SWR-APP-177).
  function done() {
    if (scope.kind === 'moment') router.dismissTo('/book');
    else leave();
  }

  function close() {
    if (round.answered > 0) setEnded(true);
    else leave();
  }

  function submit() {
    const event = round.submit();
    if (event === undefined) return;
    const right = event.chosenId === event.signId;
    answerHaptic(right);
    AccessibilityInfo.announceForAccessibility(t(right ? 'book.right' : 'book.notQuite'));
  }

  function next() {
    round.next();
    setNotice(undefined);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  if (showsEnd) {
    return (
      <EndOfRound
        release={release}
        roundId={round.roundId}
        more={!mixed && signs.length > signRoundSize ? signRoundSize : undefined}
        onDone={done}
        onGoOn={() => {
          router.replace({ pathname: '/signs/practice', params: { ...roundParams(scope) } });
        }}
        onPlan={() => {
          router.dismissTo('/plan');
        }}
      />
    );
  }
  if (question === undefined || sign === undefined) {
    return <MessageScreen message={t('signs.none')} />;
  }

  const choices = question.choiceIds.flatMap((id) => signOf(id) ?? []);
  const shownFeedback = answer === undefined ? 0 : feedbackHeight - footerHeight;
  const progress = t('practice.page.ofCount', { done: round.number, total: round.size });
  const reads =
    answer !== undefined
      ? [sign.name, sign.meaning]
      : question.direction === 'sign-to-name'
        ? choices.map(({ name }) => name)
        : [sign.name];
  const texts = reads.map((text) => textIn(text, shown.language));
  const title =
    group === undefined
      ? { text: t(mixed ? 'signs.stage.mixed' : 'home.parts.signs'), language }
      : textIn(group.category.name, language);
  return (
    <View style={[styles.screen, { direction }]} testID="sign-round">
      <PageBar
        look={look}
        testID="round"
        kind="close"
        label={t('practice.end')}
        onPress={close}
        title={title}
        line={round.again ? t('signs.round.again', { progress }) : progress}
        tools={
          <>
            <LanguageButton
              question={shown}
              missing={t('signs.round.notTranslated')}
              onMissing={setNotice}
            />
            <ReadAloudButton
              key={`${sign.id}-${String(round.answered)}-${shown.language}-${answer?.id ?? ''}`}
              texts={texts.map(({ text }) => text)}
              language={spokenLanguage(texts, shown.language)}
              onNotice={setNotice}
            />
          </>
        }
      />
      <RoundParts number={round.number} size={round.size} line={scrolled} />
      <ScrollView
        ref={scroll}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.m * fit + Math.max(0, shownFeedback) }}
      >
        {notice === undefined ? null : (
          <AppText
            accessibilityLiveRegion="polite"
            variant="muted"
            style={{ marginBottom: spacing.s * fit, marginHorizontal: pageMargin * fit }}
            testID="read-aloud-notice"
          >
            {notice}
          </AppText>
        )}
        <RoundQuestion
          question={question}
          sign={sign}
          choices={choices}
          language={shown.language}
          selected={round.selected}
          chosen={answer?.chosenId}
          onSelect={round.select}
        />
      </ScrollView>
      {answer === undefined || chosen === undefined ? null : (
        <RoundFeedback
          key={answer.id}
          sign={sign}
          chosen={chosen}
          language={shown.language}
          provisions={release.provisions}
          footerHeight={footerHeight}
          onHeight={setFeedbackHeight}
        />
      )}
      <View
        onLayout={(event) => {
          setFooterHeight(event.nativeEvent.layout.height);
        }}
      >
        {answer === undefined ? (
          <Foot
            look={look}
            label={t('practice.answer')}
            disabled={round.selected === undefined}
            feel="none"
            onPress={submit}
            testID="answer"
          />
        ) : (
          <Foot
            look={look}
            on
            label={t(round.last ? 'book.seeResult' : 'signs.round.next')}
            onPress={next}
            testID="next"
          />
        )}
      </View>
    </View>
  );
}

/** The language that the texts are in: the one shown, or Swedish where a translation is missing. */
function spokenLanguage(texts: readonly { language: Language }[], shown: Language): Language {
  return texts[0]?.language ?? shown;
}

/** The small parts under the bar, one for each sign of a short round, which fill as the round goes on. */
function RoundParts({ number, size, line }: { number: number; size: number; line: boolean }) {
  const fit = useFit();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.parts,
        line && styles.line,
        {
          gap: 6 * fit,
          paddingHorizontal: pageMargin * fit,
          paddingTop: spacing.xs * fit,
          paddingBottom: spacing.s * fit,
        },
      ]}
      testID="round-parts"
    >
      {size > mostParts ? (
        <View
          style={[
            styles.part,
            { height: 6 * fit, borderRadius: 3 * fit, backgroundColor: restColour },
          ]}
        >
          <View
            style={[
              styles.gone,
              {
                minWidth: 6 * fit,
                width: `${String((100 * number) / size)}%`,
                borderRadius: 3 * fit,
              },
            ]}
          />
        </View>
      ) : (
        Array.from({ length: size }, (_, place) => (
          <View
            key={place}
            style={[
              styles.part,
              {
                height: 6 * fit,
                borderRadius: 3 * fit,
                backgroundColor: place < number ? look.line : restColour,
              },
            ]}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, ...groundOf(look) },
  parts: {
    flexDirection: 'row',
  },
  part: {
    flex: 1,
  },
  gone: {
    height: '100%',
    backgroundColor: look.line,
  },
  line: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(107, 82, 16, 0.2)',
  },
});
