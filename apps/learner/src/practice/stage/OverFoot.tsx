import { useState, type ReactNode } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { native } from '../../part/motion';

import { risingOf } from './passing';

/** In dp: out of sight, until its height is known. */
const farDown = 2000;

interface OverFootProps {
  /** The number of its question, and which one shows, as a number that the phone moves. */
  number: number;
  at: Animated.Value;
  shows: boolean;
  /** The height of the foot, in dp, on which it stands. */
  foot: number;
  /** What it holds, which tells how high it is. */
  children: (onHeight: (height: number) => void) => ReactNode;
}

/** What rises over the foot of the page as its question comes, and goes out with it, such as the explanation in the review of an exam (WP-258). */
export function OverFoot({ number, at, shows, foot, children }: OverFootProps) {
  const [{ height, opacity, translateY }] = useState(() => {
    const high = native(farDown);
    const { down, opacity: shown } = risingOf(number, at);
    return { height: high, opacity: shown, translateY: Animated.multiply(high, down) };
  });
  return (
    <Animated.View
      pointerEvents={shows ? 'box-none' : 'none'}
      accessibilityElementsHidden={!shows}
      importantForAccessibility={shows ? 'auto' : 'no-hide-descendants'}
      style={[StyleSheet.absoluteFill, { bottom: -foot, opacity, transform: [{ translateY }] }]}
    >
      {children((high) => {
        height.setValue(high);
      })}
    </Animated.View>
  );
}
