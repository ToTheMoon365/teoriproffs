// The way down the page of a drive (EP-024), as a road from above: from its start
// past every main kind of what it met to its end. Each kind is a round picture
// that shows it without a word, with its types as small ones, and a press opens
// it. The small car drives along as the page scrolls. The phone's own drawing
// moves it with the page in one and the same picture: Reanimated comes a picture
// or two later on Android, and one saw the car shake (the PO, 2026-12-28).
import Check from 'lucide-react-native/icons/check';
import { memo, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated as ByThePhone,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutRectangle,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Path, SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';

import { useGroupName, useMomentWords } from './evaluationWords';
import { carSize, FlatCar } from './FlatCar';
import { grouped, type GroupId } from './groups';
import { journeyThrough, type Journey as Shape } from './journeyShape';
import { isAlong, type DriveMoment } from './lessons';
import { Lens } from './Lens';
import { widest } from './pageWidth';
import { metPictures, type Met } from './signs';

const look = partColours.drive;
const { good, gap } = meaningColours;
/** In dp, as on a phone that is 393 dp wide. */
const sizes = {
  /** The picture of a main kind with its white edge, its sign and how far it stands from the side. */
  ...{ picture: 158, edge: 5, sign: 46, side: 16 },
  /** The picture of a type and the badge with how often. */
  ...{ type: 48, badge: 22 },
  /** The least height of a kind, the room over the first and under the last, and the ring at both ends. */
  ...{ row: 178, over: 15, under: 39, ring: 23 },
};
/** The road: its shadow, its white edge and its ground, by their width and their colour. */
const road = [
  { wide: 22, colour: '#1e2a3b', opacity: 0.08, down: 5 },
  { wide: 21, colour: colours.surface, opacity: 1, down: 0 },
  { wide: 14, colour: look.pill, opacity: 1, down: 0 },
] as const;
const driven = [{ wide: 14, colour: look.line, opacity: 1, down: 0 }] as const;
/** The picture of the road comes in pieces so high, because a phone cannot draw a very high one. */
const piece = 260;
/** The car is so far down the screen. */
const carAt = 0.62;
/** The sign of a main kind, where all of it has one. */
const signOf: Readonly<Partial<Record<GroupId, Met>>> = {
  rings: 'ring',
  great: 'motorway',
  people: 'walkers',
  rail: 'rail',
};

type Kind = ReturnType<typeof grouped<DriveMoment>>[number];

export function Journey({
  moments,
  times: { from, to },
  scrolled,
  top,
  onMoment,
}: {
  moments: readonly DriveMoment[];
  /** What the clock said at both ends. */
  times: { readonly from: string; readonly to: string };
  /** How far down the page it stands, and how far the page has scrolled, in dp. */
  top: number;
  scrolled: ByThePhone.Value;
  onMoment: (moment: DriveMoment) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { direction } = useLanguage();
  const { width } = useWindowDimensions();
  const wide = Math.min(width / fit, widest);
  // On a narrow phone the pictures are smaller.
  const scale = Math.min(1, wide / 393);
  const kinds = grouped(moments.filter(({ kind }) => !isAlong(kind)));
  const [rows, setRows] = useState<Readonly<Partial<Record<GroupId, LayoutRectangle>>>>({});
  const beside = sizes.side * scale + (sizes.picture * scale) / 2 + sizes.edge;
  const isMirrored = direction === 'rtl';
  const across = (x: number) => (isMirrored ? wide - x : x);
  const middles = kinds.flatMap(({ id }, i) => {
    const row = rows[id];
    if (row === undefined) return [];
    return [{ x: across(i % 2 === 0 ? beside : wide - beside), y: (row.y + row.height / 2) / fit }];
  });
  const start = { x: wide / 2, y: sizes.ring / 2 };
  const last = middles.at(-1);
  const end = { x: wide / 2, y: (last?.y ?? 0) + 112 };
  const stands = middles.length === kinds.length && kinds.length > 0;
  const ringAt = ({ x, y }: { x: number; y: number }) => ({
    left: (x - sizes.ring / 2) * fit,
    top: (y - sizes.ring / 2) * fit,
    width: sizes.ring * fit,
    height: sizes.ring * fit,
    borderRadius: (sizes.ring / 2) * fit,
    borderWidth: 5 * fit,
  });
  const beyond = { start: (wide / 2 + sizes.ring / 2 + 8) * fit };
  return (
    <View
      style={[
        styles.journey,
        {
          width: wide * fit,
          paddingTop: sizes.over * fit,
          paddingBottom: (112 + sizes.ring / 2 - sizes.row / 2 + 4) * fit,
        },
      ]}
      testID="moments"
    >
      {stands ? (
        // The window of the way that it has driven reaches over the page above, where it would
        // take each press on what there is to practise. Nothing here is to be pressed.
        <Animated.View
          entering={FadeIn.duration(320)}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          testID="driven-way"
        >
          <Driven
            // The way is another when a kind of it has come or gone, when the texts take more room and when a tablet turns.
            key={[wide, ...middles.map(({ y }) => y)].map(Math.round).join()}
            points={[start, ...middles, end]}
            wide={wide}
            top={top}
            scrolled={scrolled}
          >
            <View style={[styles.ring, ringAt(start)]} />
            <View style={[styles.ring, ringAt(end)]} />
          </Driven>
        </Animated.View>
      ) : null}
      <AppText style={[styles.end, { top: 0, ...beyond }]}>
        {t('driving.journey.start', { time: from })}
      </AppText>
      {kinds.map((kind, i) => (
        <View
          key={kind.id}
          onLayout={({ nativeEvent: { layout } }) => {
            setRows((now) => ({ ...now, [kind.id]: layout }));
          }}
          style={[
            styles.row,
            i % 2 === 1 && styles.back,
            {
              minHeight: sizes.row * fit,
              paddingHorizontal: sizes.side * scale * fit,
              paddingVertical: 8 * fit,
              gap: 12 * fit,
            },
          ]}
        >
          <Place kind={kind} scale={scale} onMoment={onMoment} />
        </View>
      ))}
      <AppText style={[styles.end, { bottom: 4 * fit, ...beyond }]}>
        {t('driving.journey.end', { time: to })}
      </AppText>
    </View>
  );
}

/** A main kind: its picture with its sign, how often they met it and how it went, and its types. */
function Place({
  kind: { id, moments },
  scale,
  onMoment,
}: {
  kind: Kind;
  scale: number;
  onMoment: (moment: DriveMoment) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const nameOf = useGroupName();
  const { timesOf, spokenOf } = useMomentWords();
  const kinds = moments.map((moment) => moment.kind);
  const name = nameOf(id, kinds);
  // What there is to practise is the picture of all of it, and otherwise the first that they met.
  const first = moments.find(({ notices }) => notices.length > 0) ?? moments[0];
  const count = moments.reduce((sum, { notices }) => sum + notices.length, 0);
  const went =
    count > 0
      ? t('driving.verdict.practise', { count })
      : wentWell(moments)
        ? t('driving.drives.well')
        : undefined;
  const type = t(`driving.types.${first.kind}`);
  const line = [...(moments.length === 1 && type !== name ? [type] : []), timesOf(moments)].join(
    ', ',
  );
  const sign = signOf[id];
  const hasSign = sign !== undefined && (id === 'rings' || kinds.includes(sign));
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[name, line, went].filter(Boolean).join('. ')}
        onPress={() => {
          onMoment(first);
        }}
        style={({ pressed }) => [
          {
            minWidth: sizes.picture * scale * fit,
            minHeight: sizes.picture * scale * fit,
          },
          pressed && styles.pressed,
        ]}
        testID={`met-${id}`}
      >
        {isAlong(first.kind) ? null : (
          <Lens met={first.kind} size={sizes.picture * scale} edge={sizes.edge} />
        )}
        {hasSign ? (
          <View style={[styles.sign, { end: -2 * fit, bottom: 2 * fit }]}>
            <SvgXml
              xml={metPictures[sign]}
              width={sizes.sign * scale * fit}
              height={sizes.sign * scale * fit}
            />
          </View>
        ) : null}
      </Pressable>
      <View style={styles.grows}>
        <AppText style={styles.name}>{name}</AppText>
        <AppText style={styles.line}>{line}</AppText>
        {went === undefined ? null : (
          <View style={[styles.went, { gap: 6 * fit, marginTop: 2 * fit }]}>
            {count === 0 ? (
              <Icon icon={Check} colour={good.ink} size={18} strokeWidth={2.6} />
            ) : null}
            <AppText style={[styles.how, { color: count === 0 ? good.ink : gap.ink }]}>
              {went}
            </AppText>
          </View>
        )}
        {moments.length === 1 ? null : (
          <View style={[styles.types, { gap: 10 * fit, marginTop: 10 * fit }]}>
            {moments.map((moment) => (
              <Pressable
                key={moment.kind}
                accessibilityRole="button"
                accessibilityLabel={spokenOf(moment)}
                onPress={() => {
                  onMoment(moment);
                }}
                style={({ pressed }) => [
                  { minWidth: sizes.type * fit, minHeight: sizes.type * fit },
                  pressed && styles.pressed,
                ]}
                testID={`moment-${moment.kind}`}
              >
                {isAlong(moment.kind) ? null : (
                  <Lens met={moment.kind} size={sizes.type - 4} edge={2} />
                )}
                <Badge moment={moment} />
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </>
  );
}

/** How often they met a type, at the edge of its picture. What there is to practise makes it orange. A long road is no number of times. */
function Badge({ moment: { times, metres, notices } }: { moment: DriveMoment }) {
  const fit = useFit();
  if (metres !== undefined) return null;
  const asks = notices.length > 0;
  return (
    <View
      style={[
        styles.badge,
        {
          end: -5 * fit,
          bottom: -4 * fit,
          minWidth: sizes.badge * fit,
          height: sizes.badge * fit,
          borderRadius: (sizes.badge / 2) * fit,
          paddingHorizontal: 5 * fit,
        },
        asks && { backgroundColor: gap.head },
      ]}
    >
      <AppText style={[styles.count, asks && { color: gap.ink }]}>{String(times)}</AppText>
    </View>
  );
}

/** Whether the app could judge most of them, and all of those went well. One of many says nothing of the others. */
function wentWell(moments: readonly DriveMoment[]): boolean {
  const known = moments.reduce((sum, { judged }) => sum + (judged?.all ?? 0), 0);
  const met = moments.reduce((sum, { times }) => sum + times, 0);
  return known > 0 && 2 * known >= met;
}

/** The road, what stands on it and the car, which has driven as far as the page has scrolled. */
function Driven({
  points: [start = nowhere, ...others],
  wide,
  top,
  scrolled,
  children,
}: {
  points: readonly { readonly x: number; readonly y: number }[];
  wide: number;
  top: number;
  scrolled: ByThePhone.Value;
  children: ReactNode;
}) {
  const fit = useFit();
  const { height } = useWindowDimensions();
  const end = others.at(-1) ?? start;
  const [shape] = useState(() => journeyThrough(start, others.slice(0, -1), end));
  const { xs, ys, turns } = shape;
  const high = (end.y + sizes.ring) * fit;
  /** What something is as the page scrolls, by where the car is on the way then. */
  const asItDrives = <Of extends number | string>(
    places: readonly number[],
    outputRange: readonly Of[],
  ) =>
    scrolled.interpolate<Of>({
      inputRange: places.map((y) => y * fit + top - carAt * height),
      outputRange: [...outputRange],
      extrapolate: 'clamp',
    });
  const both = [start.y, end.y];
  const drives = {
    transform: [
      {
        translateX: asItDrives(
          ys,
          xs.map((x) => (x - carSize.long / 2) * fit),
        ),
      },
      {
        translateY: asItDrives(
          ys,
          ys.map((y) => (y - carSize.wide / 2) * fit),
        ),
      },
      {
        rotate: asItDrives(
          ys,
          turns.map((turn) => `${turn.toFixed(2)}deg`),
        ),
      },
    ],
  };
  // The part that it has driven is a window over the whole way in another colour.
  const window = {
    transform: [
      {
        translateY: asItDrives(
          both,
          both.map((y) => y * fit - high),
        ),
      },
    ],
  };
  const inside = {
    transform: [
      {
        translateY: asItDrives(
          both,
          both.map((y) => high - y * fit),
        ),
      },
    ],
  };
  return (
    <>
      <Road shape={shape} wide={wide} high={high} fit={fit} lines={road} />
      <ByThePhone.View style={[styles.window, { height: high }, window]}>
        <ByThePhone.View style={[{ height: high }, inside]}>
          <Road shape={shape} wide={wide} high={high} fit={fit} lines={driven} />
        </ByThePhone.View>
      </ByThePhone.View>
      {children}
      <ByThePhone.View style={[styles.car, drives]}>
        <FlatCar fit={fit} edge={2.4} />
      </ByThePhone.View>
    </>
  );
}

const nowhere = { x: 0, y: 0 };

/** The way as a road, in pieces under each other. */
const Road = memo(function Road({
  shape: { path },
  wide,
  high,
  fit,
  lines,
}: {
  shape: Shape;
  wide: number;
  high: number;
  fit: number;
  lines: readonly { wide: number; colour: string; opacity: number; down: number }[];
}) {
  const pieces = useMemo(
    () => Array.from({ length: Math.ceil(high / fit / piece) }, (_, i) => i * piece),
    [high, fit],
  );
  return (
    <>
      {pieces.map((from) => (
        <Svg
          key={from}
          style={[styles.piece, { top: from * fit }]}
          width={wide * fit}
          height={piece * fit}
          viewBox={`0 ${String(from)} ${String(wide)} ${String(piece)}`}
        >
          {lines.map(({ wide: strokeWidth, colour, opacity, down }) => (
            <Path
              key={strokeWidth}
              d={path}
              fill="none"
              stroke={colour}
              strokeOpacity={opacity}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              transform={`translate(0 ${String(down)})`}
            />
          ))}
        </Svg>
      ))}
    </>
  );
});

const styles = StyleSheet.create({
  journey: {
    alignSelf: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  back: {
    flexDirection: 'row-reverse',
  },
  grows: {
    flex: 1,
    minWidth: 0,
  },
  ring: {
    position: 'absolute',
    borderColor: look.ink,
    backgroundColor: colours.surface,
  },
  end: {
    position: 'absolute',
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  sign: {
    position: 'absolute',
    filter: 'drop-shadow(0 4px 5px rgba(30, 42, 59, 0.3))',
  },
  name: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 15,
    lineHeight: 21,
  },
  went: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  how: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  types: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  badge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.pill,
  },
  count: {
    color: look.ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  window: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
    left: 0,
  },
  car: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
