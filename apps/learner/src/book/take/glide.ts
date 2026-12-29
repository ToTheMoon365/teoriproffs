// When the picture of a lesson turns to its next shot (D-242). The scroll only says which
// shot the reader has come to. The glide there is its own, so that it is as soft for who
// flings the page as for who reads line by line.
import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

import { gone, lengthOf, soft, type Sight } from './camera';
import type { Shot } from './take';

/** The picture turns to a shot as one scrolls past a place. */
export interface Turn {
  readonly shot: Shot;
  readonly at: number;
}

/** A glide from one shot to another, and how much of it is done, from 0 to 1. */
export interface Glide {
  readonly from: Shot;
  readonly to: Shot;
  readonly share: Animated.Value;
}

/**
 * The glides of a picture, one after the other. A glide always comes to its end, however
 * fast one scrolls, and the next goes straight to where the reader has come by then.
 */
export function useGlide({
  first,
  turns,
  scroll,
  place,
  sight,
  still,
}: {
  first: Shot;
  turns: readonly Turn[];
  scroll: Animated.Value;
  /** Where the scroll was when the picture came near. */
  place: number;
  sight: Sight;
  /** Whether the picture changes at once, for who has asked for less motion. */
  still: boolean;
}): Glide {
  const shotAt = (at: number) => turns.filter((turn) => at >= turn.at).at(-1)?.shot ?? first;
  const [glide, setGlide] = useState<Glide>(() => {
    const shot = shotAt(place);
    return { from: shot, to: shot, share: new Animated.Value(1) };
  });
  const now = useRef(place);
  const glides = useRef(false);

  // After each drawing it looks again, because the words may have got new places.
  useEffect(() => {
    const goOn = () => {
      const to = shotAt(now.current);
      if (glides.current || to === glide.to) return;
      glides.current = true;
      setGlide({ from: glide.to, to, share: new Animated.Value(0) });
    };
    goOn();
    const listener = scroll.addListener(({ value }) => {
      now.current = value;
      goOn();
    });
    return () => {
      scroll.removeListener(listener);
    };
  });

  useRun(glide, sight, still, () => {
    glides.current = false;
    // Who scrolled on meanwhile has come to another shot, and the next drawing sees that.
    setGlide((before) => ({ ...before }));
  });
  return glide;
}

/**
 * The glide to the shot of a page that shows one at a time, such as a question of a check.
 * When the picture is out of sight as the shot changes, the one before never comes back.
 *
 * @param first the shot that the page opens with, when it is not its own.
 */
export function useGlideTo(
  shot: Shot,
  {
    first = shot,
    sight,
    still,
    unseen,
  }: { first?: Shot | undefined; sight: Sight; still: boolean; unseen: boolean },
): Glide {
  const [glide, setGlide] = useState<Glide>(() => ({
    from: first,
    to: first,
    share: new Animated.Value(1),
  }));
  if (glide.to !== shot) {
    const share = new Animated.Value(unseen ? gone : 0);
    setGlide({ from: glide.to, to: shot, share });
  }
  useRun(glide, sight, still);
  return glide;
}

/** Lets each glide go once, with the sizes that it began with. */
function useRun(
  { from, to, share }: Glide,
  sight: Sight,
  still: boolean,
  onEnd?: () => void,
): void {
  useEffect(() => {
    if (from === to) return undefined;
    const run = Animated.timing(share, {
      toValue: 1,
      duration: still ? 0 : lengthOf(from, to, sight),
      easing: soft,
      useNativeDriver: true,
      isInteraction: false,
    });
    run.start(({ finished }) => {
      if (finished) onEnd?.();
    });
    return () => {
      run.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [share]);
}
