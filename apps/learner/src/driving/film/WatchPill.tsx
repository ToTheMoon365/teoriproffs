// The way from the page of a drive into its film (EP-024). The film of the whole
// drive opens from its map, and that of one place from the sheet of the place.
import type { Notice } from '@teoriproffs/simulator/route';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { overPictureShadow } from '../../design/RoundTool';
import { colours, minTouchSize } from '../../design/tokens';
import { partColours } from '../../home/parts';
import type { Round } from '../route/round';

import { hands } from './hands';

const look = partColours.drive;

/** Opens the film of the drive, or of one thing to practise on it. */
export function useWatch(round: Round): (notice?: Notice) => void {
  const router = useRouter();
  return (notice) => {
    hands(round, notice);
    router.push('/driving/film');
  };
}

export function WatchPill({ round }: { round: Round }) {
  const { t } = useTranslation();
  const watch = useWatch(round);
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        watch();
      }}
      hitSlop={((minTouchSize - 40) / 2) * fit}
      style={({ pressed }) => [
        styles.pill,
        {
          bottom: 12 * fit,
          start: 12 * fit,
          height: 40 * fit,
          borderRadius: 20 * fit,
          paddingStart: 14 * fit,
          paddingEnd: 16 * fit,
          gap: 8 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID="watch-drive"
    >
      <Svg width={13 * fit} height={14 * fit} viewBox="0 0 13 14">
        <Path
          d="M2 1.8v10.4L11.4 7z"
          fill="#ffffff"
          stroke="#ffffff"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
      <AppText style={styles.words}>{t('driving.scene.open')}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: look.ink,
    boxShadow: overPictureShadow,
  },
  pressed: {
    opacity: 0.86,
  },
  words: {
    color: colours.surface,
    fontWeight: '700',
  },
});
