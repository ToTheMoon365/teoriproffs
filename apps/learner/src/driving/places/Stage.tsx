// A take of a drive through a place (EP-024): the ground with everybody who moves
// on it, the light of where the driver looks, and a ring round whom one minds. The
// phone's own drawing moves all of it by one clock (useTake.ts), and React draws it
// only once.
import { memo, useId, useMemo } from 'react';
import { Animated, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Stop, SvgXml } from 'react-native-svg';

import { colours } from '../../design/tokens';

import {
  spriteOf,
  type Film,
  type Look,
  type Mark,
  type Mover,
  type Moves,
  type Person,
  type Spans,
} from './film';
import { coneOf } from './looks';

/** How long a light or a ring takes to come and to go, in milliseconds. */
const rise = 260;
/** The rings round a car, a person and a sign, in units, and how thick they are. */
const rings = { car: 25, person: 15, sign: 23, line: 3 };
/** So often a ring beats, in milliseconds, and how much it grows. */
const beat = { every: 420, grows: 1.09 };
/** The lamps at the corners of a car and the lights behind it, in units from its middle. */
const lamps = {
  car: { front: 13.6, back: -14.4, side: 6.6 },
  truck: { front: 30, back: -34, side: 8.6 },
  bus: { front: 36, back: -38, side: 9 },
  size: 5.2,
};
/** The shadow of whoever drives falls so far to the right and down, in units. */
const shade = { right: 3, down: 4 };

export const Stage = memo(function Stage({
  film,
  ground,
  size,
  clock,
}: {
  film: Film;
  ground: ImageSourcePropType;
  /** How wide and high the lens is, in dp. */
  size: number;
  clock: Animated.Value;
}) {
  const { span, box, camera, movers, people = [], looks, marks, time } = film;
  const unit = size / span;
  const [left = 0, top = 0, right = 0, bottom = 0] = box;
  const world = useMemo(
    () => ({
      // The take begins again without a leap that one sees.
      opacity: along(clock, [0, rise, time - rise, time], [0, 1, 1, 0]),
      transform: [
        { translateX: along(clock, camera.at, within(camera.x, size, unit)) },
        { translateY: along(clock, camera.at, within(camera.y, size, unit)) },
      ],
    }),
    [clock, camera, size, unit, time],
  );
  const ways = useMemo(
    () => movers.map((mover) => moves(clock, mover, unit)),
    [clock, movers, unit],
  );
  const walks = useMemo(
    () => people.map((person) => moves(clock, person, unit)),
    [clock, people, unit],
  );
  return (
    <Animated.View style={[styles.world, { width: size, height: size }, world]}>
      <Image
        source={ground}
        fadeDuration={0}
        style={at([0, 0], unit)(left, top, right - left, bottom - top)}
      />
      <View style={at([0, 0], unit)(shade.right, shade.down, 1, 1)}>
        {movers.map(({ is }, i) => (
          <Animated.View key={i} style={[round(halfOf(is), unit), ways[i]]}>
            <Shadow of={is} unit={unit} />
          </Animated.View>
        ))}
      </View>
      <Animated.View style={[round(sees, unit), ways.at(-1)]}>
        {looks.map(({ to, from, until }) => (
          <Animated.View
            key={`${to}-${String(from)}`}
            style={[StyleSheet.absoluteFill, { opacity: soft(clock, from, until) }]}
          >
            <Light to={to} unit={unit} />
          </Animated.View>
        ))}
      </Animated.View>
      {movers.map((mover, i) => (
        <Animated.View key={i} style={[round(halfOf(mover.is), unit), ways[i]]}>
          <Car of={mover} unit={unit} clock={clock} />
        </Animated.View>
      ))}
      {people.map((person, i) => (
        <Animated.View key={i} style={[round(body, unit), walks[i]]}>
          <Body of={person} unit={unit} clock={clock} />
        </Animated.View>
      ))}
      {marks.map((mark) => {
        const ring = <Ring of={mark} unit={unit} clock={clock} />;
        const key = `${mark.on}-${String(mark.from)}`;
        const half = [rings[mark.on], rings[mark.on]] as const;
        return mark.on === 'sign' ? (
          <View
            key={key}
            style={at([mark.x, mark.y], unit)(-half[0], -half[1], 2 * half[0], 2 * half[1])}
          >
            {ring}
          </View>
        ) : (
          <Animated.View
            key={key}
            style={[round(half, unit), (mark.on === 'car' ? ways : walks)[mark.who]]}
          >
            {ring}
          </Animated.View>
        );
      })}
    </Animated.View>
  );
});

type Pair = readonly [number, number];
/** Half of how wide and high the room of somebody who walks or cycles is, and of whatever the driver can see, in units. */
const body: Pair = [13, 8];
const sees: Pair = [160, 160];
const halfOf = (of: Mover['is']): Pair => {
  const [, , width = 0, height = 0] = spriteOf(of).box;
  return [width / 2, height / 2];
};
/** The place of something by units from a middle, which itself is so far from the corner. */
const at =
  ([x, y]: Pair, unit: number) =>
  (left: number, top: number, wide: number, high: number) =>
    ({
      position: 'absolute',
      left: (x + left) * unit,
      top: (y + top) * unit,
      width: wide * unit,
      height: high * unit,
    }) as const;
/** A room round the middle of the drawing, so that whatever is in it turns round its own middle. */
const round = ([wide, high]: Pair, unit: number) =>
  at([0, 0], unit)(-wide, -high, 2 * wide, 2 * high);

/** What goes evenly between the moments of a line, in numbers or, for a turn, in degrees. */
const along = (clock: Animated.Value, at: readonly number[], values: readonly number[]) =>
  clock.interpolate({ inputRange: [...at], outputRange: [...values], extrapolate: 'clamp' });
const turning = (clock: Animated.Value, at: readonly number[], degrees: readonly number[]) =>
  clock.interpolate({
    inputRange: [...at],
    outputRange: degrees.map((value) => `${String(value)}deg`),
    extrapolate: 'clamp',
  });

const moves = (clock: Animated.Value, { at, x, y, turn }: Moves, unit: number) => ({
  transform: [
    { translateX: along(clock, at, times(x, unit)) },
    { translateY: along(clock, at, times(y, unit)) },
    { rotate: turning(clock, at, turn) },
  ],
});
const times = (values: readonly number[], by: number) => values.map((value) => value * by);
/** How far the drawing is moved, so that what the camera looks at stands in the middle of the lens. */
const within = (values: readonly number[], size: number, unit: number) =>
  values.map((value) => size / 2 - value * unit);

/** Comes softly and goes softly. */
const soft = (clock: Animated.Value, from: number, until: number) =>
  along(clock, [from, from + rise, until - rise, until], [0, 1, 1, 0]);

/** Goes on and off at once, as a lamp does. */
const lit = (clock: Animated.Value, spans: Spans) =>
  along(
    clock,
    spans.flatMap((moment) => [moment - 1, moment]),
    spans.flatMap((_, i) => (i % 2 === 0 ? [0, 1] : [1, 0])),
  );

const isLong = (of: Mover['is']): of is 'truck' | 'bus' => of === 'truck' || of === 'bus';

function Shadow({ of, unit }: { of: Mover['is']; unit: number }) {
  const [x = 0, , width = 0, height = 0] = spriteOf(of).box;
  // The picture of a car has some air round it, and that of a train much before it.
  const [wide, high] = [of === 'train' ? 412 : width - 5, height - 5.6];
  return (
    <View
      style={[
        styles.shadow,
        at(halfOf(of), unit)(x + 2.5, -high / 2, wide, high),
        { borderRadius: 5 * unit },
      ]}
    />
  );
}

function Car({ of, unit, clock }: { of: Mover; unit: number; clock: Animated.Value }) {
  const { box, svg } = spriteOf(of.is);
  const [, , width = 0, height = 0] = box;
  const { front, back, side } = lamps[isLong(of.is) ? of.is : 'car'];
  const here = at(halfOf(of.is), unit);
  const half = lamps.size / 2;
  const lamp = (along: number, over: number) => [
    styles.lamp,
    here(along - half, over - half, lamps.size, lamps.size),
    { borderRadius: half * unit },
  ];
  const brake = (over: number) => [
    styles.brake,
    here(back - 0.6, over, 2.6, 4.4),
    { borderRadius: 1.2 * unit },
  ];
  return (
    <>
      <SvgXml xml={svg} width={width * unit} height={height * unit} />
      {of.brakes === undefined ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: lit(clock, of.brakes) }]}>
          <View style={brake(-side)} />
          <View style={brake(side - 4.4)} />
        </Animated.View>
      )}
      {(['left', 'right'] as const).map((way) => {
        const spans = of[way];
        const over = way === 'left' ? -side : side;
        return spans === undefined ? null : (
          <Animated.View
            key={way}
            style={[StyleSheet.absoluteFill, { opacity: lit(clock, spans) }]}
          >
            <View style={lamp(front, over)} />
            <View style={lamp(back, over)} />
          </Animated.View>
        );
      })}
    </>
  );
}

/** Somebody who walks, with feet that go, or who cycles. */
function Body({ of, unit, clock }: { of: Person; unit: number; clock: Animated.Value }) {
  const part = (x: number, y: number, wide: number, high: number) => [
    at(body, unit)(x - wide / 2, y - high / 2, wide, high),
    { borderRadius: (Math.min(wide, high) / 2) * unit },
  ];
  if (of.is === 'rider') {
    return (
      <>
        <View style={[styles.wheels, part(0, 0, 24, 2.2)]} />
        <View style={[styles.wheels, part(6, 0, 1.8, 11)]} />
        <View style={[part(-2, 0, 7.2, 11), { backgroundColor: of.coat }]} />
        <View style={[styles.helmet, part(1, 0, 6.4, 6.4)]} />
      </>
    );
  }
  const { steps } = of;
  return (
    <>
      {([1, -1] as const).map((foot) => (
        <Animated.View
          key={foot}
          style={[
            styles.foot,
            part(0, foot * 2.3, 6.8, 3),
            steps && {
              transform: [{ translateX: along(clock, steps.at, times(steps.x, foot * unit)) }],
            },
          ]}
        />
      ))}
      <View style={[part(0, 0, 6.2, 10.6), { backgroundColor: of.coat }]} />
      <View style={[styles.hair, part(0.5, 0, 5.6, 5.6)]} />
    </>
  );
}

/** The light from the driver to where the driver looks. */
function Light({ to, unit }: { to: Look; unit: number }) {
  const id = `light${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
  const { path, box, from, far } = coneOf(to);
  const [left, top, width, height] = box;
  return (
    <Svg
      style={at(sees, unit)(left, top, width, height)}
      width={width * unit}
      height={height * unit}
      viewBox={box.join(' ')}
    >
      <Defs>
        <RadialGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          cx={from[0]}
          cy={from[1]}
          r={far}
          fx={from[0]}
          fy={from[1]}
        >
          <Stop offset={0} stopColor="#fffbe8" stopOpacity={0.95} />
          <Stop offset={0.55} stopColor="#fffbe8" stopOpacity={0.62} />
          <Stop offset={1} stopColor="#fffbe8" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Path d={path} fill={`url(#${id})`} />
    </Svg>
  );
}

/** A ring round whom one minds, which beats softly. */
function Ring({ of, unit, clock }: { of: Mark; unit: number; clock: Animated.Value }) {
  const { from, until } = of;
  const half = rings[of.on];
  const beats = Array.from({ length: Math.ceil((until - from) / beat.every) + 1 }, (_, i) => ({
    at: from + i * beat.every,
    // It closes round whom it is about, and then it beats.
    size: i === 0 ? 1.4 : i % 2 === 0 ? beat.grows : 1,
  }));
  return (
    <Animated.View
      style={[
        styles.ring,
        {
          borderRadius: half * unit,
          borderWidth: rings.line * unit,
          opacity: soft(clock, from, until),
          transform: [
            {
              scale: along(
                clock,
                beats.map((one) => one.at),
                beats.map((one) => one.size),
              ),
            },
          ],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  world: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  shadow: {
    backgroundColor: '#1e2a3b',
    opacity: 0.2,
  },
  lamp: {
    backgroundColor: '#ffae1a',
  },
  brake: {
    backgroundColor: '#ff4b3a',
  },
  wheels: {
    backgroundColor: '#1f2937',
  },
  helmet: {
    backgroundColor: '#f6f7f9',
  },
  foot: {
    backgroundColor: '#2c3646',
  },
  hair: {
    backgroundColor: '#6b4a33',
  },
  ring: {
    ...StyleSheet.absoluteFill,
    borderColor: colours.surface,
  },
});
