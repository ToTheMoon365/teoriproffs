// The things to practise of one area (EP-024), in a sheet when it has more than
// one of them.
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { Notice } from '@teoriproffs/simulator/route';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { Sheet } from '../../design/Sheet';
import { colours, fontSizes, meaningColours, minTouchSize } from '../../design/tokens';
import { partColours } from '../../home/parts';

import { noticeWords } from './PlaceSheet';

function NoticeRow({
  number,
  notice,
  onPress,
}: {
  number: number;
  notice: Notice;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { title, line } = noticeWords(notice, t);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${line}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: minTouchSize * fit,
          gap: 14 * fit,
          paddingHorizontal: 16 * fit,
          paddingVertical: 13 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={`notice-${String(number)}`}
    >
      <View style={[styles.number, { width: 28 * fit, height: 28 * fit, borderRadius: 14 * fit }]}>
        <AppText style={styles.figure}>{number}</AppText>
      </View>
      <View style={styles.grows}>
        <AppText style={styles.title}>{title}</AppText>
        <AppText style={styles.line}>{line}</AppText>
      </View>
      <Icon icon={ChevronRight} colour={partColours.drive.ink} size={20} />
    </Pressable>
  );
}

/** Every thing to practise of one area. */
export function NoticesSheet({
  notices,
  title,
  onOpen,
  onClose,
}: {
  /** The rows, or nothing while the sheet is closed. */
  notices: readonly Notice[] | undefined;
  title: string;
  onOpen: (notice: Notice) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  // The rows stay while the sheet goes out.
  const [kept, setKept] = useState({ notices, title });
  if (notices !== undefined && notices !== kept.notices) setKept({ notices, title });
  return (
    <Sheet
      open={notices !== undefined}
      onClose={onClose}
      title={kept.title}
      action={{ label: t('driving.close'), onPress: onClose, testID: 'notices-close' }}
      testID="notices"
    >
      <View style={[styles.card, { borderRadius: 22 * fit, marginVertical: 12 * fit }]}>
        {(kept.notices ?? []).map((notice, i) => (
          <NoticeRow
            key={`${notice.kind}-${String(notice.at)}`}
            number={i + 1}
            notice={notice}
            onPress={() => {
              onOpen(notice);
            }}
          />
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: meaningColours.gap.mark,
  },
  figure: {
    color: '#ffffff',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  grows: {
    flex: 1,
  },
  title: {
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
