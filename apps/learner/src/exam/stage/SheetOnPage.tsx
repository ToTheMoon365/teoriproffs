import type { ComponentProps, ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useFit } from '../../design/fit';
import { pageMargin } from '../../design/tokens';
import { AnswerSheet } from '../AnswerSheet';

/** The room round the answer sheet for its shadow, in dp at a fit of 1. */
const air = 26;

interface SheetOnPageProps extends ComponentProps<typeof AnswerSheet> {
  /** Tells whether the sheet has scrolled under the bar. */
  onScrolled: (scrolled: boolean) => void;
  /** What stands under the sheet. */
  children?: ReactNode;
}

/** The answer sheet of an exam on its page (C18, WP-258), during the exam and once it is corrected. */
export function SheetOnPage({ onScrolled, children, ...sheet }: SheetOnPageProps) {
  const fit = useFit();
  return (
    <ScrollView
      onScroll={({ nativeEvent }) => {
        onScrolled(nativeEvent.contentOffset.y > 0);
      }}
      scrollEventThrottle={32}
      overScrollMode="never"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: pageMargin * fit, paddingBottom: 18 * fit }}
    >
      {/* The phone keeps one picture of the sheet with its shadow, and moves that. */}
      <View
        renderToHardwareTextureAndroid
        style={[styles.sheet, { margin: -air * fit, padding: air * fit }]}
      >
        <AnswerSheet {...sheet} />
      </View>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheet: { alignSelf: 'stretch' },
});
