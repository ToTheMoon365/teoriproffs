// When the picture of a lesson turns to its next shot (D-242). The scroll says which shot
// the reader has come to, and the picture goes there at once in a soft way of its own: it
// never waits for the way before to end, and who scrolls back gets the picture back. It
// never rests half way, wherever the finger does.
import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

import { farBetween, type Sight } from './camera';
import type { Shot } from './take';

/** The picture turns to a shot as one scrolls past a place. */
export interface Turn {
  readonly shot: Shot;
  readonly at: number;
}

/** What a picture shows along the scroll. */
export interface Turning {
  readonly first: Shot;
  readonly turns: readonly Turn[];
}

/** How far one scrolls back before the picture does, in dp, so that a finger that rests never makes it tremble. */
const back = 16;

/**
 * How quickly the picture goes: most of the way in a third of a second when it only becomes
 * another one, and in half a second when the camera goes far.
 */
const pace = { quick: 15, calm: 9, far: 0.9 } as const;

/** The shot that the reader has come to, 0 for the first one, when the picture is at `now`. */
export function shotAt(turns: readonly Turn[], scroll: number, now: number): number {
  const passed = (place: number) => turns.filter(({ at }) => at <= place).length;
  return Math.max(passed(scroll), Math.min(now, passed(scroll + back)));
}

/** Goes to a shot from wherever the picture is, without a step and without going past it. */
function goTo(
  point: Animated.Value,
  to: number,
  { far, still }: { far: number; still: boolean },
): Animated.CompositeAnimation | undefined {
  if (still) {
    point.setValue(to);
    return undefined;
  }
  const speed = pace.quick + (pace.calm - pace.quick) * Math.min(far / pace.far, 1);
  const way = Animated.spring(point, {
    toValue: to,
    stiffness: speed ** 2,
    damping: 2 * speed,
    mass: 1,
    overshootClamping: true,
    restDisplacementThreshold: 0.004,
    restSpeedThreshold: 0.04,
    useNativeDriver: true,
    isInteraction: false,
  });
  way.start();
  return way;
}

/**
 * How far each picture of a page has come through its shots: 0 at the first, 1 at the next,
 * and so on. Nothing is drawn anew as they turn.
 */
export function useTurns(
  pictures: readonly (Turning | undefined)[],
  { scroll, sight, still }: { scroll: Animated.Value; sight: Sight; still: boolean },
): readonly Animated.Value[] {
  // The pictures of a page never change places.
  const [points] = useState(() => pictures.map(() => new Animated.Value(0)));
  const now = useRef(0);
  const shown = useRef<readonly number[]>(pictures.map(() => 0));

  // After each drawing it looks again, because the words may have got new places.
  useEffect(() => {
    const follow = () => {
      shown.current = pictures.map((picture, i) => {
        const from = shown.current[i] ?? 0;
        const point = points[i];
        if (picture === undefined || point === undefined) return from;
        const to = shotAt(picture.turns, now.current, from);
        if (to === from) return from;
        const shots = [picture.first, ...picture.turns.map(({ shot }) => shot)];
        const way = shots.slice(Math.min(from, to), Math.max(from, to) + 1);
        const far = Math.max(
          ...way.map((shot, j) => (j === 0 ? 0 : farBetween(way[j - 1] ?? shot, shot, sight))),
        );
        goTo(point, to, { far, still });
        return to;
      });
    };
    follow();
    const listener = scroll.addListener(({ value }) => {
      now.current = value;
      follow();
    });
    return () => {
      scroll.removeListener(listener);
    };
  });
  return points;
}

/** The way of a page that shows one shot at a time, such as a question of a check. */
export interface Glide {
  readonly from: Shot;
  readonly to: Shot;
  /** From 0 at the one to 1 at the other. */
  readonly point: Animated.Value;
}

/**
 * The way to the shot of such a page. When the picture is out of sight as the shot changes,
 * the one before never comes back.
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
    point: new Animated.Value(1),
  }));
  if (glide.to !== shot)
    setGlide({ from: glide.to, to: shot, point: new Animated.Value(unseen ? 1 : 0) });
  const { from, to, point } = glide;

  useEffect(() => {
    if (from === to) return undefined;
    // With the sizes that it began with.
    const way = goTo(point, 1, { far: farBetween(from, to, sight), still });
    return () => {
      way?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [point]);
  return glide;
}
