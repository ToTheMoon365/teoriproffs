// The maps of the drives before the last one, small and round in their list
// (EP-024). A web part that nobody sees draws them one after the other while the
// page stands there, and the phone keeps them, so that they are there at once the
// next time. Until then, and where the app has no map, the way stands there alone.
import { useIsFocused } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useFit } from '../../design/fit';
import { colours } from '../../design/tokens';
import type { Drive } from '../record/drives';

import { hasMap, keepMap, keptMap } from './keptMaps';
import { wayAlone } from './map/trackOf';
import { exampleArea, type Result } from './results';
import { WayOf } from './SmallRoute';
import { standsStill, WebMap } from './WebMap';

/** How wide a small map is, in dp, and its white edge. */
export const smallWide = 72;
const edge = 3;
/** So many times as large the web part draws it, so that it has the woods and the roads of a nearer map. */
const larger = 2;

export function SmallMap({
  drive: { id, shape },
  result,
  drawn,
}: {
  drive: Drive;
  result: Result | undefined;
  /** The map, when it has been drawn just now. */
  drawn: string | undefined;
}) {
  const fit = useFit();
  const side = smallWide * fit;
  const kept = useMemo(
    () => keptMap(id, 'small', result, { width: side, height: side }),
    [id, result, side],
  );
  return (
    <View style={[styles.edge, { margin: -edge * fit, padding: edge * fit, borderRadius: side }]}>
      <View style={[styles.map, { width: side, height: side, borderRadius: side / 2 }]}>
        <WayOf shape={shape} wide={5.4} />
        {kept !== undefined ? (
          <Image source={{ uri: kept }} style={StyleSheet.absoluteFill} fadeDuration={0} />
        ) : drawn !== undefined ? (
          <Animated.View entering={FadeIn.duration(320)} style={StyleSheet.absoluteFill}>
            <Image source={{ uri: drawn }} style={styles.fills} fadeDuration={0} />
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

/** Draws the maps that the phone does not have yet, the newest drive first. Nobody sees or hears it. */
export function DrawsSmallMaps({
  drives,
  found,
  onMap,
}: {
  drives: readonly Drive[];
  found: ReadonlyMap<number, Result | undefined>;
  onMap: (drive: number, picture: string) => void;
}) {
  const side = smallWide * useFit();
  const size = useMemo(() => ({ width: side, height: side }), [side]);
  const isSeen = useIsFocused();
  /** The drives that are done, and whether the phone cannot draw a map. */
  const [done, setDone] = useState<ReadonlySet<number>>(new Set());
  const [isLost, setLost] = useState(false);
  const next = drives.find(({ id }) => {
    const result = found.get(id);
    return result !== undefined && !done.has(id) && !hasMap(id, 'small', result, size);
  })?.id;
  const result = next === undefined ? undefined : found.get(next);
  const card = useMemo(
    () => ({ width: larger * side, height: larger * side, isRound: true, isSmall: true }),
    [side],
  );
  const track = useMemo(() => wayAlone(String(next), result?.lines ?? []), [next, result]);
  if (result === undefined || isLost || !isSeen) return null;
  const { area } = result;
  return (
    <View
      style={[styles.hidden, { width: larger * side, height: larger * side }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="draws-small-maps"
    >
      <WebMap
        key={area}
        {...standsStill}
        area={area === exampleArea ? undefined : area}
        track={track}
        card={card}
        onPicture={(picture, of) => {
          const [drive, its] = [Number(of), found.get(Number(of))];
          if (its !== undefined) {
            keepMap(drive, 'small', its, size, picture);
            onMap(drive, picture);
          }
          setDone((all) => new Set(all).add(drive));
          return Promise.resolve();
        }}
        onLost={() => {
          setLost(true);
          return Promise.resolve();
        }}
      />
      <View style={[StyleSheet.absoluteFill, styles.cover]} />
    </View>
  );
}

const styles = StyleSheet.create({
  edge: {
    backgroundColor: colours.surface,
    boxShadow: '0 4px 12px rgba(30, 42, 59, 0.2)',
  },
  map: {
    overflow: 'hidden',
  },
  fills: {
    flex: 1,
  },
  /** A phone draws nothing that is out of its sight, so the web part lies on the page, under a cover of the page's own colour. */
  hidden: {
    position: 'absolute',
    top: 0,
    start: 0,
  },
  cover: {
    backgroundColor: colours.background,
  },
});
