// What has to be ready before the car rolls (S37, EP-024, WP-258). The supervisor
// sits beside the learner and counts as the driver (körkortsförordningen, chapter
// 4, sections 6 and 7), and the certificate is in the car (section 9). The car
// shows that somebody practises in it (section 5), with a plate that is green
// when the supervisor is an approved one (TSFS 2010:81, sections 2 to 5), and
// nobody holds the phone (trafikförordningen, chapter 4, section 10 e).
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';

import phone from '../../../assets/driving/phone.webp';
import plate from '../../../assets/driving/plate.webp';
import seat from '../../../assets/driving/seat.webp';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { colours, pageMargin } from '../../design/tokens';
import { softWhite } from '../../part/SoftRow';

/** Each thing, and how large its picture is, in dp at a fit of 1. */
const things = [
  { id: 'holder', picture: phone, size: 62 },
  { id: 'beside', picture: seat, size: 62 },
  { id: 'sign', picture: plate, size: 76 },
] as const;
/** In dp at a fit of 1: the air in the card, the room of a picture, the air under it, and two lines of words. */
const high = { air: 12, picture: 62, under: 6, line: 17 } as const;

/** How high the card is, in dp at a fit of 1. */
export const readyHigh = (fontScale: number): number =>
  2 * high.air + high.picture + high.under + 2 * high.line * Math.max(1, fontScale);

export function Ready() {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View style={{ paddingHorizontal: pageMargin * fit }}>
      <View
        style={[
          styles.card,
          { borderRadius: 24 * fit, paddingVertical: high.air * fit, paddingHorizontal: 6 * fit },
        ]}
        testID="drive-ready"
      >
        {things.map(({ id, picture, size }) => (
          <View key={id} accessible style={styles.thing}>
            <View style={[styles.place, { height: high.picture * fit }]}>
              <Image
                source={picture}
                fadeDuration={0}
                style={{ width: size * fit, height: size * fit }}
              />
            </View>
            <AppText
              textBreakStrategy="balanced"
              style={[styles.words, { marginTop: high.under * fit }]}
            >
              {t(`driving.now.ready.${id}`)}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: softWhite },
  thing: { flex: 1, alignItems: 'center' },
  place: { alignItems: 'center', justifyContent: 'center' },
  words: {
    color: colours.text,
    fontSize: 13.5,
    lineHeight: high.line,
    fontWeight: '500',
    textAlign: 'center',
  },
});
