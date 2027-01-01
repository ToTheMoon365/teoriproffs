// How dangerous it is what an exercise is about (C92, SWR-APP-541, D-235): a
// small white sign on the lower rim of its world, with one, two or three
// triangles filled, as on the signs that warn. Their number says it, and never
// the colour alone. What stands behind it is in the sheet I verkligheten.
import type { RiskGrade } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { partColours } from '../home/parts';

const look = partColours.sim;
/** The grades, the lowest first, which are as many as the triangles. */
export const riskGrades: readonly RiskGrade[] = [1, 2, 3];
/** How high the sign is, in dp at a fit of 1. */
export const riskHigh = 26;

/** One, two or three filled triangles of three, as high as the letters beside them. */
export function RiskTriangles({ grade, size = 11 }: { grade: RiskGrade; size?: number }) {
  const fit = useFit();
  return (
    <View style={[styles.row, { gap: 1.5 * fit }]}>
      {riskGrades.map((one) => (
        <Svg key={one} width={size * fit} height={size * fit} viewBox="0 0 12 12">
          <Path
            d="M6 2.2 10.4 9.8H1.6Z"
            fill={one <= grade ? look.ink : look.pill}
            stroke={one <= grade ? look.ink : look.pill}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </Svg>
      ))}
    </View>
  );
}

/** The sign of a risk on the world in front (S34), which opens what stands behind it. */
export function RiskSign({
  grade,
  onPress,
  testID,
}: {
  grade: RiskGrade;
  onPress: () => void;
  testID?: string | undefined;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('simulator.risk.spoken', { grade, of: riskGrades.length })}
      onPress={onPress}
      hitSlop={10 * fit}
      style={({ pressed }) => [
        styles.row,
        styles.sign,
        {
          height: riskHigh * fit,
          borderRadius: (riskHigh / 2) * fit,
          paddingHorizontal: 11 * fit,
          gap: 6 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <AppText style={styles.word}>{t('simulator.risk.name')}</AppText>
      <RiskTriangles grade={grade} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sign: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.16), 0 3px 8px rgba(30, 42, 59, 0.08)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  word: {
    color: look.ink,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
  },
});
