// The bar of every page of the road signs (S18, WP-258). It says where the
// learner is, in one name with one line under it beside the round button, and
// holds the tools of the page. No page has another title, so that its words
// stand at few places.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { BookBar } from '../../book/BookBar';
import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { partColours } from '../../home/parts';
import type { ShownText } from '../../i18n/contentText';
import { QuestionTop } from '../../practice/QuestionTop';

const look = partColours.signs;

interface SignsBarProps {
  kind?: 'back' | 'close';
  /** What screen readers call the round button, when that is not back or close. */
  label?: string;
  onPress: () => void;
  title: ShownText;
  line: string;
  tools?: ReactNode;
}

export function SignsBar({ kind = 'back', label, onPress, title, line, tools }: SignsBarProps) {
  const fit = useFit();
  // Another name comes in softly. The one that the page opens with is just there.
  const [now, setNow] = useState({ name: title.text, soft: false });
  if (now.name !== title.text) setNow({ name: title.text, soft: true });
  return (
    <BookBar kind={kind} label={label} scrolled={false} clear onPress={onPress}>
      <QuestionTop
        heading={
          <Animated.View
            key={title.text}
            entering={now.soft ? FadeIn.duration(260) : undefined}
            style={{ paddingStart: 2 * fit }}
            testID="signs-title"
          >
            <ContentText
              language={title.language}
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={styles.title}
              testID="round-title"
            >
              {title.text}
            </ContentText>
            <AppText numberOfLines={1} style={styles.line} testID="round-progress">
              {line}
            </AppText>
          </Animated.View>
        }
        tools={tools ?? <View />}
      />
    </BookBar>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 19, lineHeight: 24, fontWeight: '600', letterSpacing: -0.2 },
  line: { color: look.ink, fontSize: 13.5, lineHeight: 18 },
});
