// A drive in the list of all drives (EP-024): its way as a small picture, when
// it was and how far, and in short how it went, with the signs of what there is
// to practise.
import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours } from '../../design/tokens';
import { RowGround } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';
import type { Drive } from '../record/drives';

import { useDriveWords } from './driveName';
import type { Result } from './results';
import { pictureOf } from './signs';
import { SmallRoute } from './SmallRoute';

const { good, gap } = meaningColours;
/** So many signs of what there is to practise stand on a row at most. */
const most = 3;
/** How far from the side of its card the text of a row begins, in dp. */
export const driveText = 86;

export function DriveRow({
  drive,
  result,
  onPress,
}: {
  drive: Drive;
  /** What the app found on it, or nothing while the phone reads it and outside the maps. */
  result: Result | undefined;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { timeOf, sizeOf, nameOf } = useDriveWords();
  const size = sizeOf(drive.metres, drive.lasted);
  const line = drive.name === undefined ? size : `${timeOf(drive.id)} · ${size}`;
  const signs = result?.practise ?? [];
  const went =
    result === undefined
      ? undefined
      : signs.length === 0
        ? t('driving.drives.well')
        : t('driving.verdict.practise', { count: signs.length });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[nameOf(drive), line, went].filter(Boolean).join('. ')}
      onPress={onPress}
      style={[
        styles.row,
        {
          minHeight: 88 * fit,
          gap: 14 * fit,
          paddingStart: 14 * fit,
          paddingEnd: 12 * fit,
          paddingVertical: 12 * fit,
        },
      ]}
      testID={`drive-${String(drive.id)}`}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          <SmallRoute shape={drive.shape} />
          <View style={styles.grows}>
            <AppText style={styles.name}>{nameOf(drive)}</AppText>
            <AppText style={styles.line}>{line}</AppText>
            {went === undefined ? null : (
              <View style={[styles.row, { gap: 6 * fit, marginTop: 5 * fit }]}>
                {signs.length === 0 ? (
                  <View
                    style={[
                      styles.check,
                      { width: 20 * fit, height: 20 * fit, borderRadius: 10 * fit },
                    ]}
                  >
                    <Icon icon={Check} colour={good.ink} size={12} strokeWidth={3.2} />
                  </View>
                ) : (
                  signs
                    .slice(0, most)
                    .map((picture, i) => (
                      <SvgXml key={i} xml={pictureOf(picture)} width={20 * fit} height={20 * fit} />
                    ))
                )}
                <AppText style={[styles.went, { color: signs.length === 0 ? good.ink : gap.ink }]}>
                  {went}
                </AppText>
              </View>
            )}
          </View>
          <Icon icon={ChevronRight} directional colour={partColours.drive.ink} size={20} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grows: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  check: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: good.ground,
  },
  went: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
