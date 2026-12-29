// The map of a page (EP-024). It stands in its card and shows where they drove.
// A press lets it grow to the full screen, where fingers move it. It is the same
// map all the time, so that nothing loads and nothing jumps on the way.
import {
  type ReactNode,
  type Ref,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Pressable } from '../../design/Pressable';

import AreaMap, { type AreaMapHandle, type AreaMapProps, type Order } from './map/AreaMap';
import type { Track } from './map/track';
import { mapColours } from './mapColours';
import type { Round } from './round';

/** How long the map takes to grow, as the web part's own move (chart.ts), in milliseconds. */
const grows = 420;

export interface DriveMapHandle {
  readonly tell: (order: Order) => void;
}

interface DriveMapProps {
  /** Whose map it is: the example's, that of an area, or none outside the maps that the app has. */
  map: Round['map'];
  track: Track;
  pins: AreaMapProps['pins'];
  /** The signs along the way, all of them or those of one kind. */
  stops?: AreaMapProps['stops'];
  few?: boolean;
  /** How large the map is on the page and how large the screen is, in dp. */
  card: AreaMapProps['card'];
  screen: { readonly width: number; readonly height: number };
  /** The corners of its card, in dp. */
  corner: number;
  full: boolean;
  tilted?: boolean;
  /** How far down the page the map stands, how far the page has scrolled, and what lies over the full screen above and below, in dp. */
  top: SharedValue<number>;
  scrolled: SharedValue<number>;
  covered: AreaMapProps['covered'];
  handle?: Ref<DriveMapHandle>;
  onOpen: () => void;
  /** A finger on a sign, by its number, and on a pin. */
  onPlace?: (id: number) => void;
  onNotice?: (index: number) => void;
  onMoves?: (second: number) => void;
  onRests?: () => void;
  onFree?: (isFree: boolean) => void;
  /** The finished map as the phone kept it, and one for it to keep. */
  picture?: string | undefined;
  onPicture?: (picture: string) => void;
  /** What stands there before the web part has drawn the map, and where it cannot. */
  under?: (now: 'waits' | 'lost') => ReactNode;
  /** What stands on the map of the page only when the phone has drawn it, such as the button of its film. */
  whenDrawn?: ReactNode;
  /** The map stands there, or the simple one because the phone cannot draw it, and the page has come to rest. */
  onDrawn?: (what: 'map' | 'simple') => void;
  /** What always stands on the map of the page, such as who made it. */
  children: ReactNode;
}

/** What the web part says comes as a promise, which it does not wait for. */
const says =
  <Words extends unknown[]>(hears: (...words: Words) => void) =>
  (...words: Words): Promise<void> => {
    hears(...words);
    return Promise.resolve();
  };

const nothing = () => undefined;
const none: AreaMapProps['stops'] = [];

export function DriveMap({
  map,
  track,
  pins,
  stops = none,
  few = false,
  card,
  screen: { width, height },
  corner,
  full,
  tilted = false,
  top,
  scrolled,
  covered,
  handle,
  onOpen,
  onPlace = nothing,
  onNotice = nothing,
  onMoves = nothing,
  onRests = nothing,
  onFree = nothing,
  picture,
  onPicture = nothing,
  under,
  whenDrawn,
  onDrawn,
  children,
}: DriveMapProps) {
  const { t } = useTranslation();
  const web = useRef<AreaMapHandle>(null);
  const [drawn, setDrawn] = useState<'waits' | 'stands' | 'lost'>('waits');
  const { width: wide, height: tall } = card;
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
  // What lies over the map of the page goes as the map grows.
  const rests = useAnimatedStyle(() => ({ opacity: Math.max(1 - 3 * share.get(), 0) }));
  // The map comes softly over what stood there before it.
  const seen = useSharedValue(0);
  const comes = useAnimatedStyle(() => ({ opacity: seen.get() }));
  const isLost = map === undefined || drawn === 'lost';
  const stands = isLost || drawn === 'stands';
  const tells = useEffectEvent(() => onDrawn?.(isLost ? 'simple' : 'map'));
  useEffect(() => {
    if (stands) tells();
  }, [stands]);
  const area = map === 'example' ? undefined : map?.area;
  return (
    <View style={[styles.place, { height: tall }]} testID="route-map">
      <Animated.View style={[styles.frame, frame]}>
        {picture === undefined || isLost ? (
          under?.(isLost ? 'lost' : 'waits')
        ) : (
          <Image source={{ uri: picture }} style={{ width: wide, height: tall }} fadeDuration={0} />
        )}
        {isLost ? null : (
          <Animated.View
            style={[styles.web, { width, height }, comes]}
            pointerEvents={full ? 'auto' : 'none'}
          >
            <AreaMap
              key={area ?? 'example'}
              ref={web}
              area={area}
              track={track}
              pins={pins}
              stops={stops}
              few={few}
              card={card}
              covered={covered}
              open={full}
              tilted={tilted}
              still={picture !== undefined}
              onPicture={says(onPicture)}
              onReady={says(() => {
                setDrawn('stands');
                seen.set(withTiming(1, { duration: 240 }));
              })}
              onPlace={says(onPlace)}
              onNotice={says(onNotice)}
              onOpen={says(onOpen)}
              onMoves={says(onMoves)}
              onRests={says(onRests)}
              onFree={says(onFree)}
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
        <Animated.View
          entering={FadeIn.duration(180)}
          style={StyleSheet.absoluteFill}
          pointerEvents="box-none"
        >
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
          {whenDrawn}
        </Animated.View>
      )}
      <Animated.View style={[StyleSheet.absoluteFill, rests]} pointerEvents="none">
        {children}
      </Animated.View>
    </View>
  );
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
  fills: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
