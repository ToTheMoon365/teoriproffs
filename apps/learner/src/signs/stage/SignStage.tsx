// The road signs of Vägmärken on their posts along the road (S18, WP-258), all
// in one long row. One of them stands in front, and it is the one to learn. A
// finger draws the next one forward, and a tap on the faint one at the side
// does too. The ground goes with them, and only the signs near the front are
// there at all.
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import groundLines from '../../../assets/signs/ground.webp';
import { Pressable } from '../../design/Pressable';
import { textIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import type { RowSign } from '../signFacts';
import { signAspect } from '../SignPicture';

import { farthest, keyAt, signAt } from './row';
import { SignOnPost } from './SignOnPost';
import { eased, ground, landing, plateOf, stage, waysOf } from './standing';
import { angle, turnsRound } from './turns';
import { stride, type Moving, type Seen, type StageValues } from './useStage';

/** How much shows of the lines on the ground, which are never what the eye goes to. */
const calmGround = 0.5;
/** How far to each side of the sign in front a tap goes to no other sign, in dp on a stage of size 1. */
const touchFree = 118;

type Ways = ReturnType<typeof waysOf>;

interface SignStageProps {
  /** What moves on it (useStage). */
  moving: Moving;
  /** How much shows of the sign that flies here from Home, which is out of sight on its way. */
  stands: Animated.AnimatedInterpolation<number> | undefined;
  /** The ID of that sign. */
  home: string | undefined;
  /** The width of the page, how far down on the stage the foot of the sign in front is, and the size of the stage against the sketch. */
  width: number;
  foot: number;
  size: number;
  /** A tap on the sign in front. */
  onFront: () => void;
}

export function SignStage({ moving, stands, home, width, foot, size, onFront }: SignStageProps) {
  const { list, finger, values, follow, row, front, there, turn, seen, walk } = moving;
  const ways = waysOf(size);
  const signs: { key: string; item: RowSign; index: number; role: Role }[] = [];
  for (let index = there.from; index <= there.to; index += 1) {
    const item = signAt(row, index);
    if (item === undefined) continue;
    const role = index === front && turn !== undefined ? turn.front : 'row';
    signs.push({ key: keyAt(row, index), item, index, role });
  }
  if (turn?.other !== undefined) {
    const role = turn.front === 'comes' ? 'leaves' : 'comes';
    signs.push({ ...turn.other, index: front, role });
  }
  return (
    <View style={{ height: foot + stage.under * size }}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.at, { left: width / 2, top: foot }]}
      >
        <Ground values={values} size={size} />
        {signs.map(({ key, item, index, role }) => (
          <SignInRow
            key={key}
            item={item}
            index={index}
            role={role}
            seen={index === front ? seen : undefined}
            stands={item.sign.id === home && index === front ? stands : undefined}
            values={values}
            ways={ways}
            size={size}
          />
        ))}
      </View>
      {/* An empty list, which only says to the phone's native driver how far the row has gone. */}
      <View style={styles.row}>
        <Animated.ScrollView
          ref={list}
          horizontal
          pointerEvents="none"
          contentOffset={{ x: (front + farthest) * stride, y: 0 }}
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          overScrollMode="never"
          scrollEventThrottle={1}
          onScroll={follow}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.list}
          contentContainerStyle={{ width: 2 * farthest * stride }}
        />
      </View>
      <GestureDetector gesture={finger}>
        <View style={[StyleSheet.absoluteFill, styles.row]} testID="signs-row">
          {/* Screen readers have the button under its words. */}
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={onFront}
            style={[
              styles.at,
              {
                left: width / 2 - touchFree * size,
                right: width / 2 - touchFree * size,
                top: 0,
                bottom: 0,
              },
            ]}
            testID="sign-in-front"
          />
          {([-1, 1] as const).map((by) => {
            const item = signAt(row, front + by);
            return item === undefined ? null : (
              <SignTouch
                key={by}
                item={item}
                by={by}
                width={width / 2 - touchFree * size}
                onPress={walk}
              />
            );
          })}
        </View>
      </GestureDetector>
    </View>
  );
}

/** What a sign does now: it stands in the row, turns away from the learner, or hangs on the back of the one that does. */
type Role = 'row' | 'leaves' | 'comes';

/** The place where a finger takes the sign before the one in front or after it, which is empty: the sign is drawn under it. */
const SignTouch = memo(function SignTouch({
  item: { sign },
  by,
  width,
  onPress,
}: {
  item: RowSign;
  by: -1 | 1;
  width: number;
  onPress: (by: -1 | 1) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const name = textIn(sign.name, language);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t(by < 0 ? 'exam.previous' : 'exam.next')}, ${name.text}`}
      accessibilityLanguage={name.language}
      onPress={() => {
        onPress(by);
      }}
      style={[styles.at, { [by < 0 ? 'left' : 'right']: 0, top: 0, bottom: 0, width }]}
      testID={by < 0 ? 'sign-previous' : 'sign-next'}
    />
  );
});

/** A number that goes with how far a sign has come to its place. */
const parts = 16;
const along = (enter: Animated.Value, of: (at: number) => number) => {
  const shares = Array.from({ length: parts + 1 }, (_, part) => part / parts);
  return enter.interpolate({ inputRange: shares, outputRange: shares.map(of) });
};

interface SignInRowProps {
  item: RowSign;
  /** Its place in the row. */
  index: number;
  role: Role;
  /** Where on the poster it comes from or goes to, while it does. */
  seen: Seen | undefined;
  /** How much shows of it, for the sign that comes from Home. */
  stands: Animated.AnimatedInterpolation<number> | undefined;
  values: StageValues;
  ways: Ways;
  size: number;
}

/** One sign of the row, as large and as far away as the row says. */
const SignInRow = memo(function SignInRow({
  item: { sign },
  index,
  role,
  seen,
  stands,
  values: { at, others, spin, enter },
  ways,
  size,
}: SignInRowProps) {
  // While the sign in front turns round, both of the two stand in front, wherever the row is.
  const far = role === 'row' ? Animated.subtract(index, at) : Animated.multiply(spin, 0);
  const inFront = far.interpolate(ways.front);
  const { shown, turned } =
    role === 'row'
      ? {
          shown: Animated.multiply(
            far.interpolate(ways.shown),
            Animated.add(others, Animated.multiply(inFront, Animated.subtract(1, others))),
          ),
          turned: far.interpolate(ways.turn),
        }
      : turnsRound(spin, role === 'comes');
  const plate = plateOf(sign, signAspect(sign));
  const short = plate.kind === 'post' ? landing.short * size : 0;
  return (
    <Animated.View
      style={[
        styles.at,
        styles.foot,
        {
          opacity: stands === undefined ? shown : Animated.multiply(shown, stands),
          // eslint-disable-next-line expo/prefer-box-shadow -- it gives no shadow, but lays the nearer sign over the others
          elevation: far.interpolate(ways.over),
          transform:
            seen === undefined
              ? [
                  {
                    translateX: Animated.add(
                      far.interpolate(ways.x),
                      Animated.multiply(far.interpolate(ways.out), Animated.subtract(1, others)),
                    ),
                  },
                  { translateY: far.interpolate(ways.y) },
                  { scale: far.interpolate(ways.size) },
                ]
              : from(seen, plate, size, enter),
        },
      ]}
    >
      <SignOnPost
        sign={sign}
        size={size}
        turn={angle(
          stands === undefined
            ? turned
            : Animated.add(
                turned,
                Animated.multiply(
                  inFront,
                  enter.interpolate({ inputRange: [0, 1], outputRange: [landing.turn, 0] }),
                ),
              ),
        )}
        small={seen !== undefined}
        {...(seen === undefined
          ? stands === undefined
            ? {}
            : {
                // On its way from Home, the sign has a short post that grows down to the ground.
                lifted: along(enter, (at) => -short * (1 - eased(0, 0.5, at))),
                shaded: along(enter, (at) => eased(0.1, 0.6, at)),
              }
          : {
              // On its way from the poster it has none, and the post comes down from behind it.
              lifted: along(enter, (at) => -plate.post * size * (1 - eased(0.5, 1, at))),
              shaded: along(enter, (at) => eased(0.75, 1, at)),
            })}
      />
    </Animated.View>
  );
});

/** How a sign goes between its place on the poster and its post, round its foot. */
function from(
  { x, y, width }: Seen,
  plate: ReturnType<typeof plateOf>,
  size: number,
  enter: Animated.Value,
) {
  const small = width / (plate.width * size);
  const between = (first: number, last: number) =>
    enter.interpolate({ inputRange: [0, 1], outputRange: [first, last] });
  return [
    { translateX: between(x, 0) },
    { translateY: between(y + plate.middle * size * small, 0) },
    { scale: between(small, 1) },
  ];
}

/** The contour lines on the ground, which go past with the signs. */
export const Ground = memo(function Ground({
  values: { at, others },
  size,
}: {
  values: Pick<StageValues, 'others'> & { at: StageValues['at'] | Animated.Value };
  size: number;
}) {
  const { picture, period, stride: step } = ground;
  return (
    <Animated.View
      style={[
        styles.at,
        styles.foot,
        {
          opacity: Animated.multiply(others, calmGround),
          transform: [
            { perspective: ground.eyes * size },
            { rotateX: `${ground.tilt.toFixed(4)}rad` },
          ],
        },
      ]}
    >
      <Animated.Image
        source={groundLines}
        fadeDuration={0}
        resizeMode="stretch"
        style={[
          styles.at,
          {
            left: 1 - picture.x * size,
            top: 1 - picture.y * size,
            width: picture.width * size,
            height: picture.height * size,
            transform: [
              {
                translateX: Animated.modulo(Animated.multiply(at, step), period).interpolate({
                  inputRange: [0, period],
                  outputRange: [0, -period * size],
                }),
              },
            ],
          },
        ]}
      />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // The next sign stands to the right in every language, as the row goes.
  row: { direction: 'ltr' },
  at: { position: 'absolute' },
  list: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  // Everything of a sign is placed from its foot, round which it gets larger and smaller.
  foot: { left: -1, top: -1, width: 2, height: 2 },
});
