// The questions of a session (S07) and of an exam (S12, S15), WP-258: the one
// that shows, on its card with its answers under it, and those beside it, which
// go, come or lie ready under it, so that they come at once. Each scrolls by
// itself, so that nothing jumps as they change.
import type { StoredQuestion } from '@teoriproffs/local-store';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useFit } from '../../design/fit';
import { colours, pageMargin, spacing } from '../../design/tokens';
import { textIn, type ShownText } from '../../i18n/contentText';
import type { Language } from '../../i18n/languages';
import { afterDrawing, even, move, native } from '../../part/motion';
import { AnswerCard, answerState } from '../PartQuestion';

import type { TurnOver } from './CardTurns';
import { passingOf, passTime } from './passing';
import { CardNotice, QuestionCard } from './QuestionCard';
import type { Suit } from './suits';
import type { Turning } from './turnOver';

/** A question as the learner has it before them. */
export interface Asked {
  /** Which question it is, counted from 1. They lie under each other in this order. */
  number: number;
  question: StoredQuestion;
  /** The content language in which it shows. */
  language: Language;
  /** The option that the learner has chosen, and the one that they have answered with. */
  selected: string | undefined;
  answered: string | undefined;
  /** Whether the right answer shows although the learner gave none, as in the review of an exam. */
  revealed?: boolean;
}

interface QuestionStageProps {
  suit: Suit;
  /** The question that shows, and those beside it, which go, come or lie ready. */
  pages: readonly Asked[];
  /** The number of the one that shows. */
  number: number;
  /** Whether that one waits out of sight, before it comes up as every other. */
  waits?: boolean;
  /** Called once the one that shows has come to rest, and the one before it has gone. */
  onRest?: () => void;
  /** The card of Övning that turns into the first question, until that has come to rest. */
  turnOver?: TurnOver | undefined;
  /** The name of a test area on the card, or undefined where that says nothing new, or too much. */
  areaOf?: ((testArea: string, language: Language) => ShownText | undefined) | undefined;
  /** The round tool at the upper corner of a card, such as Spara. */
  corner: (question: StoredQuestion) => ReactNode;
  notice: string | undefined;
  width: number;
  /** The room that the feedback takes at the foot of the page, in dp. */
  under?: number;
  onSelect: (optionId: string) => void;
  onOpenImage: () => void;
  /** Tells whether the question has scrolled under the bar. */
  onScrolled: (scrolled: boolean) => void;
}

/** In dp at a fit of 1: how softly the answers go out over the foot. */
const fade = 22;

export function QuestionStage({
  pages,
  number,
  waits = false,
  onRest,
  notice,
  onScrolled,
  turnOver,
  under = 0,
  ...page
}: QuestionStageProps) {
  const still = useReducedMotion();
  const fit = useFit();
  const [first] = useState(waits ? number - 1 : number);
  const [at] = useState(() => native(first));
  const [high, setHigh] = useState(0);
  const rest = useRef(onRest);
  useEffect(() => {
    rest.current = onRest;
  });
  const last = useRef(first);
  useEffect(() => {
    if (waits || last.current === number) return undefined;
    // A question further away takes the place at once.
    const beside = Math.abs(last.current - number) === 1;
    last.current = number;
    return afterDrawing(() => {
      move(at, number, still || !beside ? 0 : passTime, even).start(() => {
        rest.current?.();
      });
    });
  }, [at, number, still, waits]);
  // The card turns once both have been laid out: this stage on its page, and the card on the stage.
  const lies = useRef<{ top?: number; card?: { y: number; height: number } }>({});
  const land = () => {
    const { top, card } = lies.current;
    if (turnOver === undefined || top === undefined || card === undefined) return;
    turnOver.lands({
      width: page.width - 2 * pageMargin * fit,
      height: card.height,
      x: page.width / 2,
      y: top + card.y + card.height / 2,
    });
  };
  // They lie as in a deck: each over the next one, so that a card goes off over what comes, and comes back over it.
  const lying = [...pages].sort((one, other) => other.number - one.number);
  return (
    <View
      onLayout={({ nativeEvent }) => {
        setHigh(nativeEvent.layout.height);
        lies.current.top = nativeEvent.layout.y;
        land();
      }}
      style={styles.stage}
    >
      {lying.map((one) => {
        const shows = one.number === number;
        return (
          <QuestionPage
            key={one.number}
            {...page}
            asked={one}
            at={at}
            shows={shows}
            high={high}
            under={under}
            notice={shows ? notice : undefined}
            onScrolled={onScrolled}
            turning={turnOver?.turning}
            onLies={(card) => {
              lies.current.card = card;
              land();
            }}
          />
        );
      })}
      <View pointerEvents="none" style={[styles.fade, { height: fade * fit }]} />
    </View>
  );
}

/** Where an option stands on its page, in dp. */
interface Stretch {
  y: number;
  height: number;
}

function QuestionPage({
  asked,
  suit,
  at,
  shows,
  high,
  areaOf,
  corner,
  notice,
  width,
  under,
  onSelect,
  onOpenImage,
  onScrolled,
  turning,
  onLies,
}: Omit<QuestionStageProps, 'pages' | 'number' | 'waits' | 'onRest' | 'turnOver' | 'under'> & {
  asked: Asked;
  under: number;
  at: Animated.Value;
  /** Whether it is the question that shows, and not the one that goes or comes. */
  shows: boolean;
  /** How high the stage is, in dp. */
  high: number;
  /** How the first question of a session comes out of its card, and what hears where it lies. */
  turning: Turning | undefined;
  onLies: (card: { y: number; height: number }) => void;
}) {
  const fit = useFit();
  const still = useReducedMotion();
  const { question, language, answered, revealed = false } = asked;
  // A finger that is down as the question changes comes up on the one that goes,
  // and its answer must not go to the one that comes.
  const ifShown = <With extends unknown[]>(then: (...what: With) => void) =>
    shows ? then : () => undefined;
  const [passing] = useState(() => passingOf(asked.number, at, width));
  const { scroll, ...stands } = useAnswersInView(
    question.options.filter(({ id, correct }) => correct || id === answered),
    (answered !== undefined || revealed) && under > 0 ? high - under : undefined,
    still,
  );
  return (
    // The question before lies over this one, out of sight. A scroll view on Android
    // lets a finger through to what it holds even so, but a view round it does not.
    <View
      pointerEvents={shows ? 'auto' : 'none'}
      accessibilityElementsHidden={!shows}
      importantForAccessibility={shows ? 'auto' : 'no-hide-descendants'}
      style={StyleSheet.absoluteFill}
      testID={`question-${question.id}`}
    >
      <ScrollView
        ref={scroll}
        onScroll={({ nativeEvent }) => {
          if (shows) onScrolled(nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: fade * fit + (shows ? under : 0),
        }}
      >
        {notice === undefined ? null : <CardNotice text={notice} />}
        <QuestionCard
          question={question}
          suit={suit}
          area={areaOf?.(question.testArea, language)}
          corner={corner(question)}
          language={language}
          passing={passing}
          turning={turning}
          onLies={onLies}
          onOpenImage={ifShown(onOpenImage)}
        />
        <Animated.View
          onLayout={({ nativeEvent }) => {
            stands.answersAt(nativeEvent.layout.y);
          }}
          accessibilityRole="radiogroup"
          accessibilityLabel={textIn(question.text, language).text}
          style={[
            { gap: 10 * fit, paddingHorizontal: pageMargin * fit, marginTop: spacing.s * fit },
            turning === undefined ? passing.answers : turning.answers,
          ]}
        >
          {question.options.map((option) => (
            <View
              key={option.id}
              onLayout={({ nativeEvent }) => {
                stands.optionAt(option.id, nativeEvent.layout);
              }}
            >
              <AnswerCard
                packageId={question.package}
                option={option}
                language={language}
                look={suit.look}
                state={answerState(option, asked)}
                onSelect={ifShown(onSelect)}
              />
            </View>
          ))}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

/**
 * Lets the page go so far up that the learner sees their own answer and the
 * right one over the feedback, without a finger.
 *
 * @param marked The options that must show.
 * @param room How high the page is over the feedback, in dp, or undefined before the answer.
 */
function useAnswersInView(
  marked: readonly { id: string }[],
  room: number | undefined,
  still: boolean,
) {
  const fit = useFit();
  const scroll = useRef<ScrollViewInstance>(null);
  const answers = useRef(0);
  const options = useRef(new Map<string, Stretch>());
  const ids = marked.map(({ id }) => id).join(' ');
  useEffect(() => {
    if (room === undefined || room <= 0) return;
    const lowest = ids.split(' ').reduce((low, id) => {
      const at = options.current.get(id);
      return at === undefined ? low : Math.max(low, at.y + at.height);
    }, 0);
    const over = answers.current + lowest + 14 * fit - room;
    if (over > 0) scroll.current?.scrollTo({ y: over, animated: !still });
  }, [ids, room, still, fit]);
  return {
    scroll,
    answersAt: (y: number) => {
      answers.current = y;
    },
    optionAt: (id: string, { y, height }: Stretch) => {
      options.current.set(id, { y, height });
    },
  };
}

const styles = StyleSheet.create({
  stage: { flex: 1 },
  fade: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    experimental_backgroundImage: `linear-gradient(180deg, ${colours.background}00, ${colours.background})`,
  },
});
