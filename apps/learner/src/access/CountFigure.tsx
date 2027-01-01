import { StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';

import { countParts } from './countParts';

/**
 * How much there is of something, such as 324 skyltar: its number over what it
 * counts, or the words alone where they say the number.
 */
export function CountFigure({
  text,
  size = 22,
  colour = colours.text,
}: {
  text: string;
  /** The size of the number, in dp at a fit of 1. */
  size?: number;
  colour?: string;
}) {
  const fit = useFit();
  const { before, number, after } = countParts(text);
  return (
    <>
      {number === undefined ? null : (
        <AppText
          style={[
            styles.number,
            { color: colour, fontSize: size, lineHeight: Math.round(size * 1.27) },
          ]}
        >
          {number}
        </AppText>
      )}
      <AppText style={[styles.unit, { paddingHorizontal: 4 * fit }]}>
        {`${before}${after}`.trim()}
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  number: { fontWeight: '600', letterSpacing: -0.3, textAlign: 'center' },
  unit: { color: colours.mutedText, fontSize: 13.5, lineHeight: 18, textAlign: 'center' },
});
