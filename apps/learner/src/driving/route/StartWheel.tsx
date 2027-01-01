// The button that starts a drive, at the foot of the door of Övningskörning
// (EP-024, WP-258). A steering wheel lies on its end, the same as on the page
// while they drive (record/Wheel.tsx). It flies here from its sign on Home, and
// turns a little under the finger.
import { useState } from 'react';
import { Animated, Image, StyleSheet } from 'react-native';

import wheel from '../../../assets/driving/wheel-small.webp';
import { useFit } from '../../design/fit';
import { goHeight } from '../../design/GoButton';
import { pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import type { Arrival, Landing } from '../../part/arrival';
import { Foot } from '../../part/Foot';
import { native } from '../../part/motion';
import { rooms } from '../../part/rooms';

/** How wide the wheel is on the button, in dp at a fit of 1, a little more than the button is high. */
const wide = 70;
/** The wheel in its picture, which is a square of 384: how wide it is there, and how far its middle is from that of the picture. */
const drawn = { square: 384, wide: 353, x: -0.5, y: -14.5 } as const;
/** The picture of the wheel on its sign, which is a square of 192: how wide the wheel is there. */
const onSign = { square: 192, wide: 167 } as const;

/** The wheel with its middle so far from the corner of what it lies in, in dp. */
function wheelStyle(fit: number, middle: number) {
  const scale = (wide * fit) / drawn.wide;
  const side = drawn.square * scale;
  return {
    left: middle - side / 2 - drawn.x * scale,
    top: middle - side / 2 - drawn.y * scale,
    width: side,
    height: side,
  };
}

/** How the wheel of the sign lands on the button, in dp of the screen. */
export function wheelLands(
  screen: { width: number; height: number },
  bottom: number,
  fit: number,
  isRtl: boolean,
): Landing {
  const x = (pageMargin + goHeight / 2) * fit;
  return {
    foot: {
      x: isRtl ? screen.width - x : x,
      y: screen.height - bottom - (rooms.under + goHeight / 2) * fit,
    },
    square: { x: 0, y: 0, side: (wide * fit * onSign.square) / onSign.wide },
    // What flies is drawn round the middle of a view of 2 by 2 dp.
    thing: <Image source={wheel} style={[styles.wheel, wheelStyle(fit, 1)]} fadeDuration={0} />,
  };
}

interface StartFootProps {
  label: string;
  /** How much shows of the wheel, which is not on the button while it still flies. */
  stands: Arrival['stands'] | undefined;
  onPress: () => void;
}

export function StartFoot({ label, stands = always, onPress }: StartFootProps) {
  const fit = useFit();
  const [turn] = useState(() => native(0));
  return (
    <Foot
      look={partColours.drive}
      on
      label={label}
      thing={
        <Animated.Image
          source={wheel}
          fadeDuration={0}
          style={[
            styles.wheel,
            wheelStyle(fit, 0),
            {
              opacity: stands,
              transform: [
                {
                  rotate: turn.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '-26deg'],
                  }),
                },
              ],
            },
          ]}
        />
      }
      onPress={onPress}
      onHold={(held) => {
        Animated.spring(turn, {
          toValue: held ? 1 : 0,
          ...(held ? { damping: 14, stiffness: 160 } : { damping: 9, stiffness: 90 }),
          useNativeDriver: true,
        }).start();
      }}
      testID="drive"
    />
  );
}

const always = native(1).interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

const styles = StyleSheet.create({
  // The mark in its hub lies a little over the middle of the picture.
  wheel: { position: 'absolute', transformOrigin: ['50%', '48.7%', 0] },
});
