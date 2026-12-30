// The signpost beside the road (WP-257): six boards on one post, one for each
// part of the app, large enough for a thumb. Each turns round the post into
// view, one after the other.
import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import practice from '../../../assets/homeTrial/mist/board-2.webp';
import book from '../../../assets/homeTrial/mist/board-0.webp';
import signs from '../../../assets/homeTrial/mist/board-1.webp';
import exam from '../../../assets/homeTrial/mist/board-3.webp';
import sim from '../../../assets/homeTrial/mist/board-4.webp';
import drive from '../../../assets/homeTrial/mist/board-5.webp';
import post from '../../../assets/homeTrial/mist/post.webp';
import type { Lock } from '../../access/locks';
import { LockMark } from '../../book/StateSymbol';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { QuietButton } from '../BigButton';
import { placeNames, places, type Place } from '../facts';
import { inks, type NewHomeProps } from '../newHome';
import { useStage } from '../stage';
import { useFoot } from '../useFoot';

const boards: Readonly<Record<Place, number>> = { book, signs, practice, exam, sim, drive };

/** The middle of the post, and a board on it, in dp of the stage. */
const middle = 196.5;
const board = { width: 326, height: 68, top: 168, apart: 87 } as const;
/** The picture of a board lies round the board, as wide as the stage. */
const picture = { width: 393, height: 96, over: 14 } as const;

export function Signpost({
  shown,
  locks,
  onOpen,
  onBack,
}: Pick<NewHomeProps, 'locks' | 'onOpen'> & { shown: boolean; onBack: () => void }) {
  const stage = useStage();
  const fit = useFit();
  const foot = useFoot();
  const insets = useSafeAreaInsets();
  const { scale } = stage;
  const words = useSharedValue(0);
  const stands = useSharedValue(0);
  const rises = useSharedValue(1);
  useEffect(() => {
    words.set(
      shown ? withDelay(200, withTiming(1, { duration: 250 })) : withTiming(0, { duration: 100 }),
    );
    stands.set(
      shown ? withDelay(100, withTiming(1, { duration: 140 })) : withTiming(0, { duration: 140 }),
    );
    rises.set(
      withDelay(
        shown ? 100 : 0,
        withTiming(shown ? 0 : 1, { duration: 500, easing: Easing.bezier(0.2, 0.9, 0.25, 1) }),
      ),
    );
  }, [shown, words, stands, rises]);
  const wordsStyle = useAnimatedStyle(() => ({ opacity: words.get() }));
  const postStyle = useAnimatedStyle(() => ({
    opacity: stands.get(),
    transform: [{ translateY: 40 * scale * rises.get() }],
  }));
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={shown ? 'box-none' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      testID="signpost"
    >
      <Animated.View
        style={[
          styles.placed,
          {
            left: stage.left + 172.5 * scale,
            top: stage.top + 100 * scale,
            width: 48 * scale,
            height: 650.3 * scale,
          },
          postStyle,
        ]}
        pointerEvents="none"
      >
        <Image source={post} style={styles.fill} resizeMode="stretch" />
      </Animated.View>
      <Animated.View
        style={[styles.placed, { left: 24 * fit, top: insets.top + 17 * fit }, wordsStyle]}
        pointerEvents="none"
      >
        <AppText accessibilityRole="header" style={styles.where}>
          Vart vill du?
        </AppText>
      </Animated.View>
      {places.map((place, index) =>
        locks[place] === 'hidden' ? null : (
          <Board
            key={place}
            place={place}
            index={index}
            shown={shown}
            lock={locks[place]}
            onPress={() => {
              onOpen(place);
            }}
          />
        ),
      )}
      <Animated.View
        style={[styles.placed, styles.back, { bottom: foot.bottom }, wordsStyle]}
        pointerEvents={shown ? 'auto' : 'none'}
      >
        <QuietButton label="Tillbaka" onPress={onBack} testID="signpost-back" />
      </Animated.View>
    </View>
  );
}

function Board({
  place,
  index,
  shown,
  lock,
  onPress,
}: {
  place: Place;
  index: number;
  shown: boolean;
  lock: Lock;
  onPress: () => void;
}) {
  const { scale, left, top } = useStage();
  const right = index % 2 === 0;
  const from = right ? 46.5 : 20.5;
  // From 1, when the board stands edge-on to the eye, to 0, when it faces it.
  const turned = useSharedValue(1);
  const seen = useSharedValue(0);
  const pushed = useSharedValue(0);
  useEffect(() => {
    const wait = 140 + 45 * index;
    turned.set(
      shown
        ? withDelay(
            wait,
            withTiming(0, { duration: 720, easing: Easing.bezier(0.2, 1.35, 0.35, 1) }),
          )
        : withTiming(1, { duration: 200, easing: Easing.bezier(0.5, 0, 0.8, 0.4) }),
    );
    seen.set(withDelay(shown ? wait : 40, withTiming(shown ? 1 : 0, { duration: 120 })));
  }, [shown, index, turned, seen]);
  const turnStyle = useAnimatedStyle(() => ({
    opacity: seen.get(),
    transform: [
      { perspective: 900 * scale },
      { rotateY: `${String((right ? -82 : 82) * turned.get())}deg` },
    ],
  }));
  const pushStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (right ? 9 : -9) * scale * pushed.get() }],
  }));
  const push = (to: number) => () => {
    pushed.set(withTiming(to, { duration: 160, easing: Easing.bezier(0.2, 0.9, 0.25, 1) }));
  };
  return (
    <Animated.View
      style={[
        styles.placed,
        {
          left: left + from * scale,
          top: top + (board.top + board.apart * index) * scale,
          width: board.width * scale,
          height: board.height * scale,
          transformOrigin: [(middle - from) * scale, '50%', 0],
        },
        turnStyle,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          lock === 'locked' ? `${placeNames[place]}, ingår i Hela vägen` : placeNames[place]
        }
        hitSlop={9 * scale}
        onPressIn={push(1)}
        onPressOut={push(0)}
        onPress={onPress}
        style={{ height: board.height * scale }}
        testID={`signpost-${place}`}
      >
        <Animated.View style={[styles.fill, pushStyle]}>
          <Image
            source={boards[place]}
            style={{
              position: 'absolute',
              left: -from * scale,
              top: -picture.over * scale,
              width: picture.width * scale,
              height: picture.height * scale,
            }}
            resizeMode="stretch"
          />
          {lock === 'locked' ? (
            <View style={[styles.lock, right ? { left: 14 * scale } : { right: 14 * scale }]}>
              <LockMark size={26} />
            </View>
          ) : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  placed: {
    position: 'absolute',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  where: {
    color: inks.title,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '600',
    letterSpacing: -0.9,
  },
  back: {
    left: 24,
    right: 24,
  },
  lock: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});
