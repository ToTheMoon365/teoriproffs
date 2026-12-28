// The way from the page of a drive into its film (EP-024). It lies on the
// picture that it is about: the map of the whole drive, or one place.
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

export function WatchPill({
  round,
  notice,
  onOpen,
}: {
  round: Round;
  /** The place that the film shows, or nothing for all of the drive. */
  notice?: Notice;
  onOpen?: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        hands(round, notice);
        onOpen?.();
        router.push('/driving/film');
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
      testID={notice === undefined ? 'watch-drive' : 'watch-place'}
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
      <AppText style={styles.words}>
        {t(notice === undefined ? 'driving.scene.open' : 'driving.scene.watch')}
      </AppText>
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
