import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { softWhite } from '../part/SoftRow';

import { settingsColours as look } from './settingsLook';

/** From the side of a group to its icons, and from there to its names, in dp at a fit of 1. */
export const inGroup = { side: 16, icon: 22, gap: 14 } as const;

/**
 * Rows that belong together (WP-258): their name over one soft white ground,
 * through which the page shows, and a thin line between each two.
 */
export function Group({
  title,
  children,
  testID,
}: {
  title?: string;
  children: ReactNode;
  testID?: string;
}) {
  const fit = useFit();
  const line = {
    height: fit,
    marginStart: (inGroup.side + inGroup.icon + inGroup.gap) * fit,
  };
  return (
    <View style={{ marginTop: (title === undefined ? 14 : 24) * fit }} testID={testID}>
      {title === undefined ? null : (
        <AppText
          accessibilityRole="header"
          style={[styles.title, { marginStart: 6 * fit, marginBottom: 8 * fit }]}
        >
          {title}
        </AppText>
      )}
      <View style={[styles.rows, { borderRadius: 22 * fit, paddingVertical: 3 * fit }]}>
        {Children.map(Children.toArray(children), (row, index) => (
          <>
            {index === 0 ? null : <View style={[styles.line, line]} />}
            {row}
          </>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: look.ink, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  rows: { backgroundColor: softWhite },
  line: { backgroundColor: 'rgba(43, 74, 128, 0.1)' },
});
