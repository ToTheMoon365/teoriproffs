// The one sentence to take along from a page of the book (D-242): large, and a pen strokes
// under it line by line as one comes to it, as one marks a book of one's own.
import { useState } from 'react';
import { Animated, StyleSheet, View, type TextLayoutEvent } from 'react-native';

import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import type { ShownText } from '../../i18n/contentText';

import { type } from './bookType';
import type { Look } from './looks';
import { useArrival, usePage } from './page';

type Line = TextLayoutEvent['nativeEvent']['lines'][number];

export function KeyLine({ id, text, look }: { id: string; text: ShownText; look: Look }) {
  const fit = useFit();
  const { put } = usePage();
  const drawn = useArrival(id, 0.82, 0.58);
  const [lines, setLines] = useState<readonly Line[]>([]);
  return (
    <View
      onLayout={put(id)}
      style={{ marginTop: 34 * fit, marginBottom: 12 * fit }}
      testID="key-line"
    >
      {lines.map((line, i) => (
        <Stroke
          key={i}
          line={line}
          drawn={drawn}
          part={[i / lines.length, (i + 1) / lines.length]}
          colour={look.pen}
        />
      ))}
      <ContentText
        language={text.language}
        style={[type.key, { color: look.title }]}
        onTextLayout={({ nativeEvent }) => {
          setLines(nativeEvent.lines);
        }}
      >
        {text.text}
      </ContentText>
    </View>
  );
}

/** The stroke of the pen under one line, which begins when the one before it has ended. */
function Stroke({
  line,
  drawn,
  part: [begins, ends],
  colour,
}: {
  line: Line;
  drawn: ReturnType<typeof useArrival>;
  part: readonly [begins: number, ends: number];
  colour: string;
}) {
  const wide = line.width + 12;
  const stroke =
    typeof drawn === 'number'
      ? { transform: [{ scaleX: drawn }] }
      : {
          transform: [
            {
              translateX: drawn.interpolate({
                inputRange: [begins, ends],
                outputRange: [-wide / 2, 0],
                extrapolate: 'clamp',
              }),
            },
            {
              scaleX: drawn.interpolate({
                inputRange: [begins, ends],
                outputRange: [0.001, 1],
                extrapolate: 'clamp',
              }),
            },
          ],
        };
  return (
    <Animated.View
      style={[
        styles.stroke,
        {
          left: line.x - 6,
          width: wide,
          top: line.y + line.height * 0.52,
          height: line.height * 0.36,
          borderRadius: line.height * 0.12,
          backgroundColor: colour,
        },
        stroke,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  stroke: {
    position: 'absolute',
  },
});
