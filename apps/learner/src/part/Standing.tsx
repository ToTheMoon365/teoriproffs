// Where the learner stands, under the title of a part's page (PartPage): a
// figure over a bar, or what to do before there is anything to count.
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, meaningColours, spacing } from '../design/tokens';

interface StandingProps {
  done: number;
  total: number;
  /** What the figure is of, such as av 60 moment. */
  of: string;
  /** What screen readers hear for the figure and the bar. */
  spoken: string;
  /** The ink of the part. */
  ink: string;
  /** Whether the figure is smaller, over a page that shows more in its head, such as the road signs. */
  small?: boolean;
  testID: string;
}

/** How much the learner can, as a figure and as a bar that is full when they can it all (SWR-APP-240). */
export function Standing({ done, total, of, spoken, ink, small = false, testID }: StandingProps) {
  const fit = useFit();
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={{ marginTop: (small ? spacing.s : spacing.m) * fit }}
      testID={testID}
    >
      <View style={[styles.row, { gap: spacing.s * fit }]}>
        <AppText
          style={[styles.figure, small && styles.small, done >= total && styles.whole]}
          testID={`${testID}-figure`}
        >
          {String(done)}
        </AppText>
        <AppText style={[styles.of, { color: ink }]}>{of}</AppText>
      </View>
      <View style={{ marginTop: (small ? 6 : 10) * fit }}>
        <Bar share={total === 0 ? 0 : done / total} testID={`${testID}-bar`} />
      </View>
    </View>
  );
}

/** Green on a white track. */
function Bar({ share, testID }: { share: number; testID: string }) {
  const fit = useFit();
  const percent = Math.round(Math.min(1, Math.max(0, share)) * 100);
  return (
    <View style={[styles.track, { height: 10 * fit, borderRadius: 6 * fit }]}>
      <View
        style={[styles.done, { width: `${String(percent)}%`, borderRadius: 6 * fit }]}
        testID={testID}
      />
    </View>
  );
}

/** Before there is anything to count: what the part holds, and what to do. */
export function Beginning({ text, ink }: { text: string; ink: string }) {
  const fit = useFit();
  return <AppText style={{ marginTop: spacing.m * fit, color: ink }}>{text}</AppText>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline' },
  figure: { fontSize: 50, lineHeight: 56, fontWeight: '600', letterSpacing: -1.6 },
  small: { fontSize: 34, lineHeight: 40, letterSpacing: -1 },
  whole: { color: meaningColours.good.ink },
  of: { fontSize: 17, lineHeight: 24 },
  track: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
    boxShadow: 'inset 0 1px 2px rgba(30, 42, 59, 0.08)',
  },
  done: { height: '100%', backgroundColor: meaningColours.good.mark },
});
