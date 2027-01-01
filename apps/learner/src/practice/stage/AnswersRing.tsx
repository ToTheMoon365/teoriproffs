// The answers of a practice session or of a round in the simulator as a ring
// (S44, WP-258): a part for each of them, from the top and round in the order
// it came, green when it was right and red when it was wrong (SWR-APP-217),
// and in it how many were right.
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { meaningColours } from '../../design/tokens';
import type { PartColours } from '../../home/parts';

/** In dp at a fit of 1: how wide the ring is, and how thick, as in the end of a round of road signs. */
const wide = 158;
const thick = 13;
const middle = wide / 2;
const radius = (wide - thick) / 2;
/** In degrees: the air between two parts, and how long a part must be to have round ends. */
const air = 4;
const roundFrom = 17;
/** How far a round end reaches out of its part. */
const cap = (180 * (thick / 2)) / (Math.PI * radius);

const point = (degrees: number) => {
  const at = ((degrees - 90) * Math.PI) / 180;
  return `${(middle + radius * Math.cos(at)).toFixed(2)} ${(middle + radius * Math.sin(at)).toFixed(2)}`;
};

/** The parts of the ring that are right, or those that are wrong, as one path. */
export function partsOf(answers: readonly boolean[], right: boolean): string {
  const each = 360 / answers.length;
  const between = Math.min(air, each * 0.22);
  const inset = between / 2 + (each >= roundFrom ? cap : 0);
  return answers
    .flatMap((answer, index) => {
      if (answer !== right) return [];
      const from = index * each + inset;
      const to = (index + 1) * each - inset;
      const large = to - from > 180 ? 1 : 0;
      return `M${point(from)}A${String(radius)} ${String(radius)} 0 ${String(large)} 1 ${point(to)}`;
    })
    .join('');
}

interface AnswersRingProps {
  look: PartColours;
  /** Each answer in the order given: true when it was right. */
  answers: readonly boolean[];
  right: number;
  /** How many answers there were, in words, such as av 12 rätt. */
  line: string;
  testID: string;
}

export function AnswersRing({ look, answers, right, line, testID }: AnswersRingProps) {
  const fit = useFit();
  const ends = 360 / answers.length >= roundFrom ? 'round' : 'butt';
  const one = answers.length === 1;
  return (
    <View style={[styles.ring, { width: wide * fit, height: wide * fit }]}>
      <Svg
        width={wide * fit}
        height={wide * fit}
        viewBox={`0 0 ${String(wide)} ${String(wide)}`}
        style={StyleSheet.absoluteFill}
      >
        <Circle
          cx={middle}
          cy={middle}
          r={radius}
          fill="rgba(255, 255, 255, 0.55)"
          // A single answer is the whole ring.
          stroke={one ? meaningColours[right === 1 ? 'good' : 'wrong'].mark : 'none'}
          strokeWidth={thick}
        />
        {one
          ? null
          : [true, false].map((is) => (
              <Path
                key={String(is)}
                d={partsOf(answers, is)}
                fill="none"
                stroke={meaningColours[is ? 'good' : 'wrong'].mark}
                strokeWidth={thick}
                strokeLinecap={ends}
              />
            ))}
      </Svg>
      <AppText style={styles.right} testID={testID}>
        {String(right)}
      </AppText>
      <AppText style={[styles.of, { color: look.ink }]}>{line}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center' },
  right: { fontSize: 54, lineHeight: 58, fontWeight: '600', letterSpacing: -1.8 },
  of: { fontSize: 15, lineHeight: 19, fontWeight: '600' },
});
