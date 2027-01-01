import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { settingsColours as look } from '../settings/settingsLook';

/** The ratings of a rating question, from the worst to the best. */
const ratings = [1, 2, 3, 4, 5] as const;
const size = 54;

/** A rating from 1 to 5, as five round numbers in a row. */
export function RatingRow({
  label,
  given,
  onRate,
  testID,
}: {
  /** The question. */
  label: string;
  given: number | undefined;
  onRate: (rating: number) => void;
  testID: string;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
      {ratings.map((rating) => {
        const chosen = given === rating;
        return (
          <Pressable
            key={rating}
            accessibilityRole="radio"
            accessibilityLabel={t('survey.rating', { value: rating })}
            accessibilityState={{ checked: chosen }}
            feel="choice"
            onPress={() => {
              onRate(rating);
            }}
            style={({ pressed }) => [
              styles.round,
              { width: size * fit, height: size * fit, borderRadius: (size / 2) * fit },
              chosen && styles.chosen,
              pressed && !chosen && styles.pressed,
            ]}
            testID={`${testID}-rating-${String(rating)}`}
          >
            <AppText style={[styles.number, chosen && styles.on]}>{String(rating)}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  round: { alignItems: 'center', justifyContent: 'center', backgroundColor: colours.surface },
  chosen: { backgroundColor: look.ink },
  pressed: { backgroundColor: colours.pressed },
  number: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  on: { color: colours.onAccent },
});
