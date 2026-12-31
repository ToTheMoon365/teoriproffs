import ChevronRight from 'lucide-react-native/icons/chevron-right';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import type { PartColours } from '../home/parts';
import type { ShownText } from '../i18n/contentText';

/** The white of what can be pressed on the ground of a part, through which that ground shows. */
export const softWhite = 'rgba(255, 255, 255, 0.62)';

interface SoftRowProps {
  look: PartColours;
  /** What stands before the words, such as a sign. */
  art?: ReactNode;
  /** The words: a text of the app, or one of the content in its language. */
  title: string | ShownText;
  line?: string;
  /** The colour of the line, where it has a meaning. */
  ink?: string;
  /** What stands at the end instead of the arrow, such as the mark of a sign. */
  end?: ReactNode;
  /** Whether it is all white, as on the paper of a sheet. */
  white?: boolean;
  /** How high it is, in dp at a fit of 1, when its page must know. */
  height?: number;
  /** What screen readers hear, when it is more than the words. */
  spoken?: string;
  /** Opens what it leads to, or undefined when there is nothing to open now. */
  onPress: (() => void) | undefined;
  testID: string;
}

/** A row that leads on from a page behind a sign on Home (WP-258): soft white on the ground of its part. */
export function SoftRow({
  look,
  art,
  title,
  line,
  ink = look.ink,
  end,
  white = false,
  height,
  spoken,
  onPress,
  testID,
}: SoftRowProps) {
  const fit = useFit();
  const words = typeof title === 'string' ? { text: title, language: undefined } : title;
  return (
    <Pressable
      accessibilityRole={onPress === undefined ? undefined : 'button'}
      disabled={onPress === undefined}
      accessibilityLabel={spoken ?? (line === undefined ? words.text : `${words.text}, ${line}`)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        white && styles.white,
        {
          borderRadius: 22 * fit,
          gap: 12 * fit,
          paddingHorizontal: 16 * fit,
          paddingVertical: 9 * fit,
        },
        height === undefined ? { minHeight: 64 * fit } : { height: height * fit },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      {art}
      <View style={styles.words}>
        {words.language === undefined ? (
          <AppText style={styles.title}>{words.text}</AppText>
        ) : (
          <ContentText language={words.language} style={styles.title}>
            {words.text}
          </ContentText>
        )}
        {line === undefined ? null : (
          <AppText style={[styles.line, { color: ink }]}>{line}</AppText>
        )}
      </View>
      {onPress === undefined ? null : end === undefined ? (
        <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
      ) : (
        end
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: softWhite },
  white: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.04), 0 6px 16px rgba(30, 42, 59, 0.05)',
  },
  pressed: { backgroundColor: colours.surface, transform: [{ scale: 0.98 }] },
  words: { flex: 1, minWidth: 0 },
  title: { fontSize: 15.5, lineHeight: 20, fontWeight: '600' },
  line: { fontSize: 13.5, lineHeight: 18 },
});
