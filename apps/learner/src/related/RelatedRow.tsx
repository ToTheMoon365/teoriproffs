// The ways to what belongs to the thing on a page (WP-258), such as the lesson,
// the sign and the questions of an exercise: small cards beside each other,
// each with its picture and one word.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { LockCorner } from '../access/LockCorner';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import type { PartColours } from '../home/parts';
import { cardStyles, shadowOf } from '../part/ThingCard';

/** In dp at a fit of 1: a card with the least and the most of its height, the air between the cards, and the room for their shadow. */
export const relatedSizes = { width: 110, least: 88, most: 110, gap: 10, air: 22 } as const;
/** How high the picture on a card is against the card. */
const art = 0.51;
const round = 22;

export interface RelatedWay {
  id: 'lesson' | 'sign' | 'questions';
  /** Its one word, and what screen readers hear. */
  word: string;
  spoken: string;
  /** Its picture, as high as this, in dp at a fit of 1. */
  art: (high: number) => ReactNode;
  /** Whether it comes with Hela vägen, so that a press says why. */
  locked: boolean;
  onPress: () => void;
}

interface RelatedRowProps {
  ways: readonly RelatedWay[];
  look: PartColours;
  /** How high a card is, in dp at a fit of 1. */
  height?: number;
}

export function RelatedRow({ ways, look, height = relatedSizes.least }: RelatedRowProps) {
  const fit = useFit();
  return (
    // Android keeps one picture of the cards with their shadows, which comes and goes as one.
    <View
      renderToHardwareTextureAndroid
      pointerEvents="box-none"
      style={[
        styles.row,
        {
          gap: relatedSizes.gap * fit,
          padding: relatedSizes.air * fit,
          margin: -relatedSizes.air * fit,
        },
      ]}
      testID="related"
    >
      {ways.map((way) => (
        <WayCard key={way.id} way={way} look={look} height={height} />
      ))}
    </View>
  );
}

function WayCard({
  way: { id, word, spoken, art: picture, locked, onPress },
  look,
  height,
}: {
  way: RelatedWay;
  look: PartColours;
  height: number;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onPress}
      style={({ pressed }) => [
        cardStyles.card,
        shadowOf(look),
        styles.card,
        {
          width: relatedSizes.width * fit,
          minHeight: height * fit,
          borderRadius: round * fit,
          gap: 5 * fit,
        },
        pressed && cardStyles.pressed,
      ]}
      testID={`related-${id}`}
    >
      <View style={[styles.art, { height: art * height * fit }, locked && styles.pale]}>
        {picture(art * height)}
      </View>
      <AppText numberOfLines={1} style={styles.word}>
        {word}
      </AppText>
      {locked ? <LockCorner size={52 * fit} look={look} round={round / 52} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', alignSelf: 'center' },
  card: { alignItems: 'center', justifyContent: 'center' },
  art: { alignItems: 'center', justifyContent: 'center' },
  pale: { opacity: 0.6 },
  word: { fontSize: 14.5, lineHeight: 19, fontWeight: '600' },
});
