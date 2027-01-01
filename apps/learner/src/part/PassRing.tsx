import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { colours, meaningColours } from '../design/tokens';
import type { PartColours } from '../home/parts';

interface PassRingProps {
  /** How wide the ring is, and how thick, in dp. */
  size: number;
  thick: number;
  /** How much of it is full, from 0 to 1. */
  share: number;
  /**
   * The pass mark's share, from 0 to 1. The ring then fills in the green of
   * meaning at or over it and in its orange under it, with a pale stretch up to
   * the mark, as a bar of a share does (PassBar, SWR-APP-212, SWR-APP-255).
   * Without it, the ring fills in the colour of its part.
   */
  pass?: number | undefined;
  /** Whether the share is what is left of a round, as before the hand of a clock, and not what has been filled. */
  rest?: boolean;
  look: PartColours;
  /** The colour in which it fills, in place of that of its part, such as the one of a clock. */
  colour?: string;
  /** What stands in the middle. */
  children?: ReactNode;
}

/** How far the tick of the pass mark reaches out of the ring, in shares of how thick it is. */
const reach = 0.28;

/** A share as a ring round a thing (WP-258). A text beside it says the share, so screen readers skip it. */
export function PassRing({
  size,
  thick,
  share,
  pass,
  rest = false,
  look,
  colour: own = look.line,
  children,
}: PassRingProps) {
  const out = reach * thick;
  const whole = size + 2 * out;
  const middle = whole / 2;
  const radius = (size - thick) / 2;
  const length = 2 * Math.PI * radius;
  const meaning = pass === undefined || share >= pass ? meaningColours.good : meaningColours.gap;
  const colour = pass === undefined ? own : meaning.mark;
  const part = (to: number, stroke: string) => (
    <Circle
      cx={middle}
      cy={middle}
      r={radius}
      fill="none"
      stroke={stroke}
      strokeWidth={thick}
      strokeLinecap="round"
      strokeDasharray={[length, length]}
      strokeDashoffset={length * (1 - Math.min(1, to))}
      transform={`rotate(-90 ${String(middle)} ${String(middle)})${rest ? ` matrix(1 0 0 -1 0 ${String(whole)})` : ''}`}
    />
  );
  const at = (pass ?? 0) * 2 * Math.PI;
  const tick = (from: number) => ({
    x: middle + from * Math.sin(at),
    y: middle - from * Math.cos(at),
  });
  const inner = tick(radius - thick / 2 - out);
  const outer = tick(radius + thick / 2 + out);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.ring, { width: size, height: size }]}
    >
      <Svg
        width={whole}
        height={whole}
        style={{ position: 'absolute', left: -out, top: -out }}
        pointerEvents="none"
      >
        <Circle
          cx={middle}
          cy={middle}
          r={radius}
          fill="none"
          stroke={`${look.ink}1c`}
          strokeWidth={thick}
        />
        {pass !== undefined && share > 0 && share < pass ? part(pass, colours.passGap) : null}
        {share > 0 ? part(share, colour) : null}
        {pass === undefined ? null : (
          <>
            <Line
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={colours.surface}
              strokeWidth={0.5 * thick}
            />
            <Line
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={colours.text}
              strokeWidth={Math.max(1.5, 0.2 * thick)}
              strokeLinecap="round"
            />
          </>
        )}
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center' },
});
