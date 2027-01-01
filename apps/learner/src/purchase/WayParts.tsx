// The parts of the page of Hela vägen (S28, WP-258) under its bar: what
// scrolls, its title, the road to the test, and its rows.
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { pageMargin } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { settingsColours as look } from '../settings/settingsLook';
import { widest } from '../settings/SettingsPage';

import { RoadToTest } from './RoadToTest';
import { TestAtFlag } from './TestAtFlag';
import type { Followed } from './wayMotion';

/** What the page scrolls. When the page says something new, it goes back to its top, where that stands. */
export function WayScroll({
  says,
  still,
  paddingTop,
  paddingBottom,
  children,
}: {
  says: string;
  /** Whether the page stands still, as its road opens. */
  still: boolean;
  paddingTop: number;
  paddingBottom: number;
  children: ReactNode;
}) {
  const page = useRef<ScrollViewInstance>(null);
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    page.current?.scrollTo({ y: 0, animated: !reduceMotion });
  }, [says, reduceMotion]);
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      ref={page}
      scrollEnabled={!still}
      scrollIndicatorInsets={{ top: paddingTop }}
      contentContainerStyle={{ paddingTop, paddingBottom }}
      testID="purchase-scroll"
    >
      {children}
    </ScrollView>
  );
}

/** The title of the page on one line, such as "Kims väg till godkänt". */
export function WayTitle({ text, testID }: { text: string; testID: string }) {
  const fit = useFit();
  return (
    <AppText
      accessibilityRole="header"
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
      style={[styles.title, { paddingHorizontal: pageMargin * fit }]}
      testID={testID}
    >
      {text}
    </AppText>
  );
}

/** The road to the learner's test, across the whole page, with the day beside its flag. */
export function WayToTest({
  opening,
  share,
  testDay,
  onTestDay,
}: {
  opening: Followed;
  share: number;
  /** The test day when it lies ahead, or undefined. */
  testDay: string | undefined;
  onTestDay: () => void;
}) {
  const { width } = useSafeAreaFrame();
  const { direction } = useLanguage();
  const fit = useFit();
  return (
    <RoadToTest
      width={width}
      fit={fit}
      mirrored={direction === 'rtl'}
      opening={opening}
      share={share}
      atFlag={<TestAtFlag testDay={testDay} onPress={onTestDay} />}
    />
  );
}

/** The rows at the end of the page, as wide as those of the settings. */
export function WayFoot({ children }: { children: ReactNode }) {
  const { width } = useSafeAreaFrame();
  const fit = useFit();
  return (
    <View
      style={{
        marginTop: 10 * fit,
        paddingHorizontal: Math.max(pageMargin * fit, (width - widest * fit) / 2),
      }}
    >
      {children}
    </View>
  );
}

/** When the app will take a purchase, as long as nothing does (SWR-APP-309). */
export function Soon() {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <AppText
      style={[styles.soon, { marginTop: 10 * fit, paddingHorizontal: pageMargin * fit }]}
      testID="offer-soon"
    >
      {t('purchase.soon')}
    </AppText>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 25, lineHeight: 32, fontWeight: '600', textAlign: 'center' },
  soon: { color: look.ink, fontSize: 15, lineHeight: 21, fontWeight: '600', textAlign: 'center' },
});
