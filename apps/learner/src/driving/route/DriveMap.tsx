// The map of the page (EP-024). It stands in its card and shows the whole
// drive. A press lets it grow to the full screen, where fingers move it and the
// car drives the way again. It is the same map all the time, so that nothing
// loads and nothing jumps on the way. Until the web part has drawn it, and
// where it cannot, the simple map of the app stands there.
import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { Notice, Place } from '@teoriproffs/simulator/route';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';

import { metsOf } from './lessons';
import AreaMap, { type AreaMapHandle, type Order } from './map/AreaMap';
import { degreesIn, trackOf } from './map/trackOf';
import { mapColours } from './mapColours';
import type { Round } from './round';
import { RouteMap, type Sign } from './RouteMap';
import type { Met } from './signs';

/** How long the map takes to grow, as the web part's own move (chart.ts), in milliseconds. */
const grows = 420;

export interface DriveMapHandle {
  readonly tell: (order: Order) => void;
}

interface DriveMapProps {
  round: Round;
  /** Which drive it is. */
  name: string;
  /** How large the map is on the page, in dp at a fit of 1, and how large the screen is, in dp. */
  room: readonly [width: number, height: number];
  screen: { readonly width: number; readonly height: number };
  /** The corners of its card, in dp. */
  corner: number;
  full: boolean;
  tilted: boolean;
  /** The kind of place whose signs stand on the map, or all of them, or none while it shows the whole drive. */
  lit: Met | 'all' | undefined;
  numbered: readonly Notice[];
  comes: boolean;
  /** How far down the page the map stands, how far the page has scrolled, and what lies over the full screen above and below, in dp. */
  top: SharedValue<number>;
  scrolled: SharedValue<number>;
  covered: { readonly top: number; readonly bottom: number };
  handle: Ref<DriveMapHandle>;
  onOpen: () => void;
  onPlace: (place: Place) => void;
  onNotice: (notice: Notice) => void;
  onMoves: (second: number) => void;
  onRests: () => void;
  /** What stands on the map of the page, such as its tags. */
  children: ReactNode;
}

/** What the web part says comes as a promise, which it does not wait for. */
const says =
  <Words extends unknown[]>(hears: (...words: Words) => void) =>
  (...words: Words): Promise<void> => {
    hears(...words);
    return Promise.resolve();
  };

export function DriveMap({
  round,
  name,
  room: [across, high],
  screen: { width, height },
  corner,
  full,
  tilted,
  lit,
  numbered,
  comes,
  top,
  scrolled,
  covered,
  handle,
  onOpen,
  onPlace,
  onNotice,
  onMoves,
  onRests,
  children,
}: DriveMapProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const web = useRef<AreaMapHandle>(null);
  const [drawn, setDrawn] = useState<'waits' | 'stands' | 'lost'>('waits');
  // Which signs the drive has can change with what the two in the car say.
  const of = `${name}-${String(round.notices.length)}-${String(round.asks.length)}`;
  const track = useMemo(() => trackOf(round, of), [round, of]);
  const numbers = useMemo(() => numbered.map(degreesIn(round.roads)), [numbered, round]);
  const [wide, tall] = [across * fit, high * fit];
  const card = useMemo(() => ({ width: wide, height: tall }), [wide, tall]);
  useImperativeHandle(
    handle,
    () => ({
      tell: (order) => {
        web.current?.tell(order);
      },
    }),
    [],
  );

  const share = useSharedValue(0);
  useEffect(() => {
    share.set(withTiming(full ? 1 : 0, { duration: grows, easing: Easing.out(Easing.cubic) }));
  }, [full, share]);
  const left = (width - wide) / 2;
  const frame = useAnimatedStyle(() => {
    const open = share.get();
    return {
      left: -left * open,
      top: (scrolled.get() - top.get()) * open,
      width: interpolate(open, [0, 1], [wide, width]),
      height: interpolate(open, [0, 1], [tall, height]),
      borderRadius: corner * (1 - open),
    };
  });
  const area = round.map === 'example' ? undefined : round.map?.area;
  return (
    <View style={[styles.place, { height: tall }]} testID="route-map">
      <Animated.View style={[styles.frame, frame]}>
        <RouteMap
          round={round}
          room={[across, high]}
          comes={comes}
          signs={signsOf(round.places, lit)}
          numbered={numbered}
          onPlace={onPlace}
          onNotice={onNotice}
        />
        {round.map === undefined || drawn === 'lost' ? null : (
          <Animated.View
            style={[styles.web, { width, height }, drawn === 'waits' && styles.hidden]}
            pointerEvents={full ? 'auto' : 'none'}
          >
            <AreaMap
              key={area ?? 'example'}
              ref={web}
              area={area}
              track={track}
              numbers={numbers}
              lit={lit}
              card={card}
              covered={covered}
              open={full}
              tilted={tilted}
              onReady={says(() => {
                setDrawn('stands');
              })}
              onPlace={says((id: number) => {
                const place = round.places[id];
                if (place !== undefined) onPlace(place);
              })}
              onNotice={says((index: number) => {
                const notice = numbered[index];
                if (notice !== undefined) onNotice(notice);
              })}
              onOpen={says(onOpen)}
              onMoves={says(onMoves)}
              onRests={says(onRests)}
              onLost={says(() => {
                setDrawn('lost');
              })}
              dom={{
                style: styles.fills,
                containerStyle: styles.fills,
                scrollEnabled: false,
                bounces: false,
                overScrollMode: 'never',
                onRenderProcessGone: () => {
                  setDrawn('lost');
                },
                onContentProcessDidTerminate: () => {
                  setDrawn('lost');
                },
              }}
            />
          </Animated.View>
        )}
      </Animated.View>
      {full || drawn !== 'stands' ? null : (
        <Animated.View entering={FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('driving.map.open')}
            onPress={({ nativeEvent }) => {
              web.current?.tell({
                kind: 'tap',
                x: nativeEvent.locationX,
                y: nativeEvent.locationY,
              });
            }}
            style={StyleSheet.absoluteFill}
            testID="open-map"
          />
        </Animated.View>
      )}
      {full ? null : children}
    </View>
  );
}

function signsOf(places: readonly Place[], lit: Met | 'all' | undefined): readonly Sign[] {
  if (lit === undefined) return [];
  return places.flatMap((place) => {
    const mets = metsOf(place);
    const met = lit === 'all' ? mets[0] : mets.find((one) => one === lit);
    return met === undefined ? [] : [{ met, place }];
  });
}

const styles = StyleSheet.create({
  place: {
    zIndex: 3,
  },
  frame: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: mapColours.ground,
  },
  web: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  hidden: {
    opacity: 0,
  },
  fills: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
