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
import { colours } from '../design/tokens';
import { partColours } from '../home/parts';

import { worldIn } from './SituationPicture';

const look = partColours.sim;
/** The grades, the lowest first, which are as many as the triangles. */
export const riskGrades: readonly RiskGrade[] = [1, 2, 3];
/** How high the sign is, in dp, and how far down in the picture of a world its middle stands. */
const sign = { high: 22, middle: `${String(100 * (worldIn.bottom - 0.03))}%` } as const;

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

/** The sign of a risk on the picture of a world, in a view that is as high as the picture. A screen reader hears it with the name of the exercise. */
export function RiskMark({ grade, testID }: { grade: RiskGrade; testID: string }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[styles.place, { marginTop: (-sign.high / 2) * fit }]}
    >
      <View
        style={[
          styles.row,
          styles.sign,
          {
            height: sign.high * fit,
            borderRadius: (sign.high / 2) * fit,
            paddingHorizontal: 9 * fit,
            gap: 5 * fit,
          },
        ]}
        testID={testID}
      >
        <AppText style={styles.word}>{t('simulator.risk.name')}</AppText>
        <RiskTriangles grade={grade} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  place: {
    position: 'absolute',
    top: sign.middle,
    start: 0,
    end: 0,
    alignItems: 'center',
  },
  sign: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.16), 0 3px 8px rgba(30, 42, 59, 0.08)',
  },
  word: {
    color: look.ink,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
});
