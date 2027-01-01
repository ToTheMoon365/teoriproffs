import { useState, type ComponentRef, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';

import { AppText } from './AppText';
import { useFit } from './fit';
import { colours, fontFamily, fontSizes, skyShadow, spacing } from './tokens';

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'accessibilityLabel'> {
  /** The label above the field, which is also its name for screen readers. */
  label: string;
  /**
   * Whether it is the one thing to fill in on a step of the way in (WP-258),
   * whose title says what it is for: without the label above it, with its text
   * in the middle, and with a soft shadow on the sky.
   */
  alone?: boolean;
  /** Whether the value is wrong, which the words of the page say. */
  wrong?: boolean;
  /** The field itself, so that a screen can give it the focus. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** How high a field is, and how round its corners are, in dp at a fit of 1. */
const sizes = { high: 58, round: 18 } as const;

/**
 * A text field (C24 of the UX specification): white and without a line on the
 * soft colour of its page, with its label above it. It gets a line in the
 * colour of the settings while the learner writes, and in that of a wrong
 * answer when the value is wrong. It grows with the text size.
 */
export function TextField({
  label,
  alone = false,
  wrong = false,
  onFocus,
  onBlur,
  ...props
}: TextFieldProps) {
  const { direction } = useLanguage();
  const fit = useFit();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: spacing.s * fit }}>
      {alone ? null : <AppText variant="label">{label}</AppText>}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colours.mutedText}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          {
            minHeight: sizes.high * fit,
            paddingHorizontal: spacing.m * fit,
            borderRadius: sizes.round * fit,
            fontSize: (alone ? 17 : fontSizes.body) * fit,
            writingDirection: direction,
            textAlign: alone ? 'center' : direction === 'rtl' ? 'right' : 'left',
          },
          alone && styles.alone,
          focused && styles.writes,
          wrong && styles.wrong,
        ]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    paddingVertical: 0,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colours.surface,
    fontFamily,
    color: colours.text,
  },
  alone: { boxShadow: skyShadow },
  writes: { borderColor: '#2b4a80' },
  wrong: { borderColor: colours.incorrect },
});
