import { StyleSheet, View } from 'react-native';

import { spokenTally, type StateCount } from '../../book/StateMarks';
import { StateSymbol } from '../../book/StateSymbol';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';

/** How high the line is, in dp at a fit of 1. */
export const tallyHeight = 32;

/** How many of the signs on a poster are in each state, each with the mark that those signs have there (SWR-APP-280). */
export function Tally({
  counts,
  spoken = spokenTally(counts),
  testID,
}: {
  counts: readonly StateCount[];
  spoken?: string;
  testID: string;
}) {
  const fit = useFit();
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={[styles.row, { gap: 16 * fit, minHeight: tallyHeight * fit }]}
      testID={testID}
    >
      {counts.map(({ state, symbol, count, word }) => (
        <View key={state} style={[styles.row, { gap: 6 * fit }]}>
          <StateSymbol state={symbol} size={15} />
          <AppText style={styles.count}>
            <AppText style={styles.number}>{count}</AppText> {word}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  count: { fontSize: 14, lineHeight: 20 },
  number: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
