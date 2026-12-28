// A row of the evaluation (EP-024): a sign or a mark, what it is about, what the
// phone measured, and a chevron to its place.
import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import MapPin from 'lucide-react-native/icons/map-pin';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours } from '../../design/tokens';
import { RowGround } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';

const look = partColours.drive;
const { good, gap } = meaningColours;
/** How large the mark of a row is, and how far from the side of its card the text begins, in dp. */
export const rowMark = { size: 38, text: 68 };

/** What stands before a row that has no sign of its own: it went well, it is to practise, it is only a place, or the app asks. */
export function Mark({
  of,
  size = rowMark.size,
}: {
  of: 'well' | 'practise' | 'place' | 'asks';
  /** In dp. */
  size?: number;
}) {
  const fit = useFit();
  const ground = { well: good.ground, practise: gap.mark, place: look.tint, asks: look.ink }[of];
  return (
    <View
      style={[
        styles.mark,
        {
          width: size * fit,
          height: size * fit,
          borderRadius: (size / 2) * fit,
          backgroundColor: ground,
        },
      ]}
    >
      {of === 'well' ? (
        <Icon icon={Check} colour={good.ink} size={size * 0.54} strokeWidth={2.6} />
      ) : null}
      {of === 'place' ? <Icon icon={MapPin} colour={look.ink} size={19} /> : null}
      {of === 'practise' || of === 'asks' ? (
        <AppText style={styles.sign}>{of === 'asks' ? '?' : '!'}</AppText>
      ) : null}
    </View>
  );
}

export function MomentRow({
  mark,
  name,
  line,
  end,
  onPress,
  testID,
}: {
  mark: ReactNode;
  name: string;
  line: string;
  /** What stands before the chevron. */
  end?: ReactNode;
  onPress: () => void;
  testID: string;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${line}`}
      onPress={onPress}
      style={[
        styles.row,
        {
          minHeight: 66 * fit,
          gap: 14 * fit,
          paddingStart: 16 * fit,
          paddingEnd: 12 * fit,
          paddingVertical: 10 * fit,
        },
      ]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          {mark}
          <View style={styles.grows}>
            <AppText style={styles.name}>{name}</AppText>
            <AppText style={styles.line}>{line}</AppText>
          </View>
          {end}
          <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sign: {
    color: '#ffffff',
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grows: {
    flex: 1,
  },
  name: {
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
