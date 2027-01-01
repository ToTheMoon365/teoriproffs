// The bar of a page behind a sign on Home (WP-258). It says where the learner
// is, in one name with one line under it beside the round button, and holds
// the tools of the page. No page has another title, so that its words stand at
// few places.
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { BookBar } from '../book/BookBar';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import type { PartColours } from '../home/parts';
import type { ShownText } from '../i18n/contentText';
import { QuestionTop } from '../practice/QuestionTop';

import { move, native, soft as easeOut } from './motion';

/** In ms: another name comes in. */
const comesIn = 260;

interface PageBarProps {
  kind?: 'back' | 'close';
  /** What screen readers call the round button, when that is not back or close. */
  label?: string;
  onPress: () => void;
  title: ShownText;
  line: string;
  tools?: ReactNode;
  look: PartColours;
  /** Whether only the buttons stand there, as over a picture that takes the whole screen. */
  bare?: boolean;
  /** The start of the test IDs of the name and of the line. */
  testID: string;
}

export function PageBar({
  kind = 'back',
  label,
  onPress,
  title,
  line,
  tools,
  look,
  bare = false,
  testID,
}: PageBarProps) {
  // Another name comes in softly. The one that the page opens with is just there.
  const [now, setNow] = useState({ name: title.text, soft: false });
  if (now.name !== title.text) setNow({ name: title.text, soft: true });
  return (
    <BookBar kind={kind} label={label} scrolled={false} clear onPress={onPress}>
      <QuestionTop
        heading={
          bare ? null : (
            <Heading key={title.text} soft={now.soft}>
              <ContentText
                language={title.language}
                accessibilityRole="header"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={styles.title}
                testID={`${testID}-title`}
              >
                {title.text}
              </ContentText>
              <AppText
                numberOfLines={1}
                style={[styles.line, { color: look.ink }]}
                testID={`${testID}-line`}
              >
                {line}
              </AppText>
            </Heading>
          )
        }
        tools={tools ?? <View />}
      />
    </BookBar>
  );
}

/** The name with its line, which comes in softly in the place of another. */
function Heading({ soft, children }: { soft: boolean; children: ReactNode }) {
  const fit = useFit();
  const still = useReducedMotion();
  const [shown] = useState(() => native(soft && !still ? 0 : 1));
  useEffect(() => {
    move(shown, 1, comesIn, easeOut).start();
  }, [shown]);
  return (
    <Animated.View style={{ paddingStart: 2 * fit, opacity: shown }}>{children}</Animated.View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 19, lineHeight: 24, fontWeight: '600', letterSpacing: -0.2 },
  line: { fontSize: 13.5, lineHeight: 18 },
});
