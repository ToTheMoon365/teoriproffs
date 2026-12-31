// The positions of an automatic (D-242): the letter as it stands beside the lever, and
// what it does. The letter lights up as the picture shows it.
import { Animated, StyleSheet, View } from 'react-native';

import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';

import { type } from './bookType';
import type { NamedLine } from './chapter';
import type { Look } from './looks';
import { useArrival, usePage } from './page';

const round = 46;

export function LetterRows({
  id,
  rows,
  look,
}: {
  id: string;
  rows: readonly NamedLine[];
  look: Look;
}) {
  const fit = useFit();
  const { put } = usePage();
  return (
    <View onLayout={put(id)} style={{ marginTop: 12 * fit }}>
      {rows.map((row, i) => (
        <LetterRow
          key={i}
          id={`${id}.${String(i)}`}
          next={i === rows.length - 1 ? undefined : `${id}.${String(i + 1)}`}
          row={row}
          look={look}
        />
      ))}
    </View>
  );
}

function LetterRow({
  id,
  next,
  row,
  look,
}: {
  id: string;
  /** The row after it, whose letter takes over from it. */
  next: string | undefined;
  row: NamedLine;
  look: Look;
}) {
  const fit = useFit();
  const { put, line, still } = usePage();
  const comes = useArrival(id, line + 0.03, line - 0.03);
  const goes = useArrival(next ?? id, line + 0.03, line - 0.03);
  // The letter is lit while the picture shows it.
  const light = still || next === undefined ? comes : Animated.subtract(comes, goes);
  const disc = { width: round * fit, height: round * fit, borderRadius: (round / 2) * fit };
  const letter = (colour: string) => (
    <ContentText
      language={row.name.language}
      style={[styles.letter, row.name.text.length > 2 && styles.long, { color: colour }]}
    >
      {row.name.text}
    </ContentText>
  );
  return (
    <View
      onLayout={put(id)}
      style={[styles.row, { gap: 16 * fit, paddingVertical: 12 * fit }]}
      accessible
      accessibilityLabel={`${row.name.text}: ${row.line.text}`}
      accessibilityLanguage={row.name.language}
    >
      <View style={[styles.round, disc, { backgroundColor: look.round }]}>
        {letter(look.roundInk)}
        <Animated.View
          style={[styles.round, styles.lit, disc, { backgroundColor: look.ink, opacity: light }]}
        >
          {letter(look.ground)}
        </Animated.View>
      </View>
      <ContentText
        language={row.line.language}
        style={[type.words, styles.line, { color: look.text }]}
      >
        {row.line.text}
      </ContentText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lit: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  letter: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '600',
  },
  long: {
    fontSize: 16,
    lineHeight: 22,
  },
  line: {
    flex: 1,
  },
});
