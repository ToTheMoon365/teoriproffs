import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';

interface BarPillProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  testID: string;
}

/** The way from the bar of a page to everything that the page holds, with its name, so that nobody has to look for it (WP-258). */
export function BarPill({ icon, label, onPress, testID }: BarPillProps) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={6 * fit}
      style={({ pressed }) => [
        styles.pill,
        {
          height: 40 * fit,
          borderRadius: 20 * fit,
          paddingStart: 13 * fit,
          paddingEnd: 16 * fit,
          gap: 8 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <Icon icon={icon} colour={colours.text} size={17} />
      <AppText style={styles.label}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 4px 12px rgba(30, 42, 59, 0.06)',
  },
  pressed: { backgroundColor: colours.pressed },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
});
