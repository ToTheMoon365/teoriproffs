import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  interpolateColor,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, minTouchSize } from '../design/tokens';
import { onSky, stepLook } from '../steps/stepLook';

import { codeLength } from './codeJob';

/** In dp at a fit of 1: a cell, the air between two of them, and between the two groups of three. */
const cell = { high: 60, round: 17, apart: 8, split: 12 } as const;
/** In ms: the caret of the next cell blinks as that of a field does. */
const blinks = 530;
/** A wrong code turns the cells red and shakes them once. In ms, and in dp. */
const wrongCode = { red: 120, steps: [-8, 8, -6, 4, -2, 0], step: 60 } as const;
/** The right code turns them green one after another, each with a small swell. In ms. */
const each = 180;
const apart = 30;
const greenTime = each + apart * (codeLength - 1);
const swell = 0.04;

/**
 * The code from the email (S03): six cells in two groups of three, and one
 * field behind them that takes the digits from the number keyboard, from the
 * phone's own filling in of one-time codes and from a pasted code.
 */
export function CodeCells({
  code,
  onCode,
  wrong,
  right,
  editable,
  focusKey,
  focusNow,
}: {
  code: string;
  onCode: (code: string) => void;
  /** Whether the code was wrong, which the cells show until they are empty. */
  wrong: boolean;
  right: boolean;
  editable: boolean;
  /** A number that changes each time the field should take the focus, as when a new code has gone out. */
  focusKey: number;
  /** Whether the field takes the focus at once, from the field of the address, so that the keyboard stays up. */
  focusNow: boolean;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const motion = !useReducedMotion();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const red = useSharedValue(0);
  const green = useSharedValue(0);
  const shake = useSharedValue(0);
  const caret = useSharedValue(1);

  useEffect(() => {
    if (focusKey > 0) input.current?.focus();
  }, [focusKey]);
  useEffect(() => {
    red.set(withTiming(wrong ? 1 : 0, { duration: wrongCode.red }));
    if (wrong && motion) {
      shake.set(
        withSequence(...wrongCode.steps.map((to) => withTiming(to, { duration: wrongCode.step }))),
      );
    }
  }, [wrong, motion, red, shake]);
  useEffect(() => {
    if (right) green.set(withTiming(1, { duration: greenTime, reduceMotion: ReduceMotion.Never }));
  }, [right, green]);
  useEffect(() => {
    caret.set(
      withRepeat(
        withSequence(
          withDelay(blinks, withTiming(0, { duration: 0 })),
          withDelay(blinks, withTiming(1, { duration: 0 })),
        ),
        -1,
      ),
    );
  }, [caret]);
  const shaking = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() * fit }] }));
  const active = focused && !right && code.length < codeLength ? code.length : -1;

  return (
    <View>
      <Animated.View
        style={[styles.cells, { gap: cell.apart * fit }, shaking]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        testID="code-cells"
      >
        {Array.from({ length: codeLength }, (_, index) => (
          <CodeCell
            key={index}
            index={index}
            digit={code[index]}
            active={index === active}
            red={red}
            green={green}
            caret={caret}
            motion={motion}
          />
        ))}
      </Animated.View>
      <TextInput
        ref={input}
        autoFocus={focusNow}
        value={code}
        onChangeText={(text) => {
          onCode(text.replace(/\D/g, '').slice(0, codeLength));
        }}
        onFocus={() => {
          setFocused(true);
          // A tap on red cells empties them, for a new try.
          if (wrong) onCode('');
        }}
        onBlur={() => {
          setFocused(false);
        }}
        editable={editable}
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        inputMode="numeric"
        keyboardType="number-pad"
        maxLength={codeLength}
        caretHidden
        accessibilityLabel={t('signIn.codeField')}
        style={styles.input}
        testID="sign-in-code"
      />
    </View>
  );
}

/** One cell of the code: white, with a line round the next one to fill. */
function CodeCell({
  index,
  digit,
  active,
  red,
  green,
  caret,
  motion,
}: {
  index: number;
  digit: string | undefined;
  active: boolean;
  red: SharedValue<number>;
  green: SharedValue<number>;
  caret: SharedValue<number>;
  motion: boolean;
}) {
  const fit = useFit();
  const look = useAnimatedStyle(() => {
    const isGreen = Math.min(1, Math.max(0, (green.get() * greenTime - apart * index) / each));
    const isRed = red.get();
    const [share, line, ground] =
      isGreen > 0
        ? [isGreen, colours.correct, colours.correctBackground]
        : [isRed, colours.incorrect, colours.incorrectBackground];
    return {
      borderColor:
        share > 0
          ? interpolateColor(share, [0, 1], [colours.surface, line])
          : active
            ? stepLook.ink
            : colours.surface,
      backgroundColor: interpolateColor(share, [0, 1], [colours.surface, ground]),
      transform: [{ scale: motion ? 1 + swell * Math.sin(Math.PI * isGreen) : 1 }],
    };
  });
  const blink = useAnimatedStyle(() => ({ opacity: caret.get() }));
  return (
    <Animated.View
      style={[
        styles.cell,
        onSky,
        {
          height: cell.high * fit,
          borderRadius: cell.round * fit,
          marginStart: index === codeLength / 2 ? cell.split * fit : 0,
        },
        look,
      ]}
      testID={`code-cell-${String(index)}`}
    >
      {digit !== undefined ? (
        <AppText maxFontSizeMultiplier={1.4} style={styles.digit}>
          {digit}
        </AppText>
      ) : active ? (
        <Animated.View
          style={[styles.caret, { width: 2 * fit, height: 27 * fit }, blink]}
          testID="code-caret"
        />
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The digits go from left to right in every language.
  cells: { flexDirection: 'row', direction: 'ltr' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  caret: { backgroundColor: stepLook.ink },
  digit: { fontSize: 25, lineHeight: 31, fontWeight: '600' },
  // The field covers the cells, so that a tap on them focuses it, but shows nothing itself.
  input: {
    ...StyleSheet.absoluteFill,
    minHeight: minTouchSize,
    opacity: 0.011,
    color: 'transparent',
  },
});
