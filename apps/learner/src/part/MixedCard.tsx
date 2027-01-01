import ArrowRight from 'lucide-react-native/icons/arrow-right';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { goGreen } from '../design/GoButton';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import type { PartColours } from '../home/parts';

import { cardStyles, shadowOf } from './ThingCard';

interface MixedCardProps {
  look: PartColours;
  /** What stands before its words, such as the cards of Övning. */
  art: ReactNode;
  name: string;
  line: string;
  onPress: () => void;
  testID: string;
}

/** The wide card that lies first on a table and takes some of everything there (WP-258), with the way in. */
export function MixedCard({ look, art, name, line, onPress, testID }: MixedCardProps) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${line}`}
      onPress={onPress}
      style={({ pressed }) => [
        cardStyles.card,
        shadowOf(look),
        styles.card,
        {
          borderRadius: 22 * fit,
          gap: 14 * fit,
          paddingStart: 14 * fit,
          paddingEnd: 16 * fit,
        },
        pressed && cardStyles.pressed,
      ]}
      testID={testID}
    >
      {art}
      <View style={styles.fill}>
        <AppText style={styles.name}>{name}</AppText>
        <AppText numberOfLines={3} style={[styles.line, { color: look.ink }]}>
          {line}
        </AppText>
      </View>
      <View style={[styles.go, { width: 40 * fit, height: 40 * fit, borderRadius: 20 * fit }]}>
        <Icon icon={ArrowRight} directional colour={colours.onAccent} size={21} strokeWidth={2.2} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  name: { fontSize: 19, lineHeight: 25, fontWeight: '600', letterSpacing: -0.2 },
  line: { fontSize: 13.5, lineHeight: 18 },
  go: { alignItems: 'center', justifyContent: 'center', backgroundColor: goGreen.middle },
});
