import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Stop } from 'react-native-svg';

import { colours } from '../../design/tokens';
import { mixColours } from '../../home/parts';
import { timeLook } from '../timeLook';

/** The disc is drawn in a square of 100 with the middle of the dial at 0. */
const half = 50;
/** Where its marks are, how far the hand reaches out from its hub, and how far behind it. */
const marks = { from: 40, to: 46.5, wide: 2.2 } as const;
const hand = { out: 43, back: 9, wide: 3.1, tip: 1.5, hub: 6.6, pin: 2.3 } as const;
/** In how many steps the hand goes round. */
const steps = 240;
const ticks = Array.from({ length: 12 }, (_, index) => index * 30);

/** A point at an angle from the top of the dial, clockwise in degrees. */
function at(angle: number, radius: number) {
  const turn = (angle * Math.PI) / 180;
  return { x: radius * Math.sin(turn), y: -radius * Math.cos(turn) };
}

/**
 * The time of an exam as a disc in the dial of its stopwatch (WP-258): the hand
 * goes round as on every watch, and what is left stands before it in the colour
 * of the time, which goes from green to a strong red (SWR-APP-250). What has
 * gone keeps a pale tone, so that the dial is never empty.
 */
export function TimeDisc({ size, share }: { size: number; share: number }) {
  const left = Math.ceil(share * steps) / steps;
  const { mark, track } = timeLook(left);
  const gone = 360 * (1 - left);
  const from = at(gone, half);
  const colour = `url(#time)`;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.disc, { left: -size / 2, top: -size / 2, width: size, height: size }]}
      testID="time-disc"
    >
      <Svg width={size} height={size} viewBox="-50 -50 100 100">
        <Defs>
          {/* The light comes from the upper left, as on the watch. */}
          <RadialGradient id="time" cx="34%" cy="26%" r="82%">
            <Stop offset="0" stopColor={mixColours(mark, '#ffffff', 0.3)} />
            <Stop offset="0.55" stopColor={mark} />
            <Stop offset="1" stopColor={mixColours(mark, '#1b1240', 0.2)} />
          </RadialGradient>
        </Defs>
        <Circle r={half} fill={left >= 1 ? colour : track} />
        {left >= 1 || left <= 0 ? null : (
          <Path
            d={`M0 0L${String(from.x)} ${String(from.y)}A${String(half)} ${String(half)} 0 ${left > 0.5 ? '1' : '0'} 1 0 ${String(-half)}Z`}
            fill={colour}
          />
        )}
        {ticks.map((angle) => {
          const inner = at(angle, marks.from);
          const outer = at(angle, marks.to);
          return (
            <Line
              key={angle}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              // Those that the hand has passed stand on the pale tone.
              stroke={angle > 0 && angle < gone ? mark : '#ffffff'}
              strokeOpacity={0.85}
              strokeWidth={marks.wide}
              strokeLinecap="round"
            />
          );
        })}
        <G transform={`rotate(${String(gone)})`}>
          <Path
            d={`M${String(-hand.wide)} ${String(hand.back)}L${String(-hand.tip)} ${String(-hand.out)}H${String(hand.tip)}L${String(hand.wide)} ${String(hand.back)}Z`}
            fill={colours.text}
            stroke={colours.text}
            strokeWidth={1}
            strokeLinejoin="round"
          />
        </G>
        <Circle r={hand.hub} fill={colours.text} />
        <Circle r={hand.pin} fill="#ffffff" fillOpacity={0.9} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  // It is placed from the middle of the dial.
  disc: { position: 'absolute' },
});
