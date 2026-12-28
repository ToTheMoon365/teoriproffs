// How a moment went on the last drives (EP-024): a green dot where it went well
// and an orange ring where there was something to practise, the newest last.
import { StyleSheet, View } from 'react-native';

import { useFit } from '../../design/fit';
import { meaningColours } from '../../design/tokens';

const { good, gap } = meaningColours;

export function Lately({ went }: { went: readonly boolean[] }) {
  const fit = useFit();
  return (
    <View style={[styles.row, { gap: 5 * fit, height: 20 * fit }]}>
      {went.map((well, i) => (
        <Dot key={i} well={well} />
      ))}
    </View>
  );
}

export function Dot({ well }: { well: boolean }) {
  const fit = useFit();
  const size = 10 * fit;
  return (
    <View
      style={[
        { width: size, height: size, borderRadius: size / 2, borderWidth: 2.6 * fit },
        well ? styles.well : styles.practise,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  well: {
    borderColor: good.mark,
    backgroundColor: good.mark,
  },
  practise: {
    borderColor: gap.mark,
    backgroundColor: 'transparent',
  },
});
