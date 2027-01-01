// A place or an exercise of Simulator as a card on the table (S34, S53, WP-258):
// its small world, its name, and how much of it the learner has solved.
import type { RiskGrade } from '@teoriproffs/core';
import type { StoredSituation } from '@teoriproffs/local-store';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { LockCorner } from '../../access/LockCorner';
import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { meaningColours } from '../../design/tokens';
import { partColours } from '../../home/parts';
import type { ShownText } from '../../i18n/contentText';
import type { TablePlace } from '../../part/table';
import { cardStyles, shadowOf } from '../../part/ThingCard';
import { RiskTriangles } from '../RiskMark';
import { pictureShape, SituationPicture, worldIn } from '../SituationPicture';

const look = partColours.sim;
const round = 22;
/** How high the words are with the air round them, in dp at a fit of 1, and how wide a world is at most against its card. */
const words = 64;
const wide = 0.94;
/** A card that is wider than this, in dp at a fit of 1, has larger words. */
const large = 150;

interface WorldCardProps {
  name: ShownText;
  line: string;
  spoken: string;
  /** The situation whose picture it is. */
  face: StoredSituation;
  /** How dangerous it is what it is about. */
  risk?: RiskGrade | undefined;
  /** Whether the learner has solved all of it. */
  solved: boolean;
  locked: boolean;
  /** Where it lies on the table. */
  place: TablePlace;
  onPress: () => void;
  testID: string;
}

export const WorldCard = memo(function WorldCard({
  name,
  line,
  spoken,
  face,
  risk,
  solved,
  locked,
  place,
  onPress,
  testID,
}: WorldCardProps) {
  const fit = useFit();
  // The lower edge of its picture is only the shadow of the world, and may lie under the words.
  const world = Math.min(
    wide * place.width,
    ((place.height - words * fit) / worldIn.bottom) * pictureShape,
  );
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
          borderRadius: round * fit,
          paddingHorizontal: 6 * fit,
          transform: [
            { rotate: pressed ? '0deg' : `${String(place.lean)}deg` },
            { scale: pressed ? 0.97 : 1 },
          ],
        },
      ]}
      testID={testID}
    >
      <SituationPicture
        situation={face}
        style={[
          { width: world, marginBottom: -(1 - worldIn.bottom) * (world / pictureShape) },
          locked && styles.pale,
        ]}
      />
      <ContentText
        language={name.language}
        // One long word gets smaller, and is never cut in two.
        numberOfLines={name.text.includes(' ') ? 2 : 1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.name, place.width > large * fit && styles.large, { marginTop: 5 * fit }]}
      >
        {name.text}
      </ContentText>
      <AppText
        style={[
          styles.line,
          place.width > large * fit && styles.largeLine,
          { color: solved ? meaningColours.good.ink : look.ink },
        ]}
        testID={`${testID}-line`}
      >
        {line}
      </AppText>
      {risk === undefined ? null : (
        <View style={[styles.risk, { top: 11 * fit, left: 11 * fit }]} testID={`${testID}-risk`}>
          <RiskTriangles grade={risk} size={9} />
        </View>
      )}
      {locked ? <LockCorner size={60 * fit} look={look} round={round / 60} /> : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pale: { opacity: 0.55 },
  name: { fontSize: 15, lineHeight: 18, fontWeight: '600', textAlign: 'center' },
  large: { fontSize: 17.5, lineHeight: 22, letterSpacing: -0.2 },
  line: { fontSize: 13, lineHeight: 17, textAlign: 'center' },
  largeLine: { fontSize: 14.5, lineHeight: 19 },
  risk: { position: 'absolute' },
});
