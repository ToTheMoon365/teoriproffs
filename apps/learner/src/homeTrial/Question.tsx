// The headline of a new Home and the line under it (WP-257).
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';

import { inks } from './newHome';

/** How far the headline stands under the phone's own bar, in dp at a fit of 1. */
const questionTop = 73;

export function Question({ title, line, testID }: { title: string; line: string; testID: string }) {
  const fit = useFit();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        position: 'absolute',
        top: insets.top + questionTop * fit,
        left: 24 * fit,
        right: 20 * fit,
        gap: 6 * fit,
      }}
      pointerEvents="none"
      testID={testID}
    >
      <AppText accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      <AppText style={styles.line}>{line}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    color: inks.title,
    // Every headline of the trial keeps to one line of an iPhone 15 at this size.
    fontSize: 36,
    lineHeight: 45,
    fontWeight: '600',
    letterSpacing: -1,
  },
  line: {
    color: inks.line,
    fontSize: 16,
    lineHeight: 24,
  },
});
