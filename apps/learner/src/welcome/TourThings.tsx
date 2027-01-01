// The things of the welcome tour (SWR-APP-151): a crossroads of the simulator, a
// question with its right answer, the coach, and the packages. Each is a picture
// that screen readers hear in one sentence, so its texts keep their size.
import Check from 'lucide-react-native/icons/check';
import Scale from 'lucide-react-native/icons/scale';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import island from '../../assets/worlds/se-b-situation-stop-2.webp';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours } from '../design/tokens';
import { VehicleTile } from '../newLearner/VehicleTile';
import { licencesHere, tileGap, tileWidth, vehicles } from '../newLearner/vehicles';
import { onSky, stepLook } from '../steps/stepLook';

import { coachAvatar } from './art';

/** The things in the order of the tour. */
export const tourThings = ['crossroads', 'answers', 'coach', 'packages'] as const;
type Thing = (typeof tourThings)[number];

/** The picture of the island is larger than the island, which has air for its shadow. */
const isle = { larger: 1.06, ratio: 1120 / 1260 } as const;

export function TourThing({ thing, width }: { thing: Thing; width: number }) {
  switch (thing) {
    case 'crossroads': {
      const wide = width * isle.larger;
      return (
        <Image
          source={island}
          fadeDuration={0}
          resizeMode="contain"
          style={{ width: wide, height: wide * isle.ratio }}
        />
      );
    }
    case 'answers':
      return <Question width={width} />;
    case 'coach':
      return <Coach width={width} />;
    case 'packages':
      return <Packages width={width} />;
  }
}

/** A text of a picture, which does not follow the system text size. */
function Words(props: ComponentProps<typeof AppText>) {
  return <AppText allowFontScaling={false} {...props} />;
}

/** The law that the answer stands on, as under every answer of the app. */
function Law() {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View style={[styles.law, { gap: 7 * fit }]}>
      <Icon icon={Scale} size={16} colour={stepLook.ink} />
      <Words style={styles.lawWords}>{t('welcome.provision')}</Words>
    </View>
  );
}

function Question({ width }: { width: number }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={[
        styles.card,
        onSky,
        { width: width * 0.94, borderRadius: 26 * fit, padding: 20 * fit, gap: 16 * fit },
      ]}
    >
      <Words style={styles.question}>{t('welcome.answers.question')}</Words>
      <View
        style={[
          styles.right,
          { borderRadius: 18 * fit, paddingVertical: 12 * fit, paddingHorizontal: 14 * fit },
          { gap: 12 * fit },
        ]}
      >
        <View style={[styles.check, { width: 24 * fit, height: 24 * fit, borderRadius: 12 * fit }]}>
          <Icon icon={Check} size={15} strokeWidth={3} colour={colours.onAccent} />
        </View>
        <Words style={styles.answer}>{t('welcome.answers.stop')}</Words>
      </View>
      <Law />
    </View>
  );
}

function Coach({ width }: { width: number }) {
  const { t } = useTranslation();
  const fit = useFit();
  const face = 92 * fit;
  const bubble = { borderRadius: 20 * fit, paddingVertical: 11 * fit, paddingHorizontal: 16 * fit };
  return (
    <View style={[styles.coach, { width: width * 0.94, gap: 12 * fit }]}>
      <View style={[styles.face, onSky, { borderRadius: face / 2, padding: 4 * fit }]}>
        <SvgXml xml={coachAvatar} width={face} height={face} />
      </View>
      <View style={[styles.asks, bubble]}>
        <Words style={styles.asked}>{t('welcome.coach.ask')}</Words>
      </View>
      <View style={[styles.replies, onSky, bubble, { gap: 8 * fit }]}>
        <Words style={styles.answer}>{t('welcome.coach.reply')}</Words>
        <Words style={styles.ai}>{t('coach.aiLabel')}</Words>
      </View>
    </View>
  );
}

function Packages({ width }: { width: number }) {
  const fit = useFit();
  const wide = width * 0.94;
  const side = 16 * fit;
  return (
    <View
      style={[
        styles.card,
        styles.packages,
        onSky,
        { width: wide, borderRadius: 26 * fit, padding: side, gap: tileGap * fit },
      ]}
    >
      {vehicles.map((vehicle) => (
        <VehicleTile
          key={vehicle}
          vehicle={vehicle}
          isHere={licencesHere[vehicle] !== undefined}
          width={tileWidth(wide - 2 * side, fit)}
          flat
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colours.surface },
  question: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.correctBackground,
  },
  check: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.correct,
  },
  answer: { flexShrink: 1, fontSize: 15.5, lineHeight: 22 },
  law: { flexDirection: 'row', alignItems: 'center' },
  lawWords: { color: stepLook.ink, fontSize: 14, lineHeight: 19, fontWeight: '600' },
  coach: { alignItems: 'center' },
  face: { backgroundColor: colours.surface },
  asks: { alignSelf: 'flex-end', backgroundColor: stepLook.ink, borderBottomEndRadius: 6 },
  asked: { color: colours.onAccent, fontSize: 15.5, lineHeight: 22 },
  replies: {
    alignSelf: 'flex-start',
    marginEnd: 18,
    backgroundColor: colours.surface,
    borderBottomStartRadius: 6,
  },
  ai: { color: colours.mutedText, fontSize: 13, lineHeight: 18 },
  packages: { flexDirection: 'row', flexWrap: 'wrap' },
});
