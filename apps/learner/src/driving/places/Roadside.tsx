// What stands beside the road in a take and changes with its clock: a traffic light,
// and the bars of a level crossing.
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Film } from './film';
import { along, at } from './units';

interface OfTake {
  readonly unit: number;
  readonly clock: Animated.Value;
}

/** The lamps of a traffic light from the top, by the letter that says in a take that they are lit. */
const lamps = [
  ['r', '#ff4033'],
  ['y', '#ffc31f'],
  ['g', '#2fd16b'],
] as const;
/** From the middle of the lamps to the foot of the post, between two lamps, and half a lamp, in units. */
const post = 46;
const apart = 17;
const half = 6.2;
/** So long a lamp takes to go on or off, in milliseconds. */
const turns = 90;

export function TrafficLight({
  of: { x, y, size, turn, at: when, shows },
  unit: whole,
  clock,
}: OfTake & { readonly of: NonNullable<Film['lights']>[number] }) {
  const unit = whole * size;
  // The room round the foot of the post, in which the light turns, is two units wide.
  const here = at([1 / size, 1 / size - post], unit);
  const box = (wide: number, high: number, corner: number) => [
    here(-wide / 2, -high / 2, wide, high),
    { borderRadius: corner * unit },
  ];
  return (
    <View
      style={[at([x, y], whole)(-1, -1, 2, 2), { transform: [{ rotate: `${String(turn)}deg` }] }]}
    >
      <View style={[here(-1.5, 0, 3, post), styles.post]} />
      <View style={[box(22, 58, 8), styles.frame]} />
      <View style={[box(18, 54, 6.5), styles.box]} />
      {lamps.map(([lamp, backgroundColor], i) => (
        <Animated.View
          key={lamp}
          style={[
            here(-half, (i - 1) * apart - half, 2 * half, 2 * half),
            {
              borderRadius: half * unit,
              backgroundColor,
              opacity: along(
                clock,
                when.flatMap((moment) => [moment, moment + turns]),
                shows.flatMap((now, n) => [shows[n - 1] ?? now, now].map((is) => lit(is, lamp))),
              ),
            },
          ]}
        />
      ))}
    </View>
  );
}
const lit = (now: string, lamp: string) => (now.includes(lamp) ? 1 : 0.16);

/** How long and thick a bar is. One that is up points at whoever looks from above, so that it looks short. */
const bar = { long: 62, thick: 5.5, up: 0.16 };

export function Bars({
  of: { places, at: when, open },
  unit,
  clock,
}: OfTake & { readonly of: NonNullable<Film['bars']> }) {
  const { long, thick, up } = bar;
  const scaleX = along(
    clock,
    when,
    open.map((share) => 1 - (1 - up) * share),
  );
  return places.map(([x, y, turn]) => (
    // Both rooms have the hinge in their middle, so that the bar turns and grows from there.
    <View
      key={`${String(x)} ${String(y)}`}
      style={[
        at([x, y], unit)(-long, -10, 2 * long, 20),
        { transform: [{ rotate: `${String(turn)}deg` }] },
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scaleX }] }]}>
        <Svg width="100%" height="100%" viewBox={`${String(-long)} -10 ${String(2 * long)} 20`}>
          <Path d={`M2 5H${String(long)}`} stroke="#1e2a3b" strokeOpacity={0.2} strokeWidth={5} />
          <Path d={`M0 0H${String(long)}`} stroke="#ffffff" strokeWidth={thick} />
          <Path
            d={`M4 0H${String(long)}`}
            stroke="#e4352f"
            strokeWidth={thick}
            strokeDasharray="9 9"
          />
        </Svg>
      </Animated.View>
      <View
        style={[at([long, 10], unit)(-6, -6, 12, 12), { borderRadius: 6 * unit }, styles.hinge]}
      />
    </View>
  ));
}

const styles = StyleSheet.create({
  post: { backgroundColor: '#6b7480' },
  frame: { backgroundColor: '#ffffff' },
  box: { backgroundColor: '#1d232c' },
  hinge: { backgroundColor: '#59636f' },
});
