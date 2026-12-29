// The lamps to know by their looks (D-242), all at once with their names: they light
// up one after the other, as they do when one starts the car.
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, Mask, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import type { ShownText } from '../../i18n/contentText';

import { lampColours } from './lampColours';
import { lampColourOf, lampLine, lampShapes, type Lamp, type LampLine } from './lampShapes';
import { night } from './takeColours';

/** How many lamps stand beside each other, and how large each is, in dp. */
const across = 3;
const sizes = { lamp: 54, glow: 104, name: 14 } as const;
/** How long the lamps take to light up, in milliseconds, and how much of it each one takes. */
const lights = { for: 1300, each: 0.24, waits: 260 } as const;

export function LampWall({
  lamps,
  names,
  isNow,
}: {
  lamps: readonly Lamp[];
  names: readonly ShownText[];
  /** Whether one sees the wall now. The lamps light up then. */
  isNow: boolean;
}) {
  const fit = useFit();
  const still = useReducedMotion();
  const [clock] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!isNow) {
      clock.setValue(0);
      return undefined;
    }
    const run = Animated.timing(clock, {
      toValue: 1,
      delay: still ? 0 : lights.waits,
      duration: still ? 0 : lights.for,
      easing: (share) => share,
      useNativeDriver: true,
    });
    run.start();
    return () => {
      run.stop();
    };
  }, [clock, isNow, still]);
  return (
    <View style={[styles.wall, { rowGap: 12 * fit }]} testID="lamp-wall">
      {names.map(({ text, language }, i) => {
        const lamp = lamps[i];
        const begins = (i / names.length) * (1 - lights.each);
        const on = clock.interpolate({
          inputRange: [begins, begins + lights.each * 0.35, begins + lights.each],
          outputRange: [0, 1, 0.94],
          extrapolate: 'clamp',
        });
        return (
          <View key={text} style={styles.cell} accessible accessibilityLabel={text}>
            <View style={{ width: sizes.lamp * fit, height: sizes.lamp * fit }}>
              {lamp === undefined ? null : (
                <>
                  <LampSign
                    lamp={lamp}
                    colour="rgba(160, 184, 212, 0.13)"
                    size={sizes.lamp * fit}
                  />
                  <Animated.View style={[styles.lit, { opacity: on }]}>
                    <Glow colour={lampColours[lampColourOf[lamp]]} fit={fit} />
                    <LampSign
                      lamp={lamp}
                      colour={lampColours[lampColourOf[lamp]]}
                      size={sizes.lamp * fit}
                    />
                  </Animated.View>
                </>
              )}
            </View>
            <ContentText language={language} style={[styles.name, { marginTop: 5 * fit }]}>
              {text}
            </ContentText>
          </View>
        );
      })}
    </View>
  );
}

function Glow({ colour, fit }: { colour: string; fit: number }) {
  const [size, over] = [sizes.glow * fit, ((sizes.glow - sizes.lamp) / 2) * fit];
  const id = `glow${colour.slice(1)}`;
  return (
    <Svg width={size} height={size} style={{ position: 'absolute', left: -over, top: -over }}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colour} stopOpacity={0.34} />
          <Stop offset="0.45" stopColor={colour} stopOpacity={0.13} />
          <Stop offset="1" stopColor={colour} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

/** The symbol of a lamp, in one colour. */
export function LampSign({ lamp, colour, size }: { lamp: Lamp; colour: string; size: number }) {
  const lines: readonly LampLine[] = lampShapes[lamp];
  const cuts = lines.some(({ cut }) => cut === true);
  const draws = (ink: string, cut: string) =>
    lines.map(({ d, width, full, cut: isCut }) => {
      const paint = isCut === true ? cut : ink;
      return (
        <Path
          key={d}
          d={d}
          fill={full === true ? paint : 'none'}
          stroke={full === true ? 'none' : paint}
          strokeWidth={width ?? lampLine}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {cuts ? (
        <>
          <Defs>
            <Mask id={`cut-${lamp}`} maskUnits="userSpaceOnUse" width={64} height={64}>
              {draws('#ffffff', '#000000')}
            </Mask>
          </Defs>
          <Rect width={64} height={64} fill={colour} mask={`url(#cut-${lamp})`} />
        </>
      ) : (
        draws(colour, 'none')
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  wall: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  cell: {
    width: `${String(100 / across)}%`,
    alignItems: 'center',
  },
  lit: {
    ...StyleSheet.absoluteFill,
  },
  name: {
    color: night.text,
    fontSize: sizes.name,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
});
