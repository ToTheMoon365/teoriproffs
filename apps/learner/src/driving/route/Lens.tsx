// A place from above in a round picture with a white edge (EP-024), as if one
// looked down at the map through a lens.
import { Image, StyleSheet, View } from 'react-native';

import { useFit } from '../../design/fit';
import { colours } from '../../design/tokens';

import { placePictures } from './placePictures';
import type { Met } from './signs';

export function Lens({ met, size, edge = 3 }: { met: Met; size: number; edge?: number }) {
  const fit = useFit();
  const side = size * fit;
  return (
    <View
      style={[styles.lens, { padding: edge * fit, borderRadius: side / 2 + edge * fit }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image
        source={placePictures[met]}
        style={{ width: side, height: side, borderRadius: side / 2 }}
        fadeDuration={0}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  lens: {
    backgroundColor: colours.surface,
    boxShadow: '0 4px 12px rgba(30, 42, 59, 0.2)',
  },
});
