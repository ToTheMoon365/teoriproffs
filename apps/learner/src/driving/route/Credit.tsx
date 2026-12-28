// Who made the map (EP-024), at its end edge, or over what covers its foot. The licence of the open map wants
// it wherever the map is.
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';

export function Credit({ text, over = 0 }: { text: string; over?: number }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.credit,
        {
          bottom: (5 + over) * fit,
          end: 6 * fit,
          borderRadius: 6 * fit,
          paddingHorizontal: 5 * fit,
        },
      ]}
      pointerEvents="none"
    >
      <AppText style={styles.words}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  credit: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
  },
  words: {
    color: '#4c5a6e',
    fontSize: 10,
    lineHeight: 14,
  },
});
