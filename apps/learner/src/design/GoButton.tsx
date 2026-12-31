import ArrowRight from 'lucide-react-native/icons/arrow-right';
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
  feel?: Feel;
  onPress: () => void;
  testID: string;
}

/** The one way on of a page, as the green button of Home: round, soft and alone at the foot (WP-258). */
export function GoButton({
  label,
  on = false,
  disabled = false,
  feel,
  onPress,
  testID,
}: GoButtonProps) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      feel={feel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: goHeight * fit,
          borderRadius: (goHeight / 2) * fit,
          paddingHorizontal: (on ? 52 : 28) * fit,
          paddingVertical: 8 * fit,
        },
        disabled ? styles.waits : styles.goes,
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <AppText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.label, disabled ? styles.waiting : styles.going]}
      >
        {label}
      </AppText>
      {on ? (
        <View style={[styles.arrow, { end: 20 * fit }]}>
          <Icon
            icon={ArrowRight}
            directional
            colour={colours.onAccent}
            size={24}
            strokeWidth={2.2}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  goes: {
    backgroundColor: goGreen.middle,
    experimental_backgroundImage: `linear-gradient(180deg, ${goGreen.upper}, ${goGreen.lower})`,
    boxShadow: '0 14px 26px -10px rgba(16, 52, 78, 0.5)',
  },
  waits: { backgroundColor: 'rgba(30, 42, 59, 0.08)' },
  pressed: { transform: [{ scale: 0.975 }] },
  label: { fontSize: 18, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
  going: { color: colours.onAccent },
  waiting: { color: colours.mutedText },
  arrow: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
});
