import type { ReactNode } from 'react';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { fullLines } from '../../design/lineBreaks';
import { colours, pageMargin } from '../../design/tokens';
import type { Shown } from '../../part/motion';

import { GoodToKnow, type Known } from './GoodToKnow';
import type { WatchLayout } from './watchLayout';

interface WatchWordsProps {
  layout: WatchLayout;
  name: string;
  /** What stands before the name, such as the check of an exam that the learner passed. */
  mark?: ReactNode;
  line: string;
  /** What the learner needs to know besides, in smaller words. */
  more?: string | undefined;
  /** What is good to know, each with its small thing. */
  known?: readonly Known[];
  /** What screen readers hear in place of the name, with what the dial says. */
  spoken?: string;
  shown: Shown;
  testID: string;
}

/** What stands under the stopwatch of Prov (S33, S11, S14, WP-258): one name, one line about it, and what is good to know. */
export function WatchWords({
  layout,
  name,
  mark,
  line,
  more,
  known,
  spoken,
  shown,
  testID,
}: WatchWordsProps) {
  const fit = useFit();
  return (
    <Animated.View
      style={[styles.words, { top: layout.words, height: layout.room, opacity: shown }]}
      testID={testID}
    >
      <ScrollView
        alwaysBounceVertical={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.middle, { paddingHorizontal: pageMargin * fit }]}
      >
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={spoken ?? name}
          style={[styles.name, { gap: 9 * fit }]}
        >
          {mark}
          <AppText
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={styles.title}
            testID={`${testID}-name`}
          >
            {name}
          </AppText>
        </View>
        <AppText
          {...fullLines}
          style={[styles.line, { marginTop: 4 * fit }]}
          testID={`${testID}-line`}
        >
          {line}
        </AppText>
        {more === undefined ? null : (
          <AppText
            {...fullLines}
            style={[styles.more, { marginTop: 10 * fit }]}
            testID={`${testID}-more`}
          >
            {more}
          </AppText>
        )}
        {known === undefined ? null : (
          <View style={[styles.known, { marginTop: 20 * fit }]}>
            <GoodToKnow known={known} />
          </View>
        )}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  words: { position: 'absolute', start: 0, end: 0 },
  middle: { alignItems: 'center' },
  known: { alignSelf: 'stretch' },
  name: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  title: {
    flexShrink: 1,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  line: { color: colours.mutedText, fontSize: 16.5, lineHeight: 24, textAlign: 'center' },
  more: { color: colours.mutedText, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
