// S43 Övning (D-175, WP-258): the page of practice, behind its sign on Home. It
// is one page with two views, and each has one thing to look at:
//
// - the deck, whose first card is what helps most now (SWR-APP-213), with the
//   other cards under it, one swipe each, and one button that starts the card
//   in front;
// - Välj själv, which deals everything there is to practise to the table.
//
// The app chooses each question from the learner's answers (SWR-APP-025).
// Without access, the page practises the free tier's questions, with a way to
// all of them (SWR-APP-096).
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  BackHandler,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useExplainLock } from '../access/LockProvider';
import { useOffer } from '../access/useAccess';
import { useCountWord } from '../book/stateWords';
import { useFit } from '../design/fit';
import { useExamStart } from '../exam/useExamStart';
import { partColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';
import { useArrival } from '../part/arrival';
import { BarPill } from '../part/BarPill';
import { Dots } from '../part/Dots';
import { Foot } from '../part/Foot';
import { groundOf } from '../part/ground';
import { afterDrawing, move, native } from '../part/motion';
import { PageBar } from '../part/PageBar';
import { useRising } from '../part/rising';
import { rooms } from '../part/rooms';
import { useFresh } from '../part/useFresh';
import { useStore } from '../store/StoreProvider';

import { readPractice, type PracticeFacts } from './readPractice';
import { CardFace } from './stage/CardFace';
import { cardsOf, type DeckCard } from './stage/cards';
import { CardWords } from './stage/CardWords';
import { DeckOnSign, DeckStage, type ShownCard } from './stage/DeckStage';
import { card as shape, deckLayout, square } from './stage/deck';
import { TablePage } from './stage/TablePage';
import { useCardTurns } from './stage/useCardTurns';
import { useCardSays } from './stage/useCardSays';
import { useDeck } from './stage/useDeck';

const look = partColours.practice;

/** In ms: the deck and the foot go out as the cards are dealt, and come in again, and how long the dealing takes. */
const time = { away: 170, back: 260, deals: 860 } as const;
/** How far a finger goes from one card to the next, in widths of a card. */
const reach = 1.2;

export function DeckPage({ release }: { release: InstalledRelease }) {
  const db = useStore();
  const offer = useOffer();
  const facts = useFresh(useCallback(() => readPractice(db, release, offer), [db, release, offer]));
  const { width, height } = useSafeAreaFrame();
  const { offered, mistakes, page } = facts;
  const cards = useMemo(() => cardsOf(page, { offered, mistakes }), [page, offered, mistakes]);
  return (
    <Practice
      // On a screen that has turned, and after a session that changes the cards, the deck lies there anew.
      key={`${String(width)} ${String(height)} ${cards.map(({ id }) => id).join()}`}
      release={release}
      facts={facts}
      cards={cards}
    />
  );
}

function Practice({
  release,
  facts,
  cards,
}: {
  release: InstalledRelease;
  facts: PracticeFacts;
  cards: readonly DeckCard[];
}) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const countWord = useCountWord();
  const examStart = useExamStart(release);
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const layout = deckLayout(screen, bars, fit, fontScale);
  const { examFormat, testAreas } = release.definition;
  const pass = examFormat.passMark / examFormat.scored;
  const saysOf = useCardSays(release, offer, pass);
  const says = cards.map(saysOf);

  const arrival = useArrival();
  const far = reach * shape.aspect * layout.card;
  const moving = useDeck(cards.length, far, arrival);
  const { front, rests, values } = moving;
  const inFront = cards[front];

  /** The card under the finger turns into the first question of its session. The cards under it go out with all that lies round it. */
  const turns = useCardTurns(release.package);
  const { round } = turns;
  const [onPage] = useState(() => ({
    ...values,
    others: Animated.multiply(values.others, round),
  }));

  // The three cards of the sign on Home fly to the deck, and back again.
  const { card: high, down } = layout;
  useEffect(
    () =>
      arrival?.lands({
        foot: { x: screen.width / 2, y: down },
        square: { x: square.x * high, y: square.y * high, side: square.side * high },
        thing: <DeckOnSign height={high} />,
      }),
    [arrival, high, down, screen.width],
  );

  /** Whether everything lies on the table, and how much shows of the deck and its foot. */
  const [chooses, setChooses] = useState(false);
  const [deck] = useState(() => native(1));
  const table = useRising(chooses ? true : undefined, time.deals);

  function choose() {
    if (!rests) return;
    setChooses(true);
    afterDrawing(() => {
      move(deck, 0, time.away).start();
    });
  }

  const toDeck = useCallback(() => {
    setChooses(false);
    move(deck, 1, time.back).start();
  }, [deck]);

  function back() {
    if (chooses) toDeck();
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  // The phone's Back goes the same way as the arrow.
  useFocusEffect(
    useCallback(() => {
      if (!chooses) return undefined;
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        toDeck();
        return true;
      });
      return () => {
        listener.remove();
      };
    }, [chooses, toDeck]),
  );

  function start() {
    if (!rests || inFront === undefined) return;
    if (inFront.start === 'exam') {
      examStart.open();
      return;
    }
    turns.start(inFront.start, {
      face: <CardFace of={inFront.of} says={says[front]?.figure} pass={pass} height={high} />,
      onDeck: true,
      width: high * shape.aspect,
      height: high,
      x: screen.width / 2,
      y: down,
    });
  }

  const top = bars.top + rooms.bar * fit;
  const free = offer === 'free tier';
  const shares = facts.page.areas.some(({ share }) => share !== undefined);
  const holds = t('practice.stage.holds', {
    questions: t('practice.questionCount', { count: facts.all }),
    areas: t('practice.page.areaCount', {
      count: testAreas.length,
      word: countWord(testAreas.length),
    }),
  });
  return (
    <View style={[styles.page, { direction }]} testID="practice">
      {table.there === undefined ? null : (
        <View style={StyleSheet.absoluteFill} pointerEvents={chooses ? 'box-none' : 'none'}>
          <TablePage
            release={release}
            facts={facts}
            pass={pass}
            unlock={
              free
                ? {
                    title: t('practice.page.unlockAll', { number: facts.all }),
                    line: t('practice.page.freeQuestions', { count: facts.offered }),
                  }
                : undefined
            }
            top={top}
            width={screen.width}
            height={screen.height - top}
            under={bars.bottom + rooms.under * fit}
            from={{ x: screen.width / 2, y: down }}
            shown={table.shown}
            turns={turns}
            onCoach={() => {
              router.push({ pathname: '/coach/conversations', params: { part: 'practice' } });
            }}
            onUnlock={() => {
              explainLock({ what: 'practice', target: { pathname: '/practice' } });
            }}
          />
        </View>
      )}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: deck }]}
        pointerEvents={chooses ? 'none' : 'box-none'}
        accessibilityElementsHidden={chooses}
        importantForAccessibility={chooses ? 'no-hide-descendants' : 'auto'}
      >
        <ScrollView
          scrollEnabled={layout.height > screen.height + 1}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ height: layout.height, paddingTop: top }}
        >
          <View style={[styles.over, { height: layout.stage }]}>
            <DeckStage
              cards={cards.map(({ id, of }, index): ShownCard => ({
                id,
                of,
                says: says[index]?.figure,
                name: says[index]?.name.text ?? '',
              }))}
              moving={{ ...moving, values: onPage }}
              pass={pass}
              width={screen.width}
              height={high}
              middle={layout.middle}
              reach={far}
              stands={arrival?.stands}
              shown={turns.card}
              onFront={start}
            />
          </View>
          <Animated.View style={[styles.dots, { height: rooms.dots * fit, opacity: round }]}>
            {cards.length > 1 ? (
              <Dots count={cards.length} at={values.at} shown={values.words} look={look} />
            ) : null}
          </Animated.View>
          <Animated.View style={{ height: layout.words, opacity: round }}>
            {cards.map(({ id }, index) => {
              const one = says[index];
              return one === undefined ? null : (
                <CardWords
                  key={id}
                  name={one.name}
                  line={one.line}
                  spoken={one.spoken}
                  index={index}
                  inFront={index === front}
                  values={values}
                />
              );
            })}
          </Animated.View>
        </ScrollView>
        <Animated.View style={[styles.foot, { opacity: round }]} pointerEvents="box-none">
          <Foot
            look={look}
            on
            label={says[front]?.button ?? ''}
            disabled={facts.offered === 0}
            onPress={start}
            testID={inFront?.start === 'exam' ? 'practice-exam' : 'practice-start'}
          />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.top, { opacity: round }]} pointerEvents="box-none">
        <PageBar
          look={look}
          testID="practice"
          title={{ text: t(chooses ? 'practice.stage.choose' : 'home.parts.practice'), language }}
          line={
            chooses && shares ? t('practice.stage.passes', { pass: Math.round(100 * pass) }) : holds
          }
          onPress={back}
          tools={
            chooses ? undefined : (
              <BarPill
                icon={LayoutGrid}
                label={t('practice.stage.choose')}
                onPress={choose}
                testID="practice-choose"
              />
            )
          }
        />
      </Animated.View>
      {examStart.sheet}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, ...groundOf(look) },
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
  foot: { position: 'absolute', bottom: 0, start: 0, end: 0 },
  // A card on its way off goes over the words.
  over: { zIndex: 1 },
  dots: { justifyContent: 'center' },
});
