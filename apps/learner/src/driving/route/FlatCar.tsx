// The small blue car from above (EP-024), flat as the pages that it drives on: on
// the line between the times of a drive and down the way with its places.
import Svg, { G, Path } from 'react-native-svg';

/** How long and how wide its picture is, in dp, with the air around it. */
export const carSize = { long: 42, wide: 24 };

const body =
  'M-15 -5.2C-15 -7 -13.4 -7.4 -11.4 -7.5L8.6 -7.2C13 -7 15.2 -4.6 15.2 0C15.2 4.6 13 7 8.6 7.2L-11.4 7.5C-13.4 7.4 -15 7 -15 5.2Z';

/** On the way with its places it has a white edge. */
export function FlatCar({ fit, edge = 0 }: { fit: number; edge?: number }) {
  return (
    <Svg width={carSize.long * fit} height={carSize.wide * fit} viewBox="-21 -12 42 24">
      <G transform="scale(1.08)">
        <Path
          d="M-7 -6h20a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6h-20a6 6 0 0 1-6-6v-4a6 6 0 0 1 6-6z"
          fill="#1e2a3b"
          fillOpacity={0.16}
        />
        {edge === 0 ? null : <Path d={body} stroke="#ffffff" strokeWidth={2 * edge} />}
        <Path d={body} fill="#3f86d6" />
        <Path
          d="M-10.8 -6.1H4.4C7.4 -4.6 7.4 4.6 4.4 6.1H-10.8C-12.2 4 -12.2 -4 -10.8 -6.1Z"
          fill="#1b3350"
        />
        <Path d="M-8 -5.1H1.8C3 -3 3 3 1.8 5.1H-8C-8.8 3 -8.8 -3 -8 -5.1Z" fill="#8cc0f5" />
      </G>
    </Svg>
  );
}
