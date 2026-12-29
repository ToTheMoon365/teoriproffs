import Svg, { Path } from 'react-native-svg';

import { useFit } from '../design/fit';

import type { chainLinks } from './chapters';

/**
 * The four links of the chain, drawn on a grid of 24: the rear mirror, a side
 * mirror, the look over the shoulder and the turn signal.
 */
const drawings: Readonly<Record<(typeof chainLinks)[number], string>> = {
  mirror:
    'M12 7V3.500M5.300 7.300c4.400-.5 9-.5 13.400 0 1.500.2 2.500 1.400 2.300 2.900l-.5 3.500c-.2 1.300-1.100 2.200-2.400 2.300-4 .4-8.200.4-12.200 0-1.300-.1-2.200-1-2.400-2.300L3 10.200c-.2-1.500.8-2.700 2.300-2.900z',
  side: 'M3 15.500l4.500-1.700M10.500 5.500H17c2.200 0 3.700 1.500 3.700 3.700v4.300c0 2.200-1.500 3.700-3.700 3.700h-5.800c-2.200 0-3.700-1.500-3.700-3.700V8.500c0-1.700 1.300-3 3-3z',
  blind:
    'M9 11.200a3.600 3.600 0 1 0 0-7.200 3.600 3.600 0 0 0 0 7.200zM2.500 20c.3-3.300 3-5.600 6.500-5.600 1.900 0 3.500.6 4.700 1.700M15.500 5.200c3.600.4 5.700 3 5.400 6.600M18.300 9.600l2.600 2.300 2.200-2.700',
  signal: 'M3.500 9.300h7.700V5.100L20.500 12l-9.300 6.900v-4.200H3.500z',
};

export function LookIcon({
  of,
  colour,
  size = 24,
}: {
  of: (typeof chainLinks)[number];
  colour: string;
  size?: number;
}) {
  const side = size * useFit();
  return (
    <Svg width={side} height={side} viewBox="0 0 24 24" accessible={false}>
      <Path
        d={drawings[of]}
        stroke={colour}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
