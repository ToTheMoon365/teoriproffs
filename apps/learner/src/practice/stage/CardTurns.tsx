// The card of Övning as the page of a session draws it (WP-258), while it turns
// round into the first question.
import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { afterDrawing, even, move } from '../../part/motion';

import { CardShape } from './CardFace';
import {
  drawnHigh,
  takeOver,
  turningOf,
  turnTime,
  waitingWith,
  type HandedCard,
  type Turning,
} from './turnOver';

/** What the page of a session needs to know of the turn. */
export interface TurnOver {
  card: HandedCard;
  /** How everything goes. */
  turning: Turning;
  /** Tells where the card of the question comes to rest, which begins the turn. */
  lands: (to: Parameters<typeof turningOf>[1]) => void;
}

/**
 * The turn from a card into a session.
 *
 * @param fromCard Whether a card of Övning opened the session.
 * @returns Undefined once the question has come to rest, and for every other session.
 */
export function useTurnOver(fromCard: boolean): TurnOver | undefined {
  const navigation = useNavigation();
  const [card, setCard] = useState(() => (fromCard ? takeOver() : undefined));
  const [turning, setTurning] = useState<ReturnType<typeof turningOf>>();
  const [comes, setComes] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setComes(true);
    }, []),
  );
  useEffect(() => {
    if (card === undefined || turning === undefined || !comes) return undefined;
    return afterDrawing(() => {
      move(card.turn, 1, turnTime.turn, even).start(({ finished }) => {
        if (!finished) return;
        setCard(undefined);
        // It goes softly over the cards, which lie there again.
        navigation.setOptions({ animation: 'fade' });
      });
    });
  }, [card, turning, comes, navigation]);
  if (card === undefined) return undefined;
  return {
    card,
    turning: turning ?? waitingWith(card),
    lands: (to) => {
      if (turning === undefined) setTurning(turningOf(card, to));
    },
  };
}

export function CardTurns({ card: { x, y, face }, turning }: Pick<TurnOver, 'card' | 'turning'>) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.at, { left: x, top: y }]}
    >
      <Animated.View style={[styles.point, turning.cards]}>
        {(['navy', 'mint'] as const).map((colour) => (
          <Animated.View key={colour} style={[styles.point, turning[colour]]}>
            <CardShape colour={colour} height={drawnHigh} shade={0} />
          </Animated.View>
        ))}
        <Animated.View style={[styles.point, turning.front]}>{face}</Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  // Everything of a card is placed from its middle, round which it leans and turns.
  point: { position: 'absolute', left: -1, top: -1, width: 2, height: 2 },
});
