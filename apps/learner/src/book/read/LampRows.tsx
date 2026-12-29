// The lamps to know by their looks (D-242): each with its name and what it wants to say
// beside it. A lamp lights up on the dark page as one comes to it.
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Mask, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { lampColours } from '../take/lampColours';
import { lampColourOf, lampLine, lampShapes, type Lamp, type LampLine } from '../take/lampShapes';

import { type } from './bookType';
import type { NamedLine } from './chapter';
import { night } from './looks';
import { useArrival, usePage } from './page';

/** How large a lamp is, and the light round it, in dp. */
const sizes = { lamp: 50, glow: 116 } as const;

export function LampRows({
  id,
  rows,
  lamps,
}: {
  id: string;
  rows: readonly NamedLine[];
  /** The lamp of each row. */
  lamps: readonly Lamp[];
}) {
  const fit = useFit();
  const { put } = usePage();
  return (
    <View onLayout={put(id)} style={{ marginTop: 14 * fit }} testID="lamp-rows">
      {rows.map((row, i) => (
        <LampRow key={row.name.text} id={`${id}.${String(i)}`} row={row} lamp={lamps[i]} />
      ))}
    </View>
  );
}

function LampRow({ id, row, lamp }: { id: string; row: NamedLine; lamp: Lamp | undefined }) {
  const fit = useFit();
  const { put } = usePage();
  const light = useArrival(id, 0.86, 0.7);
  const colour = lamp === undefined ? night.title : lampColours[lampColourOf[lamp]];
  return (
    <View
      onLayout={put(id)}
      style={[styles.row, { gap: 20 * fit, paddingVertical: 15 * fit }]}
      accessible
      accessibilityLabel={`${row.name.text}: ${row.line.text}`}
      accessibilityLanguage={row.name.language}
    >
      <View style={{ width: sizes.lamp * fit, height: sizes.lamp * fit }}>
        {lamp === undefined ? null : (
          <>
            <LampSign lamp={lamp} colour="rgba(160, 184, 212, 0.17)" size={sizes.lamp * fit} />
            <Animated.View style={[styles.lit, { opacity: light }]}>
              <Glow colour={colour} fit={fit} />
              <LampSign lamp={lamp} colour={colour} size={sizes.lamp * fit} />
            </Animated.View>
          </>
        )}
      </View>
      <View style={styles.words}>
        <ContentText language={row.name.language} style={[styles.name, { color: colour }]}>
          {row.name.text}
        </ContentText>
        <ContentText language={row.line.language} style={[type.row, { color: night.text }]}>
          {row.line.text}
        </ContentText>
      </View>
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
          <Stop offset="0" stopColor={colour} stopOpacity={0.36} />
          <Stop offset="0.45" stopColor={colour} stopOpacity={0.13} />
          <Stop offset="1" stopColor={colour} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

/** The symbol of a lamp, in one colour. */
function LampSign({ lamp, colour, size }: { lamp: Lamp; colour: string; size: number }) {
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
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  lit: {
    ...StyleSheet.absoluteFill,
  },
  words: {
    flex: 1,
  },
  name: {
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600',
  },
});
