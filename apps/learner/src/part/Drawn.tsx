import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Unfitted } from '../design/fit';

/**
 * A text that belongs to a picture, such as the figure on a card, so it keeps
 * its size at every text size of the phone. Android keeps a picture of it,
 * because letters that lean or grow are drawn anew in every frame.
 */
export function Drawn({
  size,
  colour,
  testID,
  children,
}: {
  size: number;
  colour: string;
  testID?: string;
  children: string;
}) {
  return (
    <View renderToHardwareTextureAndroid style={{ paddingHorizontal: 0.1 * size }}>
      <Unfitted>
        <AppText
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            styles.drawn,
            { color: colour, fontSize: size, lineHeight: size * 1.25, letterSpacing: -0.02 * size },
          ]}
          testID={testID}
        >
          {children}
        </AppText>
      </Unfitted>
    </View>
  );
}

const styles = StyleSheet.create({
  drawn: { fontWeight: '600', textAlign: 'center', includeFontPadding: false },
});
