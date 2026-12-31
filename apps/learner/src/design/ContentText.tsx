import { StyleSheet, Text, type TextProps } from 'react-native';

import { directionOf, type Language } from '../i18n/languages';

import { textStyle } from './AppText';
import { useFit } from './fit';
import { keptTogether } from './lineBreaks';
import { colours, fontFamily, fontSizes } from './tokens';

interface ContentTextProps extends TextProps {
  /** The language that the text is written in. */
  language: Language;
}

/**
 * A text in a given language, which may differ from the interface language,
 * such as a question that the learner has switched to another language.
 * Arabic text is laid out and written from right to left, so that it is
 * right-aligned also when the interface reads from left to right
 * (SWR-APP-061), and it gets the taller lines of Arabic. Screen readers on
 * iOS read it with a voice for its language. A number stays on the line of
 * what it counts.
 */
export function ContentText({ language, style, children, ...props }: ContentTextProps) {
  const direction = directionOf(language);
  const fit = useFit();
  const words = typeof children === 'string' ? children : undefined;
  return (
    <Text
      accessibilityLanguage={language}
      // A screen reader reads "km/h" as it was written, without the joiner in it.
      accessibilityLabel={words?.includes('km/h') === true ? words : undefined}
      style={textStyle([styles.text, { direction }, style], direction, fit)}
      {...props}
    >
      {words === undefined ? children : keptTogether(words)}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    color: colours.text,
    fontFamily,
    fontSize: fontSizes.body,
  },
});
