// How fast they drove where they were over the limit, and for how long (EP-024):
// the speed from second to second, the limit as a line with its sign, and the
// time over it in orange. The words of the sheet say the same.
import { stepAt, type Moment, type Notice } from '@teoriproffs/simulator/route';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { meaningColours } from '../../design/tokens';
import { limitPicture } from '../../simulator/signPictures';

import { groundColours } from './grounds';
import { lastedWords } from './noticeWords';
import type { Round } from './round';

type Fast = Extract<Notice, { kind: 'fast' }>;

/** In dp: the room for the speed, that over it for the highest one and that under it for the time, and the sign of the limit. */
const sizes = { high: 66, over: 24, under: 26, sign: 26 };
/** So many seconds the picture shows before and after. */
const around = 9;
/** A mean of so many seconds before and after makes the line soft. */
const soft = 1;

export function OverLimit({
  round,
  notice,
  width,
}: {
  round: Round;
  notice: Fast;
  /** In dp at a fit of 1. */
  width: number;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const drawn = drawnOf(round, notice, width);
  if (drawn === undefined) return null;
  const { under, over, limits, line, top, from, to, limitAt } = drawn;
  const high = sizes.over + sizes.high + sizes.under;
  const ink = meaningColours.gap.mark;
  return (
    <View
      style={{ width: width * fit, height: high * fit }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="over-limit"
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${String(width)} ${String(high)}`} fill="none">
        <Path d={under} fill={groundColours.town} fillOpacity={0.24} />
        <Path d={over} fill={ink} fillOpacity={0.9} />
        <Path d={line} stroke={groundColours.country} strokeWidth={2.4} strokeLinejoin="round" />
        <Path d={limits} stroke="#1e2a3b" strokeOpacity={0.6} strokeWidth={1.4} />
        <Circle cx={top.x} cy={top.y} r={4.4} fill="#ffffff" stroke={ink} strokeWidth={2.6} />
        <Path
          d={`M${String(from)} ${String(high - sizes.under + 6)}H${String(to)}`}
          stroke={ink}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </Svg>
      <View style={[styles.stands, { top: (limitAt - sizes.sign / 2) * fit }]}>
        <SvgXml
          xml={limitPicture(notice.limit)}
          width={sizes.sign * fit}
          height={sizes.sign * fit}
        />
      </View>
      <Label at={top.x} width={width} top={0}>
        {t('driving.place.speed', { speed: notice.speed })}
      </Label>
      <Label at={(from + to) / 2} width={width} top={high - sizes.under + 9}>
        {lastedWords(notice.lasted, t)}
      </Label>
    </View>
  );
}

/** A word with its middle over a place, and never outside the picture. */
function Label({
  at,
  width,
  top,
  children,
}: {
  at: number;
  width: number;
  top: number;
  children: string;
}) {
  const fit = useFit();
  const wide = 150;
  const left = Math.min(Math.max(at - wide / 2, 0), width - wide);
  const side = left === 0 ? 'left' : left === width - wide ? 'right' : 'center';
  return (
    <AppText
      style={[
        styles.stands,
        styles.word,
        { left: left * fit, top: top * fit, width: wide * fit, textAlign: side },
      ]}
    >
      {children}
    </AppText>
  );
}

/** The lines of the picture. The y grows downwards. */
function drawnOf({ ways, roads }: Round, notice: Fast, width: number) {
  const way = ways[notice.way];
  if (way === undefined) return undefined;
  const there = way.moments.filter(({ along }) => along >= notice.along && along <= notice.until);
  const [first, last] = [there[0], there.at(-1)];
  if (first === undefined || last === undefined) return undefined;
  const [begins, ends] = [first.at - around, last.at + around];
  const seen = way.moments.filter(({ at }) => at >= begins - 2 && at <= ends + 2);
  const most = Math.max(...seen.map(({ speed }) => speed * 3.6), notice.speed) * 1.02;
  const left = sizes.sign + 8;
  const xOf = (at: number) => left + ((at - begins) / (ends - begins)) * (width - left);
  const yOf = (kmh: number) => sizes.over + sizes.high * (1 - kmh / most);
  const limitOf = ({ along }: Moment) => roads.roadOf(stepAt(way, along)).limit ?? notice.limit;
  const spots = seen
    .filter(({ at }) => at >= begins && at <= ends)
    .map((moment) => {
      const near = seen.filter(({ at }) => Math.abs(at - moment.at) <= soft);
      const speed = (3.6 * near.reduce((sum, one) => sum + one.speed, 0)) / near.length;
      const isTop = Math.round(moment.speed * 3.6) === notice.speed && moment.at === notice.at;
      return {
        x: xOf(moment.at),
        at: moment.at,
        speed: isTop ? notice.speed : Math.min(speed, notice.speed),
        limit: limitOf(moment),
      };
    });
  const [one, other] = [spots[0], spots.at(-1)];
  if (one === undefined || other === undefined) return undefined;
  const lineOf = (of: (spot: (typeof spots)[number]) => number, all = spots) =>
    all.map((spot) => `${spot.x.toFixed(1)} ${yOf(of(spot)).toFixed(1)}`).join('L');
  const ground = yOf(0);
  // Before and after it, a moment over the limit is too short to tell of.
  const told = spots.filter(({ at }) => at >= first.at - 1 && at <= last.at + 1);
  const isTold = ({ at }: (typeof spots)[number]) => at > first.at - 1 && at < last.at + 1;
  return {
    under: `M${String(one.x)} ${String(ground)}L${lineOf((spot) => (isTold(spot) ? Math.min(spot.speed, spot.limit) : spot.speed))}L${String(other.x)} ${String(ground)}Z`,
    over: `M${lineOf(({ speed, limit }) => Math.max(speed, limit), told)}L${lineOf(({ limit }) => limit, [...told].reverse())}Z`,
    limits: `M${lineOf(({ limit }) => limit)}`,
    line: `M${lineOf(({ speed }) => speed)}`,
    top: { x: xOf(notice.at), y: yOf(notice.speed) },
    from: xOf(first.at),
    to: xOf(last.at),
    limitAt: yOf(notice.limit),
  };
}

const styles = StyleSheet.create({
  stands: {
    position: 'absolute',
  },
  word: {
    color: meaningColours.gap.ink,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
});
