import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { colours } from '../../design/tokens';

/** Something short that is good to know, such as "Bäst på Miljö". */
export interface Known {
  /** Which one it is, such as `best`. */
  id: string;
  /** The small thing that stands for it. */
  thing: ImageSourcePropType;
  word: string;
  line: string;
}

/** In dp at a fit of 1: the thing, and the most room that one takes, so that they stand together on a wide screen. */
const size = { thing: 46, most: 132 } as const;

/**
 * Three short things that are good to know, side by side under the stopwatch
 * (the PO, 2027-01-01). Nobody presses them, so they do not look like cards.
 */
export function GoodToKnow({ known }: { known: readonly Known[] }) {
  const fit = useFit();
  return (
    <View style={[styles.row, { gap: 8 * fit }]} testID="good-to-know">
      {known.map(({ id, thing, word, line }) => (
        <View
          key={id}
          accessible
          accessibilityLabel={`${word} ${line}`}
          style={[styles.one, { maxWidth: size.most * fit }]}
          testID={`good-to-know-${id}`}
        >
          <Image
            source={thing}
            fadeDuration={0}
            style={{ width: size.thing * fit, height: size.thing * fit }}
          />
          <AppText style={[styles.word, { marginTop: 5 * fit }]}>{word}</AppText>
          <AppText style={styles.line}>{line}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', alignSelf: 'stretch' },
  one: { flex: 1, alignItems: 'center' },
  word: { fontSize: 15, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
  line: { color: colours.mutedText, fontSize: 13, lineHeight: 17, textAlign: 'center' },
});
