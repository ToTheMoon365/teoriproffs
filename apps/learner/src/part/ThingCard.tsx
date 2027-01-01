import { memo, type ReactNode } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import type { PartColours } from '../home/parts';
import type { ShownText } from '../i18n/contentText';

import { PassRing } from './PassRing';

/** In dp at a fit of 1: the ring on a card, how thick it is, the thing in it, and a thing without a ring. */
const ring = { size: 61, thick: 5.5, thing: 43, alone: 66 } as const;

interface ThingCardProps {
  look: PartColours;
  name: ShownText;
  line: string;
  /** The colour of the line, where it has a meaning. */
  ink?: string | undefined;
  thing: ImageSourcePropType;
  /** How much the learner can of it, from 0 to 1, against the pass mark, in a ring round the thing. */
  share?: number | undefined;
  pass?: number | undefined;
  /** What screen readers hear, when it is more than the words. */
  spoken?: string | undefined;
  /** How far the card leans, in degrees. */
  lean: number;
  /** Whether it holds nothing to open now. */
  empty?: boolean;
  onPress: () => void;
  testID: string;
}

/** A card on the table with a thing, its name and a line, such as a test area on Övning (S43, S14, WP-258). */
export const ThingCard = memo(function ThingCard({
  look,
  name,
  line,
  ink,
  thing,
  share,
  pass,
  spoken,
  lean,
  empty = false,
  onPress,
  testID,
}: ThingCardProps) {
  const fit = useFit();
  const picture = (size: number): ReactNode => (
    <Image source={thing} fadeDuration={0} style={{ width: size * fit, height: size * fit }} />
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? `${name.text}, ${line}`}
      accessibilityState={{ disabled: empty }}
      disabled={empty}
      onPress={onPress}
      style={({ pressed }) => [
        cardStyles.card,
        shadowOf(look),
        styles.small,
        {
          borderRadius: 22 * fit,
          paddingHorizontal: 10 * fit,
          transform: [
            { rotate: pressed ? '0deg' : `${String(lean)}deg` },
            { scale: pressed ? 0.97 : 1 },
          ],
        },
        empty && styles.empty,
      ]}
      testID={testID}
    >
      {share === undefined ? (
        <View style={[styles.middle, { height: ring.size * fit }]}>{picture(ring.alone)}</View>
      ) : (
        <PassRing
          size={ring.size * fit}
          thick={ring.thick * fit}
          share={share}
          pass={pass}
          look={look}
        >
          {picture(ring.thing)}
        </PassRing>
      )}
      <ContentText
        language={name.language}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[styles.name, { marginTop: 8 * fit }]}
      >
        {name.text}
      </ContentText>
      <AppText
        style={[styles.line, { color: ink ?? look.ink }, ink !== undefined && styles.says]}
        testID={`${testID}-line`}
      >
        {line}
      </AppText>
    </Pressable>
  );
});

/** The paper of a card on a table. */
export const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: '#fdfdfb',
    experimental_backgroundImage: 'linear-gradient(165deg, #ffffff, #f8f7f5)',
  },
  pressed: { transform: [{ scale: 0.98 }] },
});

/** Its shadow, in the ink of its part. */
export const shadowOf = ({ ink }: PartColours) => ({
  boxShadow: `0 1.5px 0 ${ink}1f, 0 9px 18px -8px ${ink}42`,
});

const styles = StyleSheet.create({
  small: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  empty: { opacity: 0.5 },
  name: { fontSize: 15, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
  line: { fontSize: 13.5, lineHeight: 18 },
  says: { fontWeight: '600' },
});
