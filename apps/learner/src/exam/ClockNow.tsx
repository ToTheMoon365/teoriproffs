import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { clockOf } from './clock';
import { ClockDigits } from './ClockDigits';
import { useTimeLeft } from './timeLeft';
import { timeLook } from './timeLook';

/**
 * The time left of an exam (SWR-APP-016) in the colour that it has by then
 * (SWR-APP-250). A screen reader reads it in words when the learner moves to
 * it, and does not announce each second.
 */
export function ClockNow({
  startedAt,
  endsAt,
  size,
}: {
  startedAt: number;
  endsAt: number;
  /** The size of its digits, in dp at a fit of 1. */
  size: number;
}) {
  const { t } = useTranslation();
  const left = useTimeLeft(endsAt);
  const clock = clockOf(left);
  const { ink } = timeLook(Math.min(1, left / (endsAt - startedAt)));
  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={t('exam.remaining', {
        minutes: t('exam.minutes', { count: clock.minutes }),
        seconds: t('exam.seconds', { count: clock.seconds }),
      })}
      style={styles.time}
      testID="remaining-time"
    >
      <ClockDigits clock={clock} size={size} colour={ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  time: { flexDirection: 'row' },
});
