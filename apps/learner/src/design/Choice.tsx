import Check from 'lucide-react-native/icons/check';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Icon } from './Icon';
import { Pressable } from './Pressable';
import { colours, iconSize, minTouchSize, skyShadow, spacing } from './tokens';

interface ChoiceProps {
  label: string;
  /** A line under the label that says what the option means, in the muted text. */
  detail?: string;
  /** A radio button chooses one option of its group, and a checkbox any number of them. */
  role: 'radio' | 'checkbox';
  checked: boolean;
  onPress: () => void;
  /** What stands before the check mark, such as how many times faster a speed reads. */
  end?: ReactNode;
  /** What stands in the place of the check mark until it is chosen, such as the chevron of an option that opens more. */
  mark?: ReactNode;
  /** Whether it is one of a few in a sheet, where every option is as high and keeps the place of its check mark. */
  inSheet?: boolean;
  /** Whether it lies on the sky of the way in, where its white needs a soft shadow. */
  onSky?: boolean;
  /** The colours of the part that it is in, for the chosen one. */
  look?: { ink: string };
  /** What a screen reader says instead of the label, when the label alone is unclear. */
  accessibilityLabel?: string;
  testID?: string;
}

/** The height of an option in a sheet, in dp at a fit of 1, and its corner. */
const sheetHeight = 56;
const corner = 18;
/** The blue of the settings (WP-258). */
const blue = { ink: '#2b4a80' } as const;

/**
 * An option of a choice group (C23 of the UX specification): a row at least
 * 48 dp high with its label, and a check mark when it is chosen, so that the
 * choice never shows by its colour alone (WCAG 1.4.1). It lies white and
 * without a line on the background until it is chosen. An option with a
 * detail has a little more room above and below its two lines, as
 * new-learner-flow-v2.png draws it. Inside a Fit, it grows with the screen.
 * In a sheet, as in the settings (S24), nothing moves as the choice does.
 */
export function Choice({
  label,
  detail,
  role,
  checked,
  onPress,
  end,
  mark,
  inSheet = false,
  onSky = false,
  look = blue,
  accessibilityLabel,
  testID,
}: ChoiceProps) {
  const fit = useFit();
  const twoLines = detail !== undefined && detail !== '';
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel ?? (twoLines ? `${label}, ${detail}` : undefined)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        {
          gap: (inSheet ? spacing.s + spacing.xs : spacing.s) * fit,
          minHeight: (inSheet ? sheetHeight : minTouchSize) * fit,
          paddingHorizontal: spacing.m * fit,
          paddingVertical: (twoLines && !inSheet ? spacing.s + spacing.xs : spacing.s) * fit,
          borderRadius: corner * fit,
        },
        onSky && styles.onSky,
        checked && { borderColor: look.ink },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      {twoLines ? (
        <View style={styles.label}>
          <AppText variant="label">{label}</AppText>
          <AppText variant="muted">{detail}</AppText>
        </View>
      ) : (
        <AppText variant={inSheet ? 'label' : 'body'} style={styles.label}>
          {label}
        </AppText>
      )}
      {end}
      {checked ? (
        <Icon
          icon={Check}
          colour={look.ink}
          strokeWidth={2.4}
          testID={`${testID ?? role}-chosen`}
        />
      ) : (
        (mark ?? (inSheet ? <View style={{ width: iconSize * fit }} /> : null))
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colours.surface,
  },
  onSky: {
    boxShadow: skyShadow,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  label: {
    flex: 1,
  },
});
