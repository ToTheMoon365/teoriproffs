// What flies between Home and a page (WP-258): the thing on the tile of a sign,
// which glides to its place on the page while the sign grows into that page. It
// lies over every page of the navigator, because it leaves the card that the
// page lies in. It is there before it flies, so that nothing has to be drawn
// for the first time on the way.
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import type { Landing } from '../part/arrival';

import { flyingStyle, largeShown, onWay, smallShown, type Opening, type Tile } from './growth';

/** What can fly, by the thing on Home. */
let flying: ReadonlyMap<string, ReactNode> = new Map();
const watching = new Set<() => void>();

function set(things: ReadonlyMap<string, ReactNode>): void {
  flying = things;
  for (const changed of watching) changed();
}

/** The thing of a sign can fly to its place on the page that has just been made, until that page is gone. */
export function fly(opening: Opening, tile: Tile, landing: Landing): () => void {
  const { thing } = opening;
  const one = <Flying opening={opening} tile={tile} landing={landing} />;
  set(new Map(flying).set(thing, one));
  return () => {
    if (flying.get(thing) !== one) return;
    const left = new Map(flying);
    left.delete(thing);
    set(left);
  };
}

/** Whether the page of a sign has said where its thing lands. */
export const canFly = ({ thing }: Opening): boolean => flying.has(thing);

export function FlightLayer() {
  const things = useSyncExternalStore(
    (changed) => {
      watching.add(changed);
      return () => {
        watching.delete(changed);
      };
    },
    () => flying,
  );
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.layer}
    >
      {[...things].map(([thing, one]) => (
        <View key={thing} style={StyleSheet.absoluteFill}>
          {one}
        </View>
      ))}
    </View>
  );
}

/** The thing on its way, round its foot: its small picture from the tile, and the thing as the page draws it. */
function Flying({ opening, tile, landing }: { opening: Opening; tile: Tile; landing: Landing }) {
  const { foot, square, thing } = landing;
  const [style] = useState(() => flyingStyle(opening, tile, landing));
  return (
    <Animated.View
      style={[
        styles.foot,
        { left: foot.x - 1, top: foot.y - 1, opacity: onWay(tile.flies) },
        style,
      ]}
    >
      <Animated.Image
        source={tile.thing}
        resizeMode="contain"
        fadeDuration={0}
        style={[
          styles.small,
          {
            left: 1 + square.x - square.side / 2,
            top: 1 + square.y - square.side / 2,
            width: square.side,
            height: square.side,
            opacity: smallShown,
          },
        ]}
      />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: largeShown }]}>
        {thing}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // What lies in it is placed from the left in every language, as on the screen.
  layer: { ...StyleSheet.absoluteFill, direction: 'ltr' },
  foot: { position: 'absolute', width: 2, height: 2 },
  small: { position: 'absolute' },
});
