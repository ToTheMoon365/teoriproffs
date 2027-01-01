import { StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { minTouchSize } from '../design/tokens';

export interface Quiet {
  label: string;
  onPress: () => void;
  testID: string;
  /** Whether it only keeps its room, until it has something to do. */
  waits?: boolean;
}

/** The one quiet way under the button of a page, such as another round (WP-258). */
export function QuietWay({
  label,
  onPress,
  testID,
  waits = false,
  look,
}: Quiet & { look: { ink: string } }) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={waits}
      accessibilityElementsHidden={waits}
      importantForAccessibility={waits ? 'no-hide-descendants' : 'auto'}
      onPress={onPress}
      style={({ pressed }) => [
        styles.quiet,
        { minHeight: minTouchSize * fit, paddingHorizontal: 24 * fit },
        pressed && styles.pressed,
        waits && styles.waits,
      ]}
      testID={testID}
    >
      <AppText style={[styles.label, { color: look.ink }]}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  quiet: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.5 },
  waits: { opacity: 0 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
});
