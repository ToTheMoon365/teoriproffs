// The three ways on from a page with a ring (RingPage, WP-258), as small cards:
// each says with a picture and a few words how it stands, such as the week on
// Din plan.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { LockCorner } from '../access/LockCorner';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, pageMargin } from '../design/tokens';
import type { PartColours } from '../home/parts';

import { wayHigh } from './ringLayout';
import { cardStyles, shadowOf } from './ThingCard';

/** In dp at a fit of 1: the air between the cards and the room round them for their shadow, and how round a card is. */
const sizes = { gap: 10, air: 22, round: 22 } as const;
/** How wide and how high the picture of a way is, in dp at a fit of 1. */
export const wayArt = { wide: 62, high: 42 } as const;

export interface WayOn {
  id: string;
  name: string;
  line: string;
  art: ReactNode;
  locked?: boolean;
  onPress: () => void;
}

export function WaysOn({
  ways,
  look,
  testID,
}: {
  ways: readonly WayOn[];
  look: PartColours;
  testID: string;
}) {
  const fit = useFit();
  return (
    // Android keeps one picture of the cards with their shadows, which comes and goes as one.
    <View
      renderToHardwareTextureAndroid
      pointerEvents="box-none"
      style={[
        styles.row,
        {
          gap: sizes.gap * fit,
          paddingHorizontal: pageMargin * fit,
          paddingVertical: sizes.air * fit,
          marginVertical: -sizes.air * fit,
        },
      ]}
      testID={`${testID}-ways`}
    >
      {ways.map(({ id, name, line, art, locked = false, onPress }) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={`${name}, ${line}`}
          onPress={onPress}
          style={({ pressed }) => [
            cardStyles.card,
            shadowOf(look),
            styles.card,
            {
              minHeight: wayHigh * fit,
              borderRadius: sizes.round * fit,
              paddingHorizontal: 6 * fit,
              paddingVertical: 8 * fit,
            },
            pressed && cardStyles.pressed,
          ]}
          testID={`${testID}-${id}`}
        >
          <View style={[styles.art, { height: wayArt.high * fit }, locked && styles.pale]}>
            {art}
          </View>
          <AppText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={styles.name}
          >
            {name}
          </AppText>
          <AppText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={[styles.line, { color: look.ink }]}
            testID={`${testID}-${id}-line`}
          >
            {line}
          </AppText>
          {locked ? <LockCorner size={52 * fit} look={look} round={sizes.round / 52} /> : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  card: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  art: { alignItems: 'center', justifyContent: 'center' },
  pale: { opacity: 0.6 },
  name: { color: colours.text, fontSize: 15, lineHeight: 20, fontWeight: '600', marginTop: 4 },
  line: { fontSize: 13, lineHeight: 17 },
});
