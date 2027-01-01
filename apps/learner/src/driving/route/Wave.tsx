// The soft edge where a picture over the whole width ends and the page begins
// (EP-024). The page rises over the picture as a hill, in the colour that it has
// at its top.
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { partColours } from '../../home/parts';

/** How high it is, in dp. */
export const waveHigh = 46;

export function Wave({ fit }: { fit: number }) {
  return (
    <Svg
      style={[styles.wave, { height: waveHigh * fit + 1 }]}
      width="100%"
      height={waveHigh * fit + 1}
      viewBox={`0 0 393 ${String(waveHigh)}`}
      preserveAspectRatio="none"
      pointerEvents="none"
    >
      <Path d="M0 14C62 40 128 44 204 30S334 0 393 10V46H0Z" fill={partColours.drive.tint} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wave: {
    position: 'absolute',
    start: 0,
    end: 0,
    // No line of the picture may shine under it.
    bottom: -1,
  },
});
