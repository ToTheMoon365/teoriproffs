// A page of a check with a picture as in the lesson (S41, D-242): the picture stands over
// the words without a frame and under a clear bar, and fades as the page goes up.
import type { ReactNode, RefObject } from 'react';
import {
  Animated,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFit } from '../../design/fit';
import type { ShownText } from '../../i18n/contentText';
import { day } from '../read/looks';
import { useGlideTo } from '../take/glide';
import { Melt, namesOf, StagePicture } from '../take/StagePicture';
import type { Shot, Take } from '../take/take';

import type { PageScroll } from './pageScroll';

/**
 * How the picture leaves as the page goes up, in shares of its height: it fades and goes
 * slower than the words, so that no half of it is left under the bar. The words come over
 * its foot only, where it has melted into the page already.
 */
const leaves = { from: 0.1, to: 0.52, slower: 0.4 } as const;
/** When what scrolls up begins to fade away under the bar, and when all of it does. */
const strip = { from: 0.1, to: 0.42 } as const;

/** What the picture of a page shows. */
interface PagePicture {
  readonly take: Take;
  readonly shot: Shot;
  /** The shot that the page opens with, from which the picture glides to its own. */
  readonly first?: Shot | undefined;
  /** The shot after this one, which is there before one comes to it. */
  readonly next?: Shot | undefined;
  /** What one sees, for screen readers. They leave out a picture that only sets the mood. */
  readonly alt?: ShownText;
  /** Whether the picture before was out of sight when this one came. */
  readonly unseen?: boolean;
}

/** How far down the bar with the way out reaches, in dp. The picture begins under it. */
const barDeep = 54;

/** How high the picture of a page is, with its room under the bar. */
export function useStage(): number {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const fit = useFit();
  return Math.round(Math.min(top + barDeep * fit + (height - top) * 0.27, width * 1.1));
}

/** Whether the page has gone so far up that more of the picture is gone than there. */
export function isUnseen(up: number, stage: number): boolean {
  return up > ((leaves.from + leaves.to) / 2) * stage;
}

export function PicturePage({
  picture,
  bar,
  scroll: { at, follows },
  page,
  still,
  onContentSizeChange,
  children,
}: {
  picture: PagePicture;
  bar: ReactNode;
  scroll: PageScroll;
  page?: RefObject<ScrollViewInstance | null>;
  still: boolean;
  onContentSizeChange?: () => void;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const fit = useFit();
  const stage = useStage();
  const goes = (from: number, to: number, value: [number, number]) =>
    at.interpolate({
      inputRange: [stage * from, stage * to],
      outputRange: value,
      extrapolate: 'clamp',
    });
  const leaving = {
    opacity: goes(leaves.from, leaves.to, [1, 0]),
    transform: [{ translateY: goes(0, 1, [0, stage * leaves.slower]) }],
  };
  return (
    <>
      <Animated.ScrollView
        ref={page}
        onScroll={follows}
        scrollEventThrottle={16}
        onContentSizeChange={onContentSizeChange}
      >
        <Animated.View style={leaving}>
          <Picture
            {...picture}
            sight={{ width, height: stage, top: top + barDeep * fit, foot: stage * 0.93 }}
            still={still}
          />
        </Animated.View>
        {children}
      </Animated.ScrollView>
      <Animated.View
        pointerEvents="none"
        style={[styles.over, { opacity: goes(strip.from, strip.to, [0, 1]) }]}
      >
        <Melt colour={day.ground} width={width} top={0} deep={top + 76 * fit} stops={underBar} />
      </Animated.View>
      <View style={styles.over} pointerEvents="box-none">
        {bar}
      </View>
    </>
  );
}

function Picture({
  take,
  shot,
  first,
  next,
  alt,
  unseen = false,
  sight,
  still,
}: PagePicture & { sight: Parameters<typeof useGlideTo>[1]['sight']; still: boolean }) {
  const glide = useGlideTo(shot, { first, sight, still, unseen });
  const held = [glide.from, glide.to, ...(next === undefined ? [] : [next])];
  return (
    <View
      accessible={alt !== undefined}
      accessibilityElementsHidden={alt === undefined}
      importantForAccessibility={alt === undefined ? 'no-hide-descendants' : 'auto'}
      accessibilityRole="image"
      accessibilityLabel={alt?.text}
      accessibilityLanguage={alt?.language}
      testID="check-picture"
    >
      <StagePicture
        take={take}
        names={namesOf(take, held)}
        glide={glide}
        sight={sight}
        ground={day.ground}
        melts={{ top: 0, foot: 0.14 }}
      />
    </View>
  );
}

/** How much of the page lies over the words under the bar, from the top of the phone down. */
const underBar = [
  [0, 1],
  [0.62, 0.94],
  [0.82, 0.5],
  [1, 0],
] as const;

const styles = StyleSheet.create({
  over: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
});
