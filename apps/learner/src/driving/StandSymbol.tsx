// How a moment of Övningskörning stands (EP-024), with the symbol of the
// states of a moment in the book (C33): a circle that fills from the top and
// clockwise. A quarter is with help, a half with a reminder, three quarters
// alone once, and full is done. The words beside it say the same.
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { sectorPath } from '../book/StateSymbol';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';

import { standLooks, type Stand } from './stages';

export function StandSymbol({ stand, size = 24 }: { stand: Stand; size?: number }) {
  const fit = useFit();
  const { fill, colour } = standLooks[stand];
  const middle = size / 2;
  const radius = middle - 1.6;
  const round = { cx: middle, cy: middle, r: radius } as const;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size * fit} height={size * fit} viewBox={`0 0 ${String(size)} ${String(size)}`}>
        <Circle
          {...round}
          fill={colours.surface}
          stroke={colour}
          strokeWidth={size > 30 ? 2.6 : 2}
        />
        {fill === 1 ? (
          <Circle {...round} fill={colour} />
        ) : fill > 0 ? (
          <Path d={sectorPath(middle, radius, fill)} fill={colour} />
        ) : null}
      </Svg>
    </View>
  );
}

/** A symbol for each moment of a stage, in the order that one practises them. */
export function StandDots({ stands, testID }: { stands: readonly Stand[]; testID: string }) {
  const fit = useFit();
  return (
    <View style={[styles.dots, { gap: 4 * fit }]} testID={testID}>
      {stands.map((stand, index) => (
        <StandSymbol key={index} stand={stand} size={12} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
});
