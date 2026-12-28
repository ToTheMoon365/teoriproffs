// The last drive on top of the page of the drives (EP-024): its round map with
// the places that it met, when it was and how far, and how much there is to
// practise. The whole card opens its page. Before the first drive the example,
// which nobody drove, stands there in the same way.
import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours, minTouchSize, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { HeroGround, heroShape } from '../../practice/HeroCard';
import type { Drive } from '../record/drives';

import { Globe } from './Globe';
import type { Result } from './results';

const look = partColours.drive;
const { good, gap } = meaningColours;
/** How much room the map wants with the pictures around it, in dp. On a narrow phone it becomes smaller. */
const wants = 321;

export function LastDrive({
  title,
  line,
  shape,
  result,
  reads,
  onPress,
  testID,
}: {
  title: string;
  line: string;
  shape: Drive['shape'];
  result: Result | undefined;
  /** The phone still reads the drive over the map. */
  reads: boolean;
  onPress: () => void;
  testID: string;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const scale = Math.min(1, (width / fit - 2 * (pageMargin + 16)) / wants);
  const count = result?.practise.length;
  const went =
    count === undefined
      ? undefined
      : count === 0
        ? t('driving.drives.well')
        : t('driving.verdict.practise', { count });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, line, went].filter(Boolean).join('. ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        heroShape(look, fit),
        {
          minHeight: minTouchSize * fit,
          borderRadius: 28 * fit,
          paddingTop: 50 * fit,
          paddingHorizontal: 16 * fit,
          paddingBottom: 14 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <HeroGround look={look} />
      <Globe shape={shape} result={result} scale={scale} />
      <AppText style={[styles.title, { marginTop: 30 * fit }]}>{title}</AppText>
      <AppText style={styles.line}>{line}</AppText>
      <View style={[styles.under, { minHeight: 34 * fit, marginTop: 12 * fit }]}>
        {went === undefined ? (
          reads ? (
            <AppText style={styles.line}>{t('driving.reads')}</AppText>
          ) : null
        ) : (
          <Animated.View
            entering={FadeIn.duration(260)}
            style={[
              styles.pill,
              {
                gap: 7 * fit,
                minHeight: 34 * fit,
                borderRadius: 17 * fit,
                paddingHorizontal: 15 * fit,
              },
            ]}
          >
            {count === 0 ? (
              <Icon icon={Check} colour={good.ink} size={17} strokeWidth={2.8} />
            ) : null}
            <AppText style={[styles.went, { color: count === 0 ? good.ink : gap.ink }]}>
              {went}
            </AppText>
          </Animated.View>
        )}
      </View>
      {result === undefined ? null : (
        <AppText style={[styles.credit, { marginTop: 8 * fit }]}>{result.credit}</AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    overflow: 'hidden',
  },
  pressed: {
    transform: [{ scale: 0.985 }],
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    textAlign: 'center',
  },
  line: {
    color: colours.mutedText,
    textAlign: 'center',
  },
  under: {
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
  },
  went: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  /** The licence of the open map wants to be named beside it. */
  credit: {
    color: '#4c5a6e',
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
});
