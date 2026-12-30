// What lies over the map in full screen (EP-024), as over a film: which place the
// car is at, with its sign, the speed of the whole drive with a dot for each
// place, and the buttons to the place before and the next. Over the card one
// chooses what to look for, such as only the roundabouts.
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Route from 'lucide-react-native/icons/route';
import SkipBack from 'lucide-react-native/icons/skip-back';
import SkipForward from 'lucide-react-native/icons/skip-forward';
import { useRef, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { overPictureShadow } from '../../design/RoundTool';
import { colours, meaningColours, minTouchSize } from '../../design/tokens';
import { partColours } from '../../home/parts';

import { Credit } from './Credit';
import { nameOfPlace, ringLaneOf, streetFirst, useGroupName } from './evaluationWords';
import type { GroupId } from './groups';
import type { MomentKind } from './lessons';
import { mapColours } from './mapColours';
import { momentAt } from './momentAt';
import { noticeWords } from './noticeWords';
import { widest } from './pageWidth';
import type { Round } from './round';
import { pictureOf } from './signs';
import { SpeedLine } from './SpeedLine';
import type { Stop } from './stops';
import { useSecond, type Clock } from './useFilm';

const look = partColours.drive;
const orange = meaningColours.gap.mark;
/** In dp: how far the card keeps from the edges, the air in it, the sign, the speed, the dots over it, the buttons, and how much stands before a choice. */
const sizes = {
  around: 12,
  inside: 14,
  sign: 46,
  speed: 40,
  dots: 15,
  plays: 54,
  steps: 46,
  before: 56,
};
/** The triangle and the two bars of the button, in a square of 20. */
const pictures = { goes: 'M6.500 4 16 10 6.500 16Z', stops: 'M5.500 4h2v12h-2ZM12.500 4h2v12h-2Z' };
/** So many seconds before the car is at a place, the card tells of it, and so many after it only of the street. */
const tells = { before: 3, after: 25 };
/** The place that one has just passed is the one before first after so many seconds. */
const passed = 6;
/** The room for the shadow of a choice, in dp. */
const shade = 12;

export function Player({
  round,
  clock,
  plays,
  stops,
  kinds,
  chosen,
  onChoose,
  onAt,
  onPlay,
  onGo,
  onOpen,
  onHeight,
}: {
  round: Round;
  clock: Clock;
  plays: boolean;
  /** The places that the film tells of, one after the other. */
  stops: readonly Stop[];
  /** The main kinds that the drive has, with how many places each has, and their types. */
  kinds: readonly {
    readonly id: GroupId;
    readonly count: number;
    readonly types: readonly MomentKind[];
  }[];
  chosen: GroupId | undefined;
  onChoose: (kind: GroupId | undefined) => void;
  onAt: (second: number) => void;
  onPlay: () => void;
  onGo: (second: number) => void;
  onOpen: (stop: Stop) => void;
  /** How much of the map the card covers, in dp. */
  onHeight: (height: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const at = useSecond(clock);
  const nameOf = useGroupName();
  const across = Math.min(width / fit, widest) - 2 * sizes.around;
  const wide = across - 2 * sizes.inside;

  const now = at === undefined ? undefined : momentAt(round, at);
  const index =
    at === undefined ? -1 : stops.filter(({ second }) => second <= at + tells.before).length - 1;
  const last = stops[index];
  const stop = at !== undefined && last && at - last.second < tells.after ? last : undefined;
  const before = stops.filter(({ second }) => at !== undefined && second < at - passed).at(-1);
  const next = stops.find(({ second }) => at === undefined || second > at + tells.before);
  const xOf = (second: number) => ((second - round.from) / Math.max(round.lasted, 1)) * wide;
  const count = at === undefined || index < 0 ? undefined : index + 1;

  // The row brings the choice in from its edge, with a part of the one before it.
  const row = useRef<ComponentRef<typeof ScrollView>>(null);
  const begins = useRef(new Map<GroupId, number>());
  const chooses = (id: GroupId) => {
    onChoose(chosen === id ? undefined : id);
    const x = Math.max((begins.current.get(id) ?? 0) - sizes.before * fit, 0);
    row.current?.scrollTo({ x, animated: true });
  };
  return (
    <Animated.View
      entering={FadeInDown.duration(320).delay(120)}
      exiting={FadeOutDown.duration(200)}
      style={[styles.foot, { paddingBottom: insets.bottom + sizes.around * fit, gap: 8 * fit }]}
      pointerEvents="box-none"
      onLayout={({ nativeEvent }) => {
        onHeight(nativeEvent.layout.height);
      }}
      testID="full-map"
    >
      <View style={{ width: across * fit, height: 14 * fit }} pointerEvents="box-none">
        <Credit text={round.roads.credit} signsBy={round.signsBy} />
      </View>
      <ScrollView
        ref={row}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.kinds, { marginVertical: -shade * fit }]}
        contentContainerStyle={{
          paddingHorizontal: sizes.around * fit,
          paddingVertical: shade * fit,
          gap: 8 * fit,
        }}
        testID="kinds"
      >
        <Kind
          words={t('driving.film.all')}
          isChosen={chosen === undefined}
          onPress={() => {
            onChoose(undefined);
          }}
          testID="kind-all"
        />
        {kinds.map(({ id, count: many, types }) => (
          <Kind
            key={id}
            words={nameOf(id, types)}
            count={many}
            isChosen={chosen === id}
            onPress={() => {
              chooses(id);
            }}
            onPlace={(x) => {
              begins.current.set(id, x);
            }}
            testID={`kind-${id}`}
          />
        ))}
      </ScrollView>
      <View
        style={[
          styles.card,
          {
            width: across * fit,
            borderRadius: 26 * fit,
            padding: sizes.inside * fit,
            gap: 8 * fit,
          },
        ]}
      >
        <Told stop={stop} street={now} count={stops.length} onOpen={onOpen} />
        <SpeedLine
          round={round}
          width={wide}
          high={sizes.speed}
          over={sizes.dots}
          at={at}
          goesOn={plays}
          said={now === undefined ? '' : t('driving.pace.at', { speed: Math.round(now.speed) })}
          onAt={onAt}
          testID="pace"
        >
          <Svg
            width={wide * fit}
            height={sizes.dots * fit}
            viewBox={`0 0 ${String(wide)} ${String(sizes.dots)}`}
            style={styles.dots}
          >
            {stops.map(({ id, second, practise }) => (
              <Circle
                key={id}
                cx={xOf(second)}
                cy={6.5}
                r={id === stop?.id ? 5.6 : 3.2}
                fill={practise ? orange : id === stop?.id ? look.ink : look.line}
                stroke="#ffffff"
                strokeWidth={1.2}
              />
            ))}
          </Svg>
        </SpeedLine>
        <View style={styles.row}>
          <View style={styles.side}>
            {now === undefined ? null : (
              <AppText style={styles.small} testID="speed-now">
                <AppText style={styles.speed}>{Math.round(now.speed)}</AppText>
                {` ${t('driving.film.kmh')}`}
              </AppText>
            )}
          </View>
          <View style={[styles.row, { gap: 12 * fit }]}>
            <Step
              label={t('driving.film.before')}
              icon={SkipBack}
              to={before}
              onGo={onGo}
              testID="stop-before"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t(plays ? 'driving.film.stop' : 'driving.film.play')}
              onPress={onPlay}
              style={({ pressed }) => [
                styles.play,
                {
                  width: sizes.plays * fit,
                  height: sizes.plays * fit,
                  borderRadius: (sizes.plays / 2) * fit,
                },
                pressed && styles.pressed,
              ]}
              testID="play-drive"
            >
              <Svg width={24 * fit} height={24 * fit} viewBox="0 0 20 20">
                <Path
                  d={plays ? pictures.stops : pictures.goes}
                  fill="#ffffff"
                  stroke="#ffffff"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </Svg>
            </Pressable>
            <Step
              label={t('driving.film.next')}
              icon={SkipForward}
              to={next}
              onGo={onGo}
              testID="stop-next"
            />
          </View>
          <View style={[styles.side, styles.end]}>
            {count === undefined ? null : (
              <AppText style={styles.small}>
                {t('driving.film.count', { count, all: stops.length })}
              </AppText>
            )}
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

/** Which place it is, or the street between two places, or how much there is to see. */
function Told({
  stop,
  street,
  count,
  onOpen,
}: {
  stop: Stop | undefined;
  street: ReturnType<typeof momentAt>;
  count: number;
  onOpen: (stop: Stop) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { title, line } = wordsOf();
  function wordsOf(): { title: string; line: string } {
    if (stop?.notice !== undefined) return noticeWords(stop.notice, t);
    if (stop !== undefined) {
      const [most, ...others] = stop.kinds;
      const also = others.map((kind) => t(`driving.met.${kind}`));
      const there = stop.places.find(({ kind }) => kind === most)?.place;
      // A roundabout is that first, and then it has one lane or two, as far as one knows.
      const ring = there?.kind === 'ring' ? there : undefined;
      return {
        title: ring === undefined ? nameOfPlace(most, there, t) : t('driving.groups.rings'),
        line: [
          ring?.knownBy === undefined ? '' : t(`driving.types.${most}`),
          (ring && ringLaneOf(ring, t)) ?? '',
          streetFirst(stop.name),
          ...also,
        ]
          .filter((one) => one !== '')
          .join(' · '),
      };
    }
    if (street === undefined) {
      return {
        title: t('driving.film.open'),
        line: t('driving.film.line', { count }),
      };
    }
    const ground = street.ground === undefined ? '' : t(`driving.grounds.${street.ground}`);
    return street.name === ''
      ? { title: ground, line: '' }
      : { title: streetFirst(street.name), line: ground };
  }
  // Between two places it is the limit of the road, where the map knows one.
  const sign =
    stop?.picture ??
    (street?.limit === undefined ? undefined : (`limit-${String(street.limit)}` as const));
  const words = (
    <>
      <Animated.View key={`${String(stop?.id)}-${String(sign)}`} entering={FadeIn.duration(160)}>
        {sign === undefined ? (
          <View
            style={[
              styles.round,
              {
                width: sizes.sign * fit,
                height: sizes.sign * fit,
                borderRadius: (sizes.sign / 2) * fit,
              },
            ]}
          >
            <Icon icon={Route} colour={look.ink} size={23} />
          </View>
        ) : (
          <SvgXml xml={pictureOf(sign)} width={sizes.sign * fit} height={sizes.sign * fit} />
        )}
      </Animated.View>
      <View style={styles.grows}>
        <AppText style={styles.title} numberOfLines={1}>
          {title}
        </AppText>
        <AppText style={styles.small} numberOfLines={2}>
          {line}
        </AppText>
      </View>
      {stop === undefined ? null : (
        <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
      )}
    </>
  );
  const room = { minHeight: 62 * fit, gap: 12 * fit };
  if (stop === undefined || (stop.notice === undefined && stop.places.length === 0)) {
    return (
      <View style={[styles.row, room]} accessible testID="told">
        {words}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${line}`}
      onPress={() => {
        onOpen(stop);
      }}
      style={({ pressed }) => [styles.row, room, pressed && styles.pressed]}
      testID="told"
    >
      {words}
    </Pressable>
  );
}

function Kind({
  words,
  count,
  isChosen,
  onPress,
  onPlace,
  testID,
}: {
  words: string;
  count?: number;
  isChosen: boolean;
  onPress: () => void;
  /** Where in the row it begins. */
  onPlace?: (x: number) => void;
  testID: string;
}) {
  const fit = useFit();
  const ink = { color: isChosen ? colours.onAccent : look.ink };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? words : `${words}, ${String(count)}`}
      accessibilityState={{ selected: isChosen }}
      feel="choice"
      hitSlop={{ top: 6 * fit, bottom: 6 * fit }}
      onPress={onPress}
      onLayout={({ nativeEvent }) => {
        onPlace?.(nativeEvent.layout.x);
      }}
      style={({ pressed }) => [
        styles.kind,
        {
          minHeight: 38 * fit,
          borderRadius: 19 * fit,
          paddingHorizontal: 14 * fit,
          gap: 6 * fit,
          backgroundColor: isChosen ? look.ink : colours.surface,
        },
        pressed && !isChosen && { backgroundColor: look.tint },
      ]}
      testID={testID}
    >
      <AppText style={[styles.kindWords, ink]}>{words}</AppText>
      {count === undefined ? null : (
        <AppText style={[styles.kindCount, ink, isChosen && styles.pale]}>{count}</AppText>
      )}
    </Pressable>
  );
}

function Step({
  label,
  icon,
  to,
  onGo,
  testID,
}: {
  label: string;
  icon: typeof SkipBack;
  /** The place, or nothing where there is none. */
  to: Stop | undefined;
  onGo: (second: number) => void;
  testID: string;
}) {
  const fit = useFit();
  const size = Math.max(sizes.steps, minTouchSize) * fit;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={to === undefined}
      onPress={() => {
        if (to !== undefined) onGo(to.second);
      }}
      style={({ pressed }) => [
        styles.step,
        { width: size, height: size, borderRadius: size / 2 },
        to === undefined && styles.none,
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <Icon icon={icon} directional colour={look.ink} size={21} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  foot: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 6,
  },
  kinds: {
    alignSelf: 'stretch',
    flexGrow: 0,
  },
  kind: {
    flexDirection: 'row',
    alignItems: 'center',
    boxShadow: overPictureShadow,
  },
  kindWords: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  kindCount: {
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.72,
  },
  pale: {
    opacity: 0.85,
  },
  card: {
    backgroundColor: colours.surface,
    boxShadow: overPictureShadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grows: {
    flex: 1,
  },
  side: {
    flex: 1,
  },
  end: {
    alignItems: 'flex-end',
  },
  dots: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
  },
  small: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 19,
  },
  speed: {
    color: colours.text,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '600',
  },
  play: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: mapColours.way,
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.tint,
  },
  step: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.tint,
  },
  none: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.8,
  },
});
