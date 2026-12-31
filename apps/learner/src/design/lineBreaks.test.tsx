// How a text of the content breaks into lines: a number stays with what it
// counts, so that no line begins with "km/h", "kilo" or "oktober", and a word
// of one letter with the word after it.
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { ContentText } from './ContentText';
import { keptTogether } from './lineBreaks';

/** The text with the space that does not break written as _, and the joiner as +. */
const drawn = (text: string) =>
  keptTogether(text).replaceAll('\u00a0', '_').replaceAll('\u2060', '+');

describe('words that belong together', () => {
  it.each([
    ['Du kör i 50 km/h.', 'Du kör i_50_km/+h.'],
    ['Minst 1,6 millimeter', 'Minst 1,6_millimeter'],
    ['Högst 3 500 kilo', 'Högst 3_500_kilo'],
    ['från den 1 oktober till den 15 april', 'från den 1_oktober till den 15_april'],
    ['4 kap. 18 a §', '4_kap. 18_a_§'],
    ['det röda skenet (1).', 'det röda skenet_(1).'],
    ['säker i trafiken', 'säker i_trafiken'],
    ['I en elbil', 'I_en elbil'],
    ['En moped klass I ingår.', 'En moped klass_I ingår.'],
    ['A1, A2 eller A', 'A1, A2 eller_A'],
    ['moped klass II gäller', 'moped klass_II gäller'],
    ['٥٠ kilo och 50 كم', '٥٠ kilo och 50_كم'],
  ])('stay on one line: %s', (text, together) => {
    expect(drawn(text)).toBe(together);
  });

  it.each([
    'Farten är 50. Sedan svänger du.',
    'E4 och E20: håll avstånd',
    'Sikten (dimma) är kort',
  ])('leaves the rest as it is: %s', (text) => {
    expect(keptTogether(text)).toBe(text);
  });

  it('are drawn together, and a screen reader reads them as they were written', async () => {
    await render(
      <>
        <ContentText language="sv">Gränsen är 70 km/h.</ContentText>
        <ContentText language="sv">Klart efter 3 år.</ContentText>
      </>,
    );
    const limit = screen.getByLabelText('Gränsen är 70 km/h.');
    expect(limit.children).toEqual(['Gränsen är 70\u00a0km/\u2060h.']);
    expect(screen.getByText('Klart efter 3 år.').children).toEqual(['Klart efter 3\u00a0år.']);
  });
});
