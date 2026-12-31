// The signs of the next round at the top of Vägmärken (S18, WP-258), each on
// its post as by the road. The one in front is large, faces the learner and
// says its name. A finger draws the next one forward, and the signs beside it
// turn away as they pass. A tap on a sign opens what it means. The phone moves
// and turns them by itself as the row scrolls, with the native driver.
import type { StoredRoadSign } from '@teoriproffs/local-store';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';

import foot from '../../assets/signs/foot.webp';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { pageMargin } from '../design/tokens';
import { useSink } from '../design/useSink';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import type { SignFacts } from './signFacts';
import { SignPicture, signSize } from './SignPicture';
import { useSignStateWord } from './SignState';

/**
 * In dp at a fit of 1: how far a finger goes from one sign to the next, the
 * most room of a sign, how far down its middle, the foot of its post and its
 * name are, and the post and the shadow at its foot.
 */
const size = {
  step: 150,
  room: [140, 118],
  middle: 64,
  foot: 176,
  name: 188,
  post: 9,
  shadow: [68, 17],
} as const;
/** The lines that a name has room for, in dp at a fit of 1 and the usual text size. */
const nameLines = { count: 2, height: 22 } as const;
/** How far a sign with its post and its shadow reaches from its middle, which it turns round. */
const reach = size.foot + size.shadow[1] / 2 + 1 - size.middle;
/** Its width, with a little air, so that its edges stay soft as it turns. */
const breadth = size.room[0] + 4;
/** How far the eyes are from the sign in front. */
const eyes = 900;

/** How a sign stands that is `far` signs from the one in front: how far to the side in steps, how large, how far it has turned, and how much shows of its name. */
function standing(far: number) {
  const away = Math.abs(far);
  // Soft at the front, where a sign goes from coming forward to going away.
  const back = (Math.sqrt(far * far + 0.06) - 0.245) / 0.785;
  return {
    side: far / (1 + 0.235 * away),
    size: 1 / (1 + 0.34 * back),
    turn: (0.66 * far) / (1 + 0.25 * away),
    name: Math.max(0, 1 - away / 0.42),
  };
}
/** The places where the phone knows how a sign stands, from the third one before the front to the third one after it. */
const places = Array.from({ length: 49 }, (_, place) => (place - 24) / 8);

/** The signs that stand on the ground by themselves: a piece of the road, and a police officer or a guard. */
const onTheGround = ({ category, code }: StoredRoadSign) =>
  category === 'road-markings' || (category === 'signals' && /^[PV]/u.test(code));

interface SignRowProps {
  /** The signs of the round, in its order. */
  signs: readonly StoredRoadSign[];
  records: SignFacts['records'];
  /** The sign that the learner reads about now, which comes to the front. */
  shown: string | undefined;
  onOpen: (signId: string) => void;
}

export function SignRow({ signs, records, shown, onOpen }: SignRowProps) {
  const { width, fontScale } = useWindowDimensions();
  const fit = useFit();
  const step = size.step * fit;
  // The first sign of the round stands in front, between the last ones and those that follow it.
  const before = Math.min(2, Math.floor((signs.length - 1) / 2));
  const row = before === 0 ? signs : [...signs.slice(-before), ...signs.slice(0, -before)];
  const list = useRef<ScrollViewInstance>(null);
  const [gone] = useState(() => new Animated.Value(before * step, { useNativeDriver: true }));
  const [follow] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { x: gone } } }], { useNativeDriver: true }),
  );
  // First the signs that show, and then those out of sight.
  const near = useDeferredValue(row.length, before + 3);

  const at = row.findIndex(({ id }) => id === shown);
  useEffect(() => {
    if (at >= 0) list.current?.scrollTo({ x: at * step, animated: false });
  }, [at, step]);

  return (
    <Animated.ScrollView
      ref={list}
      horizontal
      contentOffset={{ x: before * step, y: 0 }}
      snapToInterval={step}
      decelerationRate="fast"
      showsHorizontalScrollIndicator={false}
      overScrollMode="never"
      scrollEventThrottle={16}
      onScroll={follow}
      style={[
        styles.row,
        { height: (size.name + nameLines.count * nameLines.height * fontScale) * fit },
      ]}
      contentContainerStyle={{ paddingHorizontal: (width - step) / 2 }}
      testID="signs-next"
    >
      {row.map((sign, index) => (
        <View key={sign.id} style={{ width: step }}>
          {index < near ? (
            <StandingSign
              sign={sign}
              state={records.get(sign.id)?.state ?? 'new'}
              index={index}
              gone={gone}
              onPress={() => {
                onOpen(sign.id);
              }}
            />
          ) : null}
        </View>
      ))}
    </Animated.ScrollView>
  );
}

interface StandingSignProps {
  sign: StoredRoadSign;
  state: Parameters<ReturnType<typeof useSignStateWord>>[0];
  /** Its place in the row, counted from 0. */
  index: number;
  /** How far the row has scrolled, in dp. */
  gone: Animated.Value;
  onPress: () => void;
}

/** One sign of the row on its post, and its name under it, which shows while it stands in front. */
function StandingSign({ sign, state, index, gone, onPress }: StandingSignProps) {
  const { language } = useLanguage();
  const { width } = useWindowDimensions();
  const fit = useFit();
  const sink = useSink();
  const stateWord = useSignStateWord();
  const name = textIn(sign.name, language);
  const step = size.step * fit;
  const [wide, high] = size.room;
  const post = size.foot - size.middle;
  const grounded = onTheGround(sign);
  const down = grounded ? post - signSize(sign, size.room).height / 2 : 0;
  const words = width - 2 * pageMargin * fit;

  const inputRange = places.map((place) => (index + place) * step);
  const along = (of: (far: number) => number) =>
    gone.interpolate({
      inputRange,
      outputRange: places.map((place) => of(-place)),
      extrapolate: 'clamp',
    });
  return (
    <>
      <Animated.View
        // The phone draws a sign once, and then turns that picture of it.
        renderToHardwareTextureAndroid
        pointerEvents="box-none"
        style={[
          styles.at,
          {
            start: ((size.step - breadth) / 2) * fit,
            top: (size.middle - reach) * fit,
            width: breadth * fit,
            height: 2 * reach * fit,
            transform: [
              { perspective: eyes * fit },
              { translateX: along((far) => (standing(far).side - far) * step) },
              {
                rotateY: gone.interpolate({
                  inputRange,
                  outputRange: places.map((place) => `${String(standing(-place).turn)}rad`),
                  extrapolate: 'clamp',
                }),
              },
              { scale: along((far) => standing(far).size) },
            ],
          },
        ]}
      >
        <Image
          source={foot}
          fadeDuration={0}
          style={[
            styles.at,
            {
              start: ((breadth - size.shadow[0]) / 2) * fit,
              top: (reach + post - size.shadow[1] / 2) * fit,
              width: size.shadow[0] * fit,
              height: size.shadow[1] * fit,
            },
          ]}
        />
        {grounded ? null : (
          <View
            style={[
              styles.at,
              styles.post,
              {
                start: ((breadth - size.post) / 2) * fit,
                top: reach * fit,
                width: size.post * fit,
                height: post * fit,
              },
            ]}
          />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name.text}, ${stateWord(state)}`}
          accessibilityLanguage={name.language}
          onPress={onPress}
          onPressIn={sink.onPressIn}
          onPressOut={sink.onPressOut}
          style={[
            styles.at,
            {
              start: ((breadth - wide) / 2) * fit,
              top: (reach + down - high / 2) * fit,
              width: wide * fit,
              height: high * fit,
            },
          ]}
          testID={`signs-next-${sign.id}`}
        >
          <Animated.View style={[styles.sign, sink.style]}>
            <SignPicture sign={sign} room={size.room} />
          </Animated.View>
        </Pressable>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.at,
          {
            start: (step - words) / 2,
            top: size.name * fit,
            width: words,
            opacity: along((far) => standing(far).name),
          },
        ]}
      >
        <ContentText language={name.language} numberOfLines={nameLines.count} style={styles.name}>
          {name.text}
        </ContentText>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  // The next sign stands to the right in every language, as the row scrolls.
  row: { direction: 'ltr' },
  at: { position: 'absolute' },
  sign: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  post: {
    experimental_backgroundImage:
      'linear-gradient(90deg, #8f9bab, #d9dfe6 32%, #b3bcc8 62%, #8b96a6)',
  },
  name: {
    fontSize: 17,
    lineHeight: nameLines.height,
    fontWeight: '600',
    textAlign: 'center',
  },
});
