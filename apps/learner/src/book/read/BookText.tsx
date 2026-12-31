// A text on a page of the book, in the type of its place there (D-242).
import { StyleSheet, type TextProps } from 'react-native';

import { ContentText } from '../../design/ContentText';
import { fontFamily } from '../../design/tokens';
import type { ShownText } from '../../i18n/contentText';

import { titled, type } from './bookType';

const balanced = { textBreakStrategy: 'balanced', lineBreakStrategyIOS: 'push-out' } as const;

export function BookText({
  as,
  text,
  colour,
  style,
  ...props
}: Omit<TextProps, 'children'> & {
  as: keyof typeof type;
  text: ShownText;
  colour: string;
}) {
  return (
    <ContentText
      language={text.language}
      // No title leaves a word alone on its last line.
      {...(as in titled && balanced)}
      // Literata has no Arabic letters, so Arabic titles are in the app's own typeface.
      style={[type[as], text.language === 'ar' && styles.arabic, { color: colour }, style]}
      {...props}
    >
      {text.text}
    </ContentText>
  );
}

const styles = StyleSheet.create({
  arabic: {
    fontFamily,
    letterSpacing: 0,
  },
});
