import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { goGrounds, goHeight } from './GoButton';
import { Icon } from './Icon';
import { Pressable, type PressableProps } from './Pressable';
import { colours, fontSizes, minTouchSize, spacing } from './tokens';

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  /**
   * The main action of a screen is green, as on Home, and another one beside or
   * under it is white. A soft one stands beside the main action over a scene
   * of the simulator (S36).
   */
  variant?: 'primary' | 'white' | 'soft';
  /** An icon before the label, such as the lock of a locked function. */
  icon?: LucideIcon;
  /**
   * Whether it takes half of a row beside another button, as Föregående and
   * Nästa in an exam (S12, D-187). Its label is one line, as with `oneLine`.
   */
  half?: boolean;
  /**
   * Whether a label that is wider than the button gets smaller, and never
   * breaks, such as the name of a test area (D-200).
   */
  oneLine?: boolean;
  /** What the button leads to, on a smaller line under its label, such as the lesson that Läs lektionen opens. */
  detail?: string;
  /** How long that takes, beside the label of a button with a detail. */
  time?: string;
}

/**
 * A button with a text label in the interface language, as round and soft as
 * the GoButton of a page (WP-258). It tells screen readers when it is disabled.
 */
export function Button({
  label,
  variant = 'primary',
  icon,
  half = false,
  oneLine = half,
  detail,
  time,
  disabled = false,
  ...props
}: ButtonProps) {
  const fit = useFit();
  const primary = variant === 'primary';
  const colour = disabled ? colours.mutedText : primary ? colours.onAccent : colours.text;
  const ground = variant === 'soft' ? styles.soft : goGrounds[primary ? 'goes' : 'white'];
  const words = (
    <AppText
      variant="label"
      {...(oneLine ? { numberOfLines: 1, adjustsFontSizeToFit: true } : {})}
      style={[styles.label, half ? styles.halfLabel : styles.wholeLabel, { color: colour }]}
    >
      {label}
    </AppText>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        detail === undefined
          ? undefined
          : [label, detail, time].filter((said) => said !== undefined).join(', ')
      }
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        grownButton(fit),
        half && [
          styles.half,
          {
            minHeight: halfHeight * fit,
            borderRadius: (halfHeight / 2) * fit,
            paddingHorizontal: spacing.s * fit,
          },
        ],
        disabled ? goGrounds.waits : ground,
        pressed && goGrounds.pressed,
      ]}
      {...props}
    >
      {icon !== undefined && <Icon icon={icon} colour={colour} />}
      {detail === undefined ? (
        words
      ) : (
        <View style={styles.lines}>
          <View style={[styles.line, { gap: spacing.s * fit }]}>
            {words}
            {time === undefined ? null : (
              <AppText style={[styles.detail, { color: colour }]}>{time}</AppText>
            )}
          </View>
          <AppText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.label, styles.detail, { color: colour }]}
          >
            {detail}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

/** How high a button is that takes half of a row, in dp at a fit of 1. */
const halfHeight = 52;

/** The button's size, grown with the screen in a Fit (D-136). The sign-in's MainButton has the same. */
export function grownButton(fit: number) {
  return {
    minHeight: goHeight * fit,
    minWidth: minTouchSize * fit,
    gap: spacing.s * fit,
    borderRadius: (goHeight / 2) * fit,
    paddingHorizontal: spacing.l * fit,
    paddingVertical: spacing.s * fit,
  };
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  half: { flex: 1 },
  soft: { backgroundColor: '#eef2f7' },
  label: { flexShrink: 1, textAlign: 'center' },
  wholeLabel: { fontSize: 18, lineHeight: 24 },
  halfLabel: { fontSize: 17, lineHeight: 23 },
  lines: { flexShrink: 1, alignItems: 'center' },
  line: { flexDirection: 'row', alignItems: 'baseline' },
  detail: { fontSize: fontSizes.small, opacity: 0.88 },
});
