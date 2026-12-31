// A small table of the chapter (D-242), such as how far a car goes before it stands still at
// each speed: the name on the left, what it comes to on the right, and a thin line between.
import { StyleSheet, View } from 'react-native';

import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';

import { type } from './bookType';
import type { NamedLine } from './chapter';
import type { Look } from './looks';
import { usePage } from './page';

export function TableRows({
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
    <View onLayout={put(id)} style={{ marginTop: 12 * fit }} testID="table-rows">
      {rows.map(({ name, line }, i) => (
        <View
          key={i}
          onLayout={put(`${id}.${String(i)}`)}
          style={[
            styles.row,
            i > 0 && styles.ruled,
            { gap: 20 * fit, paddingVertical: 13 * fit, borderColor: look.rule },
          ]}
          accessible
          accessibilityLabel={`${name.text}: ${line.text}`}
          accessibilityLanguage={name.language}
        >
          <ContentText
            language={name.language}
            style={[type.row, styles.name, { color: look.title }]}
          >
            {name.text}
          </ContentText>
          <ContentText
            language={line.language}
            style={[type.row, styles.line, { color: look.ink }]}
          >
            {line.text}
          </ContentText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  ruled: {
    borderTopWidth: 1,
  },
  name: {
    flexShrink: 1,
    fontWeight: '600',
  },
  line: {
    flexShrink: 1,
    textAlign: 'right',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
