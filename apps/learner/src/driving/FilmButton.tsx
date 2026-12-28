// The way from the car to the simulator (EP-024): a round button or a pill
// that opens the film of a moment, in the blue of Övningskörning.
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize } from '../design/tokens';
import { partColours } from '../home/parts';
import { filmParams } from '../simulator/roundScope';

import { exercises, type MomentId } from './stages';

const { ink, tint } = partColours.drive;

export function FilmButton({ moment, words = false }: { moment: MomentId; words?: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const exercise = exercises[moment];
  if (exercise === undefined) return null;
  const high = 36 * fit;
  const mark = (words ? 13 : 14) * fit;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('driving.film.spoken', { moment: t(`driving.moments.${moment}`) })}
      hitSlop={(minTouchSize * fit - high) / 2}
      onPress={() => {
        router.push({
          pathname: '/simulator/practice',
          params: filmParams({ kind: 'exercise', exercise }),
        });
      }}
      style={({ pressed }) => [
        styles.film,
        { minHeight: high, minWidth: high, borderRadius: high / 2, gap: 6 * fit },
        words ? [styles.pill, { paddingHorizontal: 13 * fit }] : styles.round,
        pressed && styles.pressed,
      ]}
      testID={`film-${moment}`}
    >
      <Svg width={mark} height={mark} viewBox="0 0 16 16">
        <Path
          d="M4.6 2.9v10.2c0 .7.8 1.1 1.4.8l7.9-5.1c.5-.4.5-1.2 0-1.6L6 2.1c-.6-.3-1.4.1-1.4.8Z"
          fill={ink}
        />
      </Svg>
      {words ? <AppText style={styles.words}>{t('driving.film.watch')}</AppText> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  film: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.08), 0 4px 12px rgba(36, 80, 127, 0.14)',
  },
  round: {
    backgroundColor: tint,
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
