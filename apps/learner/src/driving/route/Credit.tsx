// Who made the map (EP-024), at its end edge, or over what covers its foot. The
// licence of the open map wants it wherever the map is. Where the map shows signs
// from photographs, the logo of whoever found them stands there too, and a press
// leads to them.
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { minTouchSize } from '../../design/tokens';

import { mapillary } from './mapillary';

/** How large the logo is, in dp, and how far around it a finger still meets it. */
const logo = { width: 9 * mapillary.ratio, height: 9 };
const around = {
  vertical: (minTouchSize - logo.height) / 2,
  horizontal: (minTouchSize - logo.width) / 2,
};

export function Credit({
  text,
  over = 0,
  signsBy,
  isNarrow = false,
}: {
  text: string;
  over?: number;
  /** A button stands beside it, so the logo stands over the words. */
  isNarrow?: boolean;
  /** Who found the signs on the photographs, where the map shows some. */
  signsBy?: string | undefined;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={[
        styles.credit,
        isNarrow ? styles.narrow : styles.wide,
        {
          bottom: (5 + over) * fit,
          end: 6 * fit,
          borderRadius: 6 * fit,
          paddingHorizontal: 5 * fit,
          columnGap: 5 * fit,
        },
      ]}
      pointerEvents="box-none"
    >
      <View pointerEvents="none">
        <AppText style={styles.words}>{text}</AppText>
      </View>
      {signsBy === undefined ? null : (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('driving.signsBy', { name: signsBy })}
          style={{ width: logo.width * fit, height: logo.height * fit }}
          hitSlop={{
            ...{ top: around.vertical * fit, bottom: around.vertical * fit },
            ...{ left: around.horizontal * fit, right: around.horizontal * fit },
          }}
          onPress={() => void Linking.openURL(mapillary.home)}
          testID="signs-by"
        >
          <SvgXml xml={mapillary.logo} width="100%" height="100%" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  credit: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
  },
  wide: { flexDirection: 'row', alignItems: 'center' },
  narrow: { flexDirection: 'column-reverse', alignItems: 'flex-end', paddingTop: 3 },
  words: {
    color: '#4c5a6e',
    fontSize: 10,
    lineHeight: 14,
  },
});
