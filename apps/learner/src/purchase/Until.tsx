import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';

import { TooShortMark } from './Lasts';

/** How long all of it is open, in place of the choice, for a learner who has it (SWR-APP-312, SWR-APP-313). */
export function Until({
  says,
  line,
  short = false,
  testID,
}: {
  says: string;
  /** What more there is to say, such as where the receipt is. */
  line?: string | undefined;
  /** Whether it ends before the learner's test. */
  short?: boolean;
  testID: string;
}) {
  const fit = useFit();
  return (
    <View
      accessible
      accessibilityLabel={line === undefined ? says : `${says} ${line}`}
      style={[styles.until, { marginTop: 18 * fit, paddingHorizontal: pageMargin * fit }]}
      testID={testID}
    >
      {short ? <TooShortMark size={32 * fit} /> : <VerdictMark passed size={32} />}
      <AppText textBreakStrategy="balanced" style={[styles.says, { marginTop: 10 * fit }]}>
        {says}
      </AppText>
      {line === undefined ? null : (
        <AppText style={[styles.line, { marginTop: 4 * fit }]}>{line}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  until: { alignItems: 'center' },
  says: { fontSize: 20, lineHeight: 27, fontWeight: '600', textAlign: 'center' },
  line: { color: colours.mutedText, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
