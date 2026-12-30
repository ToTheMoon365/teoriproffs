// The one large button of the new Homes (WP-257), and the quiet way on under it.
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';

import { inks } from './newHome';

/** Their heights and the room between them, in dp at a fit of 1. */
export const footSizes = { button: 60, quiet: 56, apart: 4, sides: 24 } as const;

export function BigButton({
  label,
  hint,
  ground,
  children,
  onPress,
  testID,
}: {
  /** What screen readers hear. */
  label: string;
  hint?: string;
  /** What lies behind the words: one colour, or one that follows the place. */
  ground: ReactNode;
  /** The words. */
  children: ReactNode;
  onPress: () => void;
  testID: string;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { height: footSizes.button * fit, borderRadius: 20 * fit },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <View style={[styles.ground, { borderRadius: 20 * fit }]}>
            {ground}
            {pressed ? <View style={[StyleSheet.absoluteFill, styles.shade]} /> : null}
          </View>
          {children}
        </>
      )}
    </Pressable>
  );
}

/** Välj själv and Tillbaka, which stand on the same place. */
export function QuietButton({
  label,
  onPress,
  style,
  testID,
}: {
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID: string;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.quiet,
        { height: footSizes.quiet * fit },
        style,
        pressed && styles.faint,
      ]}
      testID={testID}
    >
      <AppText style={styles.quietText}>{label}</AppText>
    </Pressable>
  );
}

export const buttonText = StyleSheet.create({
  text: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '600',
    color: '#ffffff',
  },
}).text;

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 10px 24px rgba(30, 58, 92, 0.22)',
  },
  pressed: {
    transform: [{ scale: 0.975 }],
  },
  ground: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  shade: {
    backgroundColor: 'rgba(16, 28, 44, 0.16)',
  },
  quiet: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  quietText: {
    color: inks.line,
    fontWeight: '600',
  },
  faint: {
    opacity: 0.6,
  },
});
