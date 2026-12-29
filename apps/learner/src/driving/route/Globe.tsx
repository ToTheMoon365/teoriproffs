// The last drive on a round map (EP-024), with the places that it met around it.
// Their pictures tell without a word what the drive was. Until the web part has
// drawn the map, and where the app has none, its way stands there alone.
import { useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import { useFit } from '../../design/fit';
import { colours } from '../../design/tokens';
import type { Drive } from '../record/drives';

import { keepMap, keptMap } from './keptMaps';
import { Lens } from './Lens';
import AreaMap, { type AreaMapProps } from './map/AreaMap';
import type { Track } from './map/track';
import { exampleArea, type Result } from './results';
import type { Met } from './signs';
import { WayOf } from './SmallRoute';

/** How wide the map is, in dp, and its white edge. */
export const mapWide = 244;
const edge = 7;
/** Where the pictures stand, by their middle in hundredths of the map, and how wide each is, in dp. */
const around = [
  { x: -3, y: 30, size: 92 },
  { x: 92, y: 7, size: 78 },
  { x: 86, y: 93, size: 74 },
  { x: 30, y: -5, size: 64 },
  { x: 106, y: 48, size: 60 },
  { x: 4, y: 84, size: 58 },
] as const;
/** Which places stand there, those that say most of a drive first. */
const telling: readonly Met[] = [
  ...(['ring', 'ringTwo', 'joins', 'signals', 'rightHand', 'walkers', 'left', 'giveWay'] as const),
  'changesLane',
  ...(['tRight', 'stop', 'rail', 'leaves', 'right', 'ringSmall', 'cyclists', 'mainRoad'] as const),
  ...(['motorway', 'hump', 'busStop', 'park', 'camera'] as const),
];

const none = {
  pins: [],
  stops: [],
  covered: { top: 0, bottom: 0 },
} satisfies Partial<AreaMapProps>;
const nothing = () => Promise.resolve();

export function Globe({
  drive,
  shape,
  result,
  scale,
}: {
  /** The number of the drive, by which the phone keeps its map. */
  drive: number;
  /** Its way, which stands there until the map is drawn. */
  shape: Drive['shape'];
  /** What the app found on the drive, or nothing while the phone reads it and outside the maps. */
  result: Result | undefined;
  /** How much of its size it has on a narrow phone, up to 1. */
  scale: number;
}) {
  const fit = useFit() * scale;
  const side = mapWide * fit;
  const kinds = new Set(result?.moments.map(({ kind }) => kind));
  const met = telling.filter((kind) => kinds.has(kind));
  return (
    <View style={{ width: side, height: side }}>
      <View
        style={[
          styles.edge,
          { inset: -edge * fit, borderRadius: side / 2 + edge * fit, padding: edge * fit },
        ]}
      >
        <View style={[styles.map, { borderRadius: side / 2 }]}>
          <WayOf shape={shape} wide={2.6} />
          {result === undefined ? null : (
            <Land key={result.area} drive={drive} result={result} side={side} />
          )}
        </View>
      </View>
      {around.map(({ x, y, size }, i) => {
        const kind = met[i];
        return kind === undefined ? null : (
          <Animated.View
            key={kind}
            entering={ZoomIn.duration(300).delay(120 + 45 * i)}
            style={[
              styles.place,
              {
                left: (x * side) / 100 - (size / 2 + 3) * fit,
                top: (y * side) / 100 - (size / 2 + 3) * fit,
              },
            ]}
          >
            <Lens met={kind} size={size * scale} />
          </Animated.View>
        );
      })}
    </View>
  );
}

/** The map itself. The first time it comes softly over the way when it is drawn, and then the phone has it. */
function Land({ drive, result, side }: { drive: number; result: Result; side: number }) {
  const { area, lines } = result;
  const [kept] = useState(() => keptMap(drive, 'round', result, { width: side, height: side }));
  const [isLost, setLost] = useState(false);
  const seen = useSharedValue(0);
  const comes = useAnimatedStyle(() => ({ opacity: seen.get() }));
  const card = useMemo(() => ({ width: side, height: side, isRound: true }), [side]);
  const track = useMemo(() => trackOf(lines), [lines]);
  if (kept !== undefined) {
    return <Image source={{ uri: kept }} style={StyleSheet.absoluteFill} fadeDuration={0} />;
  }
  if (isLost) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, comes]} pointerEvents="none">
      <AreaMap
        area={area === exampleArea ? undefined : area}
        track={track}
        {...none}
        few={false}
        card={card}
        open={false}
        tilted={false}
        onReady={() => {
          seen.set(withTiming(1, { duration: 320 }));
          return Promise.resolve();
        }}
        onPicture={(picture) => {
          keepMap(drive, 'round', result, { width: side, height: side }, picture);
          return Promise.resolve();
        }}
        onLost={() => {
          setLost(true);
          return Promise.resolve();
        }}
        onPlace={nothing}
        onNotice={nothing}
        onOpen={nothing}
        onMoves={nothing}
        onRests={nothing}
        onFree={nothing}
        dom={{
          style: styles.fills,
          containerStyle: styles.fills,
          scrollEnabled: false,
          bounces: false,
          overScrollMode: 'never',
          onRenderProcessGone: () => {
            setLost(true);
          },
          onContentProcessDidTerminate: () => {
            setLost(true);
          },
        }}
      />
    </Animated.View>
  );
}

const trackOf = (lines: Result['lines']): Track => ({
  of: String(lines[0]?.points[0]),
  lines,
  ways: [],
  earth: { at: [0, 0], metre: [0, 0] },
  lanes: [],
  signals: [],
  inks: [],
});

const styles = StyleSheet.create({
  edge: {
    position: 'absolute',
    backgroundColor: colours.surface,
    boxShadow: '0 20px 40px rgba(30, 42, 59, 0.22)',
  },
  map: {
    flex: 1,
    overflow: 'hidden',
  },
  place: {
    position: 'absolute',
  },
  fills: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
