import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';
import { eased } from '../part/eased';
import { thingInRoom } from '../steps/stepMotion';

import { straightRatio, type CardPlaces } from './cardPlaces';
import { LearnerCard, straightCorner } from './LearnerCard';

/** The room round the card for its shadow, and the check on its corner with the white round it, in dp at a fit of 1. */
const edge = 40;
const mark = { size: 50, white: 5, out: 14 } as const;

/**
 * The learner's licence card on every page of S31 (WP-258). It lies large on
 * the welcome, goes up to its place over the questions, where it fills in, and
 * comes down large again at the end, where it gets its check. It is one
 * picture that the phone only moves.
 */
export function CardInHand({
  places: { large, small },
  toQuestions,
  toEnd,
  shift,
  under,
  check,
  ...card
}: Omit<ComponentProps<typeof LearnerCard>, 'width' | 'straight'> & {
  places: CardPlaces;
  /** From the welcome to the first question, and from the last one to the end, from 0 to 1. */
  toQuestions: SharedValue<number>;
  toEnd: SharedValue<number>;
  /** How far the keyboard takes it up, and how far up it may go before it gives way, in dp. */
  shift: SharedValue<number>;
  under: number;
  /** How far the check has come on, from 0 to 1. */
  check: SharedValue<number>;
}) {
  const fit = useFit();
  const screen = useSafeAreaFrame();
  const high = large.width / straightRatio;
  const smallHigh = small.width / straightRatio;
  const room = edge * fit;
  const white = (mark.size + 2 * mark.white) * fit;
  const lies = useAnimatedStyle(() => {
    const isSmall = eased(0, 1, toQuestions.get()) * (1 - eased(0, 1, toEnd.get()));
    const up = shift.get();
    // Over the keyboard it gets smaller before it goes under the phone's own bar.
    const foot = small.middle + smallHigh / 2 - up;
    const size = Math.min(1, Math.max(0, (foot - under) / smallHigh));
    const scale = 1 + ((small.width * size) / large.width - 1) * isSmall;
    const middle = large.middle + (foot - (smallHigh * size) / 2 - large.middle) * isSmall;
    return {
      opacity: thingInRoom(size),
      transform: [{ translateY: middle - large.middle }, { scale }],
    };
  });
  const checked = useAnimatedStyle(() => ({
    opacity: Math.min(1, check.get() * 3),
    transform: [{ scale: check.get() }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      renderToHardwareTextureAndroid
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.card,
        {
          top: large.middle - high / 2 - room,
          left: (screen.width - large.width) / 2 - room,
          padding: room,
        },
        lies,
      ]}
    >
      <View style={[styles.ground, { borderRadius: straightCorner(large.width) }]}>
        <LearnerCard straight width={large.width} {...card} />
        <Animated.View
          style={[
            styles.check,
            {
              right: -mark.out * fit,
              bottom: -mark.out * fit,
              width: white,
              height: white,
              borderRadius: white / 2,
            },
            checked,
          ]}
          testID="learner-card-check"
        >
          <VerdictMark passed size={mark.size} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The card is a picture, placed from the left in every language.
  card: { position: 'absolute' },
  ground: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.08), 0 14px 30px -4px rgba(43, 74, 128, 0.26)',
  },
  check: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
  },
});
