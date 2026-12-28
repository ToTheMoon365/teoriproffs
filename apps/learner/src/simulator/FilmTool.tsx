// The way to the film that shows how one does an exercise (SWR-APP-476): a
// round button on the world of the exercise (C83), and a pill with words on the
// card of the next situation, where the learner sees it first.
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { RoundTool } from '../design/RoundTool';
import { colours, minTouchSize } from '../design/tokens';
import { partColours } from '../home/parts';

const { ink } = partColours.sim;

/** The sign of a film. It points to the right in every language, as on every player. */
function PlayMark({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Path
        d="M4.6 2.9v10.2c0 .7.8 1.1 1.4.8l7.9-5.1c.5-.4.5-1.2 0-1.6L6 2.1c-.6-.3-1.4.1-1.4.8Z"
        fill={ink}
      />
    </Svg>
  );
}

interface FilmToolProps {
  /** The name of the exercise. */
  name: string;
  /** Whether the words stand beside its sign. */
  words?: boolean;
  onPress: () => void;
  testID: string;
}

export function FilmTool({ name, words = false, onPress, testID }: FilmToolProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const label = t('simulator.page.filmSpoken', { exercise: name });
  if (!words) {
    return (
      <RoundTool label={label} overPicture onPress={onPress} testID={testID}>
        <PlayMark size={16 * fit} />
      </RoundTool>
    );
  }
  const high = 36 * fit;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={(minTouchSize * fit - high) / 2}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        { minHeight: high, borderRadius: high / 2, paddingHorizontal: 13 * fit, gap: 6 * fit },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <PlayMark size={13 * fit} />
      <AppText style={styles.words}>{t('simulator.page.film')}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.08), 0 4px 12px rgba(147, 64, 43, 0.14)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  words: {
    color: ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
