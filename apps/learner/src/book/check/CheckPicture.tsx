// The picture over a question of a check (S41, D-242): as large as the one of the lesson,
// at the same place, and with the same soft glide from one question to the next.
import { Animated } from 'react-native';

import type { ShownText } from '../../i18n/contentText';
import { day } from '../read/looks';
import { useGlideTo } from '../take/glide';
import { questionTake } from '../take/questions';
import { namesOf, StagePicture } from '../take/StagePicture';
import type { Shot } from '../take/take';

/**
 * How the picture leaves as the page goes up, in shares of its height: it fades and goes
 * slower than the words, so that no half of it is left under the bar. The words come over
 * its foot only, where it has melted into the page already.
 */
const leaves = { from: 0.1, to: 0.52, slower: 0.4 } as const;

/** Whether the page has gone so far up that more of the picture is gone than there. */
export function isUnseen(scroll: number, height: number): boolean {
  return scroll > ((leaves.from + leaves.to) / 2) * height;
}

export function CheckPicture({
  shot,
  next,
  alt,
  width,
  height,
  top,
  scroll,
  unseen,
  still,
}: {
  shot: Shot;
  /** The shot of the question after this one, which is there before one comes to it. */
  next: Shot | undefined;
  alt: ShownText;
  width: number;
  height: number;
  /** How much of it lies under the bar. */
  top: number;
  scroll: Animated.Value;
  /** Whether the picture before was out of sight when this question came. */
  unseen: boolean;
  still: boolean;
}) {
  const sight = { width, height, top, foot: height * 0.88 };
  const glide = useGlideTo(shot, { sight, still, unseen });
  const held = next === undefined ? [glide.from, glide.to] : [glide.from, glide.to, next];
  const opacity = scroll.interpolate({
    inputRange: [height * leaves.from, height * leaves.to],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const translateY = scroll.interpolate({
    inputRange: [0, height],
    outputRange: [0, height * leaves.slower],
    extrapolate: 'clamp',
  });
  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={alt.text}
      accessibilityLanguage={alt.language}
      style={{ opacity, transform: [{ translateY }] }}
      testID="check-picture"
    >
      <StagePicture
        take={questionTake}
        names={namesOf(questionTake, held)}
        glide={glide}
        sight={sight}
        ground={day.ground}
      />
    </Animated.View>
  );
}
