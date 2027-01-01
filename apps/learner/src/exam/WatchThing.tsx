import { Image, StyleSheet, View } from 'react-native';

import watch from '../../assets/exam/watch-small.webp';
import { useFit } from '../design/fit';
import { thingRoom } from '../part/PartThing';

import { discSize } from './stage/Watch';
import { drawn } from './stage/watchLayout';
import { TimeDisc } from './stage/TimeDisc';
import { useTimeLeft } from './timeLeft';

/** How large the watch is, in dp at a fit of 1. */
const side = 116;

/** The stopwatch of an exam over the title of a popup, with the time that is left in its dial. */
export function WatchThing({ startedAt, endsAt }: { startedAt: number; endsAt: number }) {
  const fit = useFit();
  const share = Math.min(1, useTimeLeft(endsAt) / (endsAt - startedAt));
  const size = side * fit;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.room, { width: size, height: thingRoom * fit }]}
      testID="watch-thing"
    >
      <View style={{ width: size, height: size }}>
        <Image source={watch} fadeDuration={0} style={{ width: size, height: size }} />
        <View style={[styles.dial, { left: size / 2, top: drawn.middle * size }]}>
          <TimeDisc size={discSize * size} share={share} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  room: { alignItems: 'center', justifyContent: 'center' },
  dial: { position: 'absolute' },
});
