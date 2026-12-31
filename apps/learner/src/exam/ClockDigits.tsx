import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { widestDigit } from '../design/tokens';

import { formatClock, type Clock } from './clock';

/**
 * The time left of an exam in minutes and seconds, such as 42:18
 * (SWR-APP-016). The digits of the typeface differ in width, so each sits in a
 * box as wide as the widest one, and the clock stands still while it counts
 * down (ADR-012). The boxes grow with the text size of the phone, and the
 * clock reads from left to right in every language.
 */
export function ClockDigits({
  clock,
  size,
  colour,
}: {
  clock: Clock;
  /** The size of the type, in dp at a fit of 1. */
  size: number;
  colour: string;
}) {
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const box = { width: Math.ceil(widestDigit * size * fit * fontScale) };
  // The clock holds only ASCII digits and a colon. A character's place is its
  // identity: the boxes stay, and only the digits in them change.
  const characters = Array.from(formatClock(clock), (character, place) => ({ character, place }));
  return (
    <View style={styles.time} testID="clock">
      {characters.map(({ character, place }) => {
        const separator = character === ':';
        return (
          <AppText
            key={place}
            style={[
              styles.digit,
              { fontSize: size, lineHeight: Math.round(size * 1.22), color: colour },
              !separator && box,
            ]}
            testID={separator ? undefined : 'clock-digit'}
          >
            {character}
          </AppText>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  time: { flexDirection: 'row', direction: 'ltr' },
  digit: { fontWeight: '600', textAlign: 'center' },
});
