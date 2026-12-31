import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BookBar } from '../../book/BookBar';
import { AppText } from '../../design/AppText';
import { QuestionTop } from '../../practice/QuestionTop';
import { clockOf } from '../clock';
import { ClockDigits } from '../ClockDigits';
import { examLook as look } from '../examLook';
import { useTimeLeft } from '../timeLeft';
import { timeLook } from '../timeLook';

/** The size of the time, in dp at a fit of 1. */
const digits = 21;

interface SessionBarProps {
  kind: 'back' | 'close';
  label?: string | undefined;
  onPress: () => void;
  startedAt: number;
  endsAt: number;
  /** The room of the stopwatch beside the round button, in dp. */
  room: number;
  /** Which question it is, or how many have an answer. */
  line: string;
  lineTestID: string;
  tools: ReactNode;
}

/** The bar of an exam in progress (S12, S13, WP-258): beside the stopwatch stands the time that is left (SWR-APP-016), with where the learner is under it. */
export function SessionBar({
  kind,
  label,
  onPress,
  startedAt,
  endsAt,
  room,
  line,
  lineTestID,
  tools,
}: SessionBarProps) {
  return (
    <BookBar kind={kind} label={label} scrolled={false} clear onPress={onPress}>
      <QuestionTop
        heading={
          <View style={{ paddingStart: room }}>
            <TimeLeft startedAt={startedAt} endsAt={endsAt} />
            <AppText
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={styles.line}
              testID={lineTestID}
            >
              {line}
            </AppText>
          </View>
        }
        tools={tools}
      />
    </BookBar>
  );
}

/** The time left. A screen reader reads it in words when the learner moves to it, and does not announce each second. */
function TimeLeft({ startedAt, endsAt }: { startedAt: number; endsAt: number }) {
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
      <ClockDigits clock={clock} size={digits} colour={ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  time: { flexDirection: 'row' },
  line: { color: look.ink, fontSize: 13.5, lineHeight: 18 },
});
