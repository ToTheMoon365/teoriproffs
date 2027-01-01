import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { Sheet, sheetGroundOf } from '../../design/Sheet';
import { colours } from '../../design/tokens';
import { examLook as look } from '../examLook';

interface TimeSheetProps {
  open: boolean;
  /** The times of the exam in minutes: the normal one first, then the extended ones. */
  limits: readonly number[];
  /** The place of the chosen one. */
  time: number;
  onTime: (place: number) => void;
  onClose: () => void;
}

/** The time of an exam (S11, SWR-APP-022): a tap chooses it, and the app keeps it for the next one. */
export function TimeSheet({ open, limits, time, onTime, onClose }: TimeSheetProps) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('exam.timeChoice')}
      ground={sheetGroundOf(look)}
      quiet={{ label: t('exam.done'), onPress: onClose, testID: 'exam-time-done' }}
      testID="exam-times"
    >
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('exam.timeChoice')}
        style={{ marginTop: 14 * fit, gap: 10 * fit }}
      >
        {limits.map((minutes, place) => {
          const chosen = place === time;
          const name = t('exam.minutes', { count: minutes });
          return (
            <Pressable
              key={minutes}
              accessibilityRole="radio"
              accessibilityLabel={t(place === 0 ? 'exam.normalTime' : 'exam.extendedTime', {
                time: name,
              })}
              accessibilityState={{ checked: chosen }}
              onPress={() => {
                onTime(place);
              }}
              style={({ pressed }) => [
                styles.row,
                {
                  minHeight: 64 * fit,
                  borderRadius: 18 * fit,
                  paddingHorizontal: 18 * fit,
                  gap: 12 * fit,
                },
                chosen && { borderColor: look.ink },
                pressed && !chosen && styles.pressed,
              ]}
              testID={`exam-time-${String(minutes)}`}
            >
              <View style={styles.words}>
                <AppText style={styles.name}>{name}</AppText>
                <AppText style={[styles.line, { color: look.ink }]}>
                  {t(place === 0 ? 'exam.stage.normalTime' : 'exam.stage.extendedTime')}
                </AppText>
              </View>
              {chosen ? <Icon icon={Check} colour={look.ink} size={22} strokeWidth={2.4} /> : null}
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colours.surface,
  },
  pressed: { backgroundColor: colours.pressed },
  words: { flex: 1, minWidth: 0 },
  name: { fontSize: 16.5, lineHeight: 22, fontWeight: '600' },
  line: { fontSize: 13.5, lineHeight: 18 },
});
