// All the signs that a drive met, or the drives of a day (EP-024), on their posts
// in a land that one draws past with a finger: large, in the order of their
// groups, each with its name and how often they met it. A press opens the sign in
// Vägmärken. The land melts into the page above and below.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SvgXml } from 'react-native-svg';

import land from '../../../assets/driving/land.webp';
import { aspectRatioOf } from '../../content/images';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours } from '../../design/tokens';
import { partColours } from '../../home/parts';

import { useMomentWords } from './evaluationWords';
import { useRoadSigns } from './roadSigns';
import { pictureOf } from './signs';
import { codeOf, pictureOn, type SignOnWay } from './signsOn';

const look = partColours.drive;
/** In dp: the land, the room of a sign, the largest that a sign is, and where it and the foot of its post stand. */
const sizes = { land: [1100, 300], slot: 124, side: 6, sign: 84, top: 36, ground: 224 } as const;
/** How much of the way of the finger the land goes, because it is farther away than the signs. */
const farAway = 0.4;
/** No two posts beside each other are as high. */
const lifts = [0, 10, 3, 14, 6];

export function SignsMet({
  title,
  signs,
  inPage,
}: {
  title: string;
  signs: readonly SignOnWay[];
  /** How the words stand in the column of the page. The land goes over all of its width. */
  inPage: StyleProp<ViewStyle>;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const [x] = useState(() => new Animated.Value(0));
  const [follows] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true }),
  );
  const [wide, high] = [sizes.land[0] * fit, sizes.land[1] * fit];
  const all = (signs.length * sizes.slot + 2 * sizes.side) * fit;
  const most = Math.max(all - width, 1);
  const far = Math.max(Math.min(farAway * most, wide - width), 0);
  if (signs.length === 0) return null;
  return (
    <>
      <View style={inPage}>
        <AppText accessibilityRole="header" style={styles.head}>
          {title}
        </AppText>
        <AppText style={styles.muted}>{t('driving.signsMet.line')}</AppText>
      </View>
      <View style={[styles.land, { width, height: high }]} testID="signs-met">
        <Animated.Image
          source={land}
          fadeDuration={0}
          style={[
            styles.picture,
            { width: Math.max(wide, width), height: high },
            {
              transform: [
                {
                  translateX: x.interpolate({
                    inputRange: [0, most],
                    outputRange: [0, -far],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            },
          ]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
        <Animated.ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          onScroll={follows}
          scrollEventThrottle={16}
          contentContainerStyle={[styles.row, { paddingHorizontal: sizes.side * fit }]}
        >
          {signs.map((sign, i) => (
            <OnItsPost key={pictureOn(sign)} sign={sign} lift={lifts[i % lifts.length] ?? 0} />
          ))}
        </Animated.ScrollView>
      </View>
    </>
  );
}

function OnItsPost({ sign, lift }: { sign: SignOnWay; lift: number }) {
  const { t } = useTranslation();
  const fit = useFit();
  const { signOf, opens } = useRoadSigns();
  const { farOf } = useMomentWords();
  const { name, limit, times = 0, metres } = sign;
  const [known, picture] = [signOf(codeOf(sign)), pictureOf(pictureOn(sign))];
  const ratio = aspectRatioOf(picture);
  const [wide, high] = [
    Math.min(sizes.sign, sizes.sign * ratio) * fit,
    Math.min(sizes.sign, sizes.sign / ratio) * fit,
  ];
  const called = t(`driving.signsMet.names.${name}`, { limit });
  const often = metres === undefined ? t('driving.moment.times', { count: times }) : farOf(metres);
  const top = (sizes.top - lift) * fit + (sizes.sign * fit - high) / 2;
  return (
    <Pressable
      disabled={known === undefined}
      accessibilityRole={known === undefined ? 'text' : 'button'}
      accessibilityLabel={`${called}, ${often}`}
      onPress={() => {
        if (known !== undefined) opens(known);
      }}
      style={({ pressed }) => [
        styles.slot,
        { width: sizes.slot * fit, minHeight: sizes.land[1] * fit },
        pressed && styles.pressed,
      ]}
      testID={`way-sign-${pictureOn(sign)}`}
    >
      <View
        style={[
          styles.shade,
          {
            top: (sizes.ground - 22) * fit,
            start: (sizes.slot / 2 - 14) * fit,
            width: 44 * fit,
            height: 44 * fit,
            borderRadius: 22 * fit,
          },
        ]}
      />
      <View
        style={[
          styles.post,
          {
            top: top + high / 2,
            height: sizes.ground * fit - top - high / 2,
            width: 7 * fit,
            borderRadius: 2 * fit,
          },
        ]}
      >
        <View style={[styles.lit, { width: 2.4 * fit }]} />
      </View>
      <View style={[styles.sign, { top, width: wide, height: high }]}>
        <View style={[styles.corners, { borderRadius: 4 * fit }]}>
          <SvgXml xml={picture} width={wide} height={high} />
        </View>
      </View>
      <View
        style={[
          styles.plate,
          {
            top: top + high + 7 * fit,
            minHeight: 24 * fit,
            borderRadius: 6 * fit,
            paddingHorizontal: 8 * fit,
          },
        ]}
      >
        <AppText style={styles.often}>{often}</AppText>
      </View>
      <AppText style={[styles.name, { top: (sizes.ground + 11) * fit }]}>{called}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  land: {
    // As wide as the screen, also where the page is a narrower column.
    alignSelf: 'center',
    overflow: 'hidden',
    // The signs stand in the order of their groups from the left in every language.
    direction: 'ltr',
  },
  picture: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  row: {
    minWidth: '100%',
    justifyContent: 'center',
  },
  slot: {
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  shade: {
    position: 'absolute',
    backgroundColor: '#1e2a3b',
    opacity: 0.13,
    transform: [{ scaleY: 0.17 }],
  },
  post: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: '#94a1b1',
  },
  lit: {
    position: 'absolute',
    start: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#c6d0da',
  },
  sign: {
    position: 'absolute',
    filter: 'drop-shadow(0 3px 5px rgba(30, 42, 59, 0.22))',
  },
  corners: {
    overflow: 'hidden',
  },
  plate: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.22)',
  },
  often: {
    color: look.ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  name: {
    position: 'absolute',
    start: 2,
    end: 2,
    color: colours.text,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});
