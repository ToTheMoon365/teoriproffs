// Draws the round maps of the drives that the phone does not have yet (EP-024),
// one after the other, while the page stands still. Nobody sees or hears it: a
// phone draws nothing that is out of its sight, so the web part lies on the page
// under the ground of the page. The phone keeps every map, so that it stands
// there at once the next time.
import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { RoundPlace } from './Globe';
import { hasMap, keepMap } from './keptMaps';
import { wayAlone } from './map/trackOf';
import { exampleArea, type Result } from './results';
import { standsStill, WebMap } from './WebMap';

/** So many times as large the web part draws a small map, so that it has the woods and the roads of a nearer map. */
const larger = { round: 1, small: 2 } as const;
/** How long the web part stays as it is once it has drawn its map, so that the phone's answer still reaches it, and once another page lies over this one, so that it has come up and can go, in ms. */
const stays = { drawn: 250, covered: 4_000 } as const;

/** A map that the page wants: of which drive, and how wide, in dp. */
export interface WantedMap {
  readonly drive: number;
  readonly place: RoundPlace;
  readonly side: number;
}

export const mapKey = (drive: number, place: RoundPlace): string => `${place} ${String(drive)}`;

interface DrawsMapsProps {
  /** Those that the page wants, the one that it needs first before the others. */
  wanted: readonly WantedMap[];
  found: ReadonlyMap<number, Result | undefined>;
  onMap: (drive: number, place: RoundPlace, picture: string) => void;
}

export function DrawsMaps({ wanted, found, onMap }: DrawsMapsProps) {
  const isSeen = useIsFocused();
  /** The maps that are done, and whether the phone cannot draw one. */
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const [isLost, setLost] = useState(false);
  const wants = useMemo(
    () =>
      wanted.find(({ drive, place, side }) => {
        const result = found.get(drive);
        return (
          result !== undefined &&
          !done.has(mapKey(drive, place)) &&
          !hasMap(drive, place, result, { width: side, height: side })
        );
      }),
    [wanted, found, done],
  );
  const [next, setNext] = useState<WantedMap>();
  const then = isSeen && !isLost ? wants : undefined;
  useEffect(() => {
    if (then === next) return undefined;
    const timer = setTimeout(
      () => {
        setNext(then);
      },
      next === undefined ? 0 : isSeen ? stays.drawn : stays.covered,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [then, next, isSeen]);
  const result = next === undefined ? undefined : found.get(next.drive);
  const [wide, isSmall] =
    next === undefined ? [0, false] : [larger[next.place] * next.side, next.place === 'small'];
  const card = useMemo(
    () => ({ width: wide, height: wide, isRound: true, ...(isSmall ? { isSmall } : {}) }),
    [wide, isSmall],
  );
  const track = useMemo(
    () => wayAlone(String(next?.drive), result?.lines ?? []),
    [next?.drive, result],
  );
  if (next === undefined || result === undefined) return null;
  const { place, side } = next;
  const { area } = result;
  return (
    <View
      style={[styles.hidden, { width: wide, height: wide }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="draws-maps"
    >
      <WebMap
        // Each size has a web part of its own, and so has the map of each area.
        key={`${place} ${area}`}
        {...standsStill}
        area={area === exampleArea ? undefined : area}
        track={track}
        card={card}
        onPicture={(picture, of) => {
          // The page may want another one by now, and this one is still good.
          const [drive, its] = [Number(of), found.get(Number(of))];
          if (its !== undefined) {
            keepMap(drive, place, its, { width: side, height: side }, picture);
            onMap(drive, place, picture);
          }
          setDone((all) => new Set(all).add(mapKey(drive, place)));
          return Promise.resolve();
        }}
        onLost={() => {
          setLost(true);
          return Promise.resolve();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', top: 0, start: 0 },
});
