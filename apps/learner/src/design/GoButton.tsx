import ArrowRight from 'lucide-react-native/icons/arrow-right';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Icon } from './Icon';
import { Pressable, type Feel } from './Pressable';
import { colours } from './tokens';

/** The green of the one thing to do now, from the upper edge of its button to the lower. White reads on it at 4.5 to 1. */
export const goGreen = { upper: '#06886c', middle: '#038065', lower: '#00775d' } as const;

/** How high the button is, in dp at a fit of 1. */
export const goHeight = 60;

interface GoButtonProps {
  label: string;
  /** Whether it leads on to something, such as practice, which its arrow says. */
  on?: boolean;
  /** Whether it waits, as Svara does until the learner has chosen. */
  disabled?: boolean;
  /** Whether it is white, as a way on that leaves something undone, such as Hoppa över. */
  white?: boolean;
  feel?: Feel;
  /** What lies on its end where its words begin, round its middle, such as the steering wheel of a drive. */
  thing?: ReactNode;
  onPress: () => void;
  /** A finger holds it, or has let it go. */
  onHold?: ((held: boolean) => void) | undefined;
  testID?: string | undefined;
}

/** The one way on of a page, as the green button of Home: round, soft and alone at the foot (WP-258). */
export function GoButton({
  label,
  on = false,
  disabled = false,
  white = false,
  feel,
  thing,
  onPress,
  onHold,
  testID,
}: GoButtonProps) {
  const fit = useFit();
  const ink = disabled ? styles.waiting : white ? styles.calm : styles.going;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      feel={feel}
      onPress={onPress}
      onPressIn={() => onHold?.(true)}
      onPressOut={() => onHold?.(false)}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: goHeight * fit,
          borderRadius: (goHeight / 2) * fit,
          paddingHorizontal: (thing !== undefined ? 74 : on ? 52 : 28) * fit,
          paddingVertical: 8 * fit,
        },
        disabled ? goGrounds.waits : white ? goGrounds.white : goGrounds.goes,
        pressed && goGrounds.pressed,
      ]}
      testID={testID}
    >
      <AppText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.label, ink]}
      >
        {label}
      </AppText>
      {thing === undefined ? null : (
        <View pointerEvents="none" style={[styles.thing, { start: (goHeight / 2) * fit }]}>
          {thing}
        </View>
      )}
      {on ? (
        <View style={[styles.arrow, { end: 20 * fit }]}>
          <Icon
            icon={ArrowRight}
            directional
            colour={white ? colours.text : colours.onAccent}
            size={24}
            strokeWidth={2.2}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

/** The grounds of every button in the app: the green one, a white one beside or in place of it, and one that waits. */
export const goGrounds = StyleSheet.create({
  goes: {
    backgroundColor: goGreen.middle,
    experimental_backgroundImage: `linear-gradient(180deg, ${goGreen.upper}, ${goGreen.lower})`,
    boxShadow: '0 14px 26px -10px rgba(16, 52, 78, 0.5)',
  },
  white: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 12px 22px -12px rgba(16, 52, 78, 0.34)',
  },
  waits: { backgroundColor: 'rgba(30, 42, 59, 0.08)' },
  pressed: { transform: [{ scale: 0.975 }] },
});

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 18, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
  going: { color: colours.onAccent },
  waiting: { color: colours.mutedText },
  calm: { color: colours.text },
  arrow: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  // A point in the middle of its round end.
  thing: { position: 'absolute', top: '50%', width: 0, height: 0 },
});
