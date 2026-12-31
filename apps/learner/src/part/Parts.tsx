import { StyleSheet, View } from 'react-native';

import { useFit } from '../design/fit';
import { pageMargin, spacing } from '../design/tokens';
import type { PartColours } from '../home/parts';

interface PartsProps {
  /** Which question it is, counted from 1, and how many there are. */
  number: number;
  size: number;
  look: PartColours;
  /** Whether the page has scrolled under it, which a line under it says. */
  line: boolean;
  testID: string;
}

/** The most questions that have a part each. A longer round has one line that fills. */
const mostParts = 16;

/** How far a round or a session has come, under its bar: small parts, one for each question, which fill as it goes on (WP-258). */
export function Parts({ number, size, look, line, testID }: PartsProps) {
  const fit = useFit();
  const part = { height: 6 * fit, borderRadius: 3 * fit };
  const rest = `${look.ink}29`;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.parts,
        line && [styles.line, { borderBottomColor: `${look.ink}33` }],
        {
          gap: 6 * fit,
          paddingHorizontal: pageMargin * fit,
          paddingTop: spacing.xs * fit,
          paddingBottom: spacing.s * fit,
        },
      ]}
      testID={testID}
    >
      {size > mostParts ? (
        <View style={[styles.part, part, { backgroundColor: rest }]}>
          <View
            style={[
              part,
              {
                minWidth: 6 * fit,
                width: `${String((100 * number) / size)}%`,
                backgroundColor: look.line,
              },
            ]}
          />
        </View>
      ) : (
        Array.from({ length: size }, (_, place) => (
          <View
            key={place}
            style={[styles.part, part, { backgroundColor: place < number ? look.line : rest }]}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  parts: { flexDirection: 'row' },
  part: { flex: 1 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth },
});
