import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes } from '../design/tokens';
import { useSink } from '../design/useSink';
import type { ShownText } from '../i18n/contentText';

import { ringSize } from './ShareRing';

interface SheetRowProps {
  /** What stands before the name, 56 dp wide, such as the typical sign of a group. */
  art: ReactNode;
  name: ShownText;
  /** The line under the name. */
  line: string;
  /** What stands at the end: an arrow, in its ring where the row counts something, or a lock. */
  end: ReactNode;
  /** What screen readers hear. */
  spoken: string;
  /** Whether a line parts it from the row over it. */
  parted: boolean;
  onPress: () => void;
  testID: string;
}

/** A row on the sheet of a part's page (PartPage), which sinks under a finger and opens a page. */
export function SheetRow({ art, name, line, end, spoken, parted, onPress, testID }: SheetRowProps) {
  const fit = useFit();
  const sink = useSink();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onPress}
      onPressIn={sink.onPressIn}
      onPressOut={sink.onPressOut}
      style={[{ minHeight: 78 * fit }, parted && styles.parted]}
      testID={testID}
    >
      <Animated.View
        style={[
          styles.row,
          { minHeight: 78 * fit, gap: 14 * fit, paddingVertical: 11 * fit },
          sink.style,
        ]}
      >
        {art}
        <View style={styles.words}>
          <ContentText language={name.language} style={styles.name}>
            {name.text}
          </ContentText>
          <AppText style={[styles.line, { marginTop: 1 * fit }]}>{line}</AppText>
        </View>
        <View style={[styles.end, { width: ringSize * fit }]}>{end}</View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  parted: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colours.divider },
  words: { flex: 1, minWidth: 0 },
  name: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  line: { color: colours.mutedText, fontSize: fontSizes.small },
  end: { alignItems: 'center' },
});
