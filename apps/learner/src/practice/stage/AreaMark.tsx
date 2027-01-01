import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { useFit } from '../../design/fit';
import { overPictureShadow } from '../../design/RoundTool';
import { colours } from '../../design/tokens';

/** In dp at a fit of 1: the round, and the thing in it. */
const size = { round: 32, thing: 26 } as const;

/** What a question is about. */
export interface CardArea {
  /** The thing of its test area, as on the cards of Övning. */
  thing: ImageSourcePropType;
  /** The name of the area, which screen readers say. */
  name: string;
}

/** The small mark of a question's test area on the corner of its card, such as the leaf of Miljö (the PO, 2027-01-01). */
export function AreaMark({ area: { thing, name } }: { area: CardArea }) {
  const fit = useFit();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[
        styles.mark,
        { width: size.round * fit, height: size.round * fit, borderRadius: (size.round / 2) * fit },
      ]}
      testID="question-area"
    >
      <Image
        source={thing}
        fadeDuration={0}
        style={{ width: size.thing * fit, height: size.thing * fit }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: overPictureShadow,
  },
});
