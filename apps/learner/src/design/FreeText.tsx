import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';

import { AppText } from './AppText';
import { useFit } from './fit';
import { colours, fontFamily, fontSizes } from './tokens';

interface FreeTextProps {
  /** What the learner may write, which stands in the field until they do. */
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  maxLength: number;
  /** The count of the characters, such as "12 av 500 tecken", in the interface language. */
  counter: string;
  testID: string;
}

/** The line round the field while the learner writes. */
const writing = '#2b4a80';

/**
 * A field for the learner's own words (C24 of the UX specification): white and
 * soft as the options over it, with its label inside it, and the count of the
 * characters against the limit once something is written.
 */
export function FreeText({
  label,
  value,
  onChangeText,
  maxLength,
  counter,
  testID,
}: FreeTextProps) {
  const fit = useFit();
  const { direction } = useLanguage();
  const [focused, setFocused] = useState(false);
  return (
    <View>
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={colours.mutedText}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        maxLength={maxLength}
        multiline
        style={[
          styles.input,
          {
            minHeight: 84 * fit,
            borderRadius: 18 * fit,
            paddingHorizontal: 16 * fit,
            paddingVertical: 13 * fit,
            fontSize: fontSizes.body * fit,
            writingDirection: direction,
            textAlign: direction === 'rtl' ? 'right' : 'left',
          },
          focused && styles.focused,
        ]}
        testID={testID}
      />
      {value === '' ? null : (
        <AppText
          variant="muted"
          style={[styles.count, { marginTop: 6 * fit }]}
          testID={`${testID}-characters`}
        >
          {counter}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colours.surface,
    fontFamily,
    color: colours.text,
    textAlignVertical: 'top',
  },
  focused: { borderColor: writing },
  count: { textAlign: 'right' },
});
