// What stands under the sign in front on the road of Vägmärken (S18, WP-258):
// its name, what it means, and the way to the rest of it (SignSheet). The words
// of the next sign come as it comes forward, and the phone does that by itself.
import Info from 'lucide-react-native/icons/info';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet } from 'react-native';

import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { textIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import type { RowSign } from '../signFacts';

import { waysOf } from './standing';
import type { StageValues } from './useStage';

const look = partColours.signs;
/** The words come and go in the same way on every stage. */
const { words: showing } = waysOf(1);

/** About how many letters go on a line of a name and of a meaning, how high such a line is, and how high both are at most in their usual size, in dp. */
const lines = { name: [29, 30], meaning: [43, 24], most: 134 } as const;

interface SignWordsProps {
  item: RowSign;
  /** Its place in the row. */
  index: number;
  /** Whether it is the sign in front, whose words can be pressed. */
  inFront: boolean;
  values: StageValues;
  onMore: (item: RowSign) => void;
}

export const SignWords = memo(function SignWords({
  item,
  index,
  inFront,
  values: { at, words },
  onMore,
}: SignWordsProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const name = textIn(item.sign.name, language);
  const meaning = textIn(item.sign.meaning, language);
  const high = (text: string, [letters, line]: readonly [number, number]) =>
    Math.ceil(text.length / letters) * line;
  const small = high(name.text, lines.name) + high(meaning.text, lines.meaning) > lines.most;
  const far = Animated.subtract(index, at);
  return (
    <Animated.View
      pointerEvents={inFront ? 'box-none' : 'none'}
      accessibilityElementsHidden={!inFront}
      importantForAccessibility={inFront ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.words,
        {
          paddingHorizontal: pageMargin * fit,
          opacity: Animated.multiply(far.interpolate(showing), words),
        },
      ]}
      testID={inFront ? 'sign-words' : undefined}
    >
      <ContentText
        language={name.language}
        accessibilityRole="header"
        style={[styles.name, small && styles.smallName]}
        testID={inFront ? 'sign-name' : undefined}
      >
        {name.text}
      </ContentText>
      <ContentText
        language={meaning.language}
        style={[styles.meaning, small && styles.smallMeaning, { marginTop: 4 * fit }]}
      >
        {meaning.text}
      </ContentText>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          onMore(item);
        }}
        hitSlop={8 * fit}
        style={({ pressed }) => [
          styles.more,
          {
            minHeight: 32 * fit,
            borderRadius: 16 * fit,
            paddingHorizontal: 13 * fit,
            gap: 6 * fit,
            marginTop: 12 * fit,
          },
          pressed && styles.pressed,
        ]}
        testID={inFront ? 'sign-more' : undefined}
      >
        <Icon icon={Info} colour={look.ink} size={16} />
        <AppText style={styles.label}>{t('signs.stage.more')}</AppText>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  words: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  name: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  smallName: { fontSize: 19, lineHeight: 25 },
  meaning: { color: colours.mutedText, fontSize: 16.5, lineHeight: 24, textAlign: 'center' },
  smallMeaning: { fontSize: 15, lineHeight: 21 },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(107, 82, 16, 0.08)',
  },
  pressed: { backgroundColor: 'rgba(107, 82, 16, 0.18)' },
  label: { color: look.ink, fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
