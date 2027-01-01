import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { fontSizes, partSizes } from '../design/tokens';

import { SettingsPage } from './SettingsPage';

/**
 * A page that the settings lead to, with something to read (S26) or to keep
 * (S51): their sky and their bar, and the content that goes away under it. The
 * privacy notice and the terms open from other pages too.
 */
export function ReadingPage({
  children,
  ...page
}: Omit<Parameters<typeof SettingsPage>[0], 'children'> & { children: ReactNode }) {
  return (
    <SettingsPage {...page}>
      {(room) => (
        <ScrollView
          showsVerticalScrollIndicator={false}
          scrollIndicatorInsets={{ top: room.paddingTop }}
          contentContainerStyle={room}
          testID={`${page.testID}-scroll`}
        >
          {children}
        </ScrollView>
      )}
    </SettingsPage>
  );
}

/** What a page to read is, before its text. */
export function ReadingIntro({ children }: { children: string }) {
  return (
    <AppText style={styles.intro} testID="reading-intro">
      {children}
    </AppText>
  );
}

/** The sections of a text in Swedish, in the type of a lesson (S40): each heading with its paragraphs. */
export function ReadingText({
  sections,
}: {
  sections: readonly { heading: string; paragraphs: readonly string[] }[];
}) {
  const fit = useFit();
  return sections.map(({ heading, paragraphs }, place) => (
    <View key={heading}>
      <ContentText
        language="sv"
        accessibilityRole="header"
        style={[styles.heading, { marginTop: (place === 0 ? 8 : 24) * fit }]}
      >
        {heading}
      </ContentText>
      {paragraphs.map((paragraph, index) => (
        <ContentText
          key={paragraph}
          language="sv"
          style={[styles.paragraph, { marginTop: (index === 0 ? 6 : 14) * fit }]}
        >
          {paragraph}
        </ContentText>
      ))}
    </View>
  ));
}

const styles = StyleSheet.create({
  intro: { fontSize: fontSizes.body, lineHeight: 24 },
  heading: { fontSize: fontSizes.question, lineHeight: 26, fontWeight: '600' },
  paragraph: { fontSize: partSizes.lesson },
});
