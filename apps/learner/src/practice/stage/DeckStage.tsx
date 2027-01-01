// The deck of Övning (S43, WP-258): the white cards that a finger takes one by
// one, on the mint and the navy one, as on the sign of Home. The card in front
// is what the page's button starts, and the edge of the next one shows beside
// it.
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { Pressable } from '../../design/Pressable';
import { RowList } from '../../part/RowList';
import { angle, turnsRound } from '../../part/turning';

import { CardFace, CardShape, QuestionBack } from './CardFace';
import type { CardOf } from './cards';
import { card as shape, lies, waysOf, type Colour } from './deck';
import type { DeckMoves, DeckValues } from './useDeck';

/** What the deck shows of a card. */
export interface ShownCard {
  id: string;
  of: CardOf;
  /** The figure on its face, such as 64 %, and its name for screen readers. */
  says: string | undefined;
  name: string;
}

interface DeckStageProps {
  cards: readonly ShownCard[];
  moving: DeckMoves;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
  /** The width of the page, how high a card is, how far down on the stage the middle of the deck is, and how far a finger goes from one card to the next. */
  width: number;
  height: number;
  middle: number;
  reach: number;
  /** How much shows of the deck, which is out of sight while its picture flies here from Home. */
  stands: Animated.AnimatedInterpolation<number> | undefined;
  /** How much shows of the card in front, which a session takes to turn it, and of those under it. */
  shown: Animated.AnimatedInterpolation<number>;
  /** A tap on the card in front. */
  onFront: () => void;
}

export function DeckStage({
  cards,
  moving,
  pass,
  width,
  height,
  middle,
  reach,
  stands,
  shown,
  onFront,
}: DeckStageProps) {
  const { finger, values, front, turns, landed, walk } = moving;
  const wide = height * shape.aspect;
  const ways = waysOf(reach, width / 2 + 0.75 * wide, height);
  const side = (width - wide) / 2;
  return (
    <View style={StyleSheet.absoluteFill}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.at, { left: width / 2, top: middle }]}
      >
        <Animated.View
          style={[
            styles.point,
            { opacity: stands === undefined ? shown : Animated.multiply(stands, shown) },
          ]}
        >
          <Behind colour="navy" height={height} enter={values.enter} />
          <Behind colour="mint" height={height} enter={values.enter} />
          {cards.map((one, index) => (
            <CardInDeck
              key={one.id}
              of={one.of}
              says={one.says}
              index={index}
              over={cards.length - index}
              turns={turns && index === front}
              bare={!landed && index !== front}
              pass={pass}
              height={height}
              ways={ways}
              values={values}
            />
          ))}
        </Animated.View>
      </View>
      <RowList row={moving} front={front} />
      <GestureDetector gesture={finger}>
        <View style={[StyleSheet.absoluteFill, styles.row]} testID="practice-deck">
          {/* Screen readers have the button under its words. */}
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={onFront}
            style={[styles.at, { left: side, width: wide, top: middle - height / 2, height }]}
            testID="card-in-front"
          />
          {([-1, 1] as const).map((by) => (
            <Beside
              key={by}
              by={by}
              name={cards[front + by]?.name}
              width={side}
              onPress={() => {
                walk(front + by);
              }}
            />
          ))}
        </View>
      </GestureDetector>
    </View>
  );
}

/** The place where a finger takes the card before the one in front, or the one after it. */
function Beside({
  by,
  name,
  width,
  onPress,
}: {
  by: -1 | 1;
  name: string | undefined;
  width: number;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  if (name === undefined) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t(by < 0 ? 'exam.previous' : 'exam.next')}, ${name}`}
      onPress={onPress}
      style={[styles.at, { [by < 0 ? 'left' : 'right']: 0, top: 0, bottom: 0, width }]}
      testID={by < 0 ? 'card-previous' : 'card-next'}
    />
  );
}

/** How a card goes from how it lies on the sign to how it lies on the page. */
function lying(colour: Colour, height: number, enter: Animated.Value) {
  const { sign, page } = lies;
  const between = (key: 'x' | 'y' | 'turn', by: number) =>
    enter.interpolate({
      inputRange: [0, 1],
      outputRange: [sign[colour][key] * by, page[colour][key] * by],
    });
  return { x: between('x', height), y: between('y', height), turn: between('turn', 1) };
}

const Behind = memo(function Behind({
  colour,
  height,
  enter,
}: {
  colour: 'mint' | 'navy';
  height: number;
  enter: Animated.Value;
}) {
  const { x, y, turn } = lying(colour, height, enter);
  return (
    <Animated.View
      style={[
        styles.point,
        { transform: [{ translateX: x }, { translateY: y }, { rotate: angle(turn) }] },
      ]}
    >
      <CardShape colour={colour} height={height} />
    </Animated.View>
  );
});

interface CardInDeckStageProps {
  of: CardOf;
  says: string | undefined;
  index: number;
  /** How far over the lowest card it lies. */
  over: number;
  /** Whether it has its question mark on its back, as it comes from the sign or goes back to it. */
  turns: boolean;
  /** Whether nothing is on its face yet. */
  bare: boolean;
  pass: number;
  height: number;
  ways: ReturnType<typeof waysOf>;
  values: DeckValues;
}

const CardInDeck = memo(function CardInDeck({
  of,
  says,
  index,
  over,
  turns,
  bare,
  pass,
  height,
  ways,
  values: { at, others, spin, enter },
}: CardInDeckStageProps) {
  const far = Animated.subtract(index, at);
  const inFront = far.interpolate(ways.front);
  const { x, y, turn } = lying('white', height, enter);
  const face = turnsRound(spin, true);
  const back = turnsRound(spin, false);
  const seen = (turned: Animated.AnimatedInterpolation<number>) => [
    { perspective: 4.5 * height },
    { rotateY: angle(turned) },
  ];
  return (
    <Animated.View
      style={[
        styles.point,
        {
          zIndex: over,
          opacity: Animated.multiply(
            far.interpolate(ways.shown),
            Animated.add(others, Animated.multiply(inFront, Animated.subtract(1, others))),
          ),
          transform: [
            { translateX: Animated.add(far.interpolate(ways.x), x) },
            { translateY: y },
            { rotate: angle(Animated.add(far.interpolate(ways.turn), turn)) },
            { scale: far.interpolate(ways.size) },
          ],
        },
      ]}
    >
      <Animated.View style={[styles.side, { opacity: face.shown, transform: seen(face.turned) }]}>
        {bare ? (
          <CardShape colour="white" height={height} shade={far.interpolate(ways.shade)} />
        ) : (
          <CardFace
            of={of}
            height={height}
            pass={pass}
            says={says}
            shade={far.interpolate(ways.shade)}
          />
        )}
      </Animated.View>
      {turns ? (
        <Animated.View style={[styles.side, { opacity: back.shown, transform: seen(back.turned) }]}>
          <QuestionBack height={height} />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
});

/** The three cards as in the picture on the sign, which fly from there to the page. Its sizes are given, because it is drawn outside the page. */
export function DeckOnSign({ height }: { height: number }) {
  const lie = (colour: Colour) => {
    const { x, y, turn } = lies.sign[colour];
    return [
      styles.point,
      {
        transform: [
          { translateX: x * height },
          { translateY: y * height },
          { rotate: `${String(turn)}rad` },
        ],
      },
    ];
  };
  return (
    <>
      <View style={lie('navy')}>
        <CardShape colour="navy" height={height} />
      </View>
      <View style={lie('mint')}>
        <CardShape colour="mint" height={height} />
      </View>
      <View style={lie('white')}>
        <QuestionBack height={height} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  // The next card comes from the right in every language, as the row goes.
  row: { direction: 'ltr' },
  // Everything of a card is placed from its middle, round which it leans and turns.
  point: { position: 'absolute', left: -1, top: -1, width: 2, height: 2 },
  side: { position: 'absolute', left: 0, top: 0, width: 2, height: 2 },
});
