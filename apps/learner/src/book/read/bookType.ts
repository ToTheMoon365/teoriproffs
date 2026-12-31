// The type of a chapter (D-242), in dp. The words that one reads are in the app's own
// typeface, which is made for easy reading. The titles are in Literata, which is made for
// books on a screen, so that one sees at once that this is a book.
import { StyleSheet } from 'react-native';

/** The typeface of the titles of the book. fonts.ts loads it. */
export const bookFont = 'Literata';

const titles = { fontFamily: bookFont, fontWeight: '600' } as const;

export const type = StyleSheet.create({
  title: { ...titles, fontSize: 46, lineHeight: 53, letterSpacing: -0.6 },
  intro: { fontSize: 20, lineHeight: 32 },
  /** The number of a part is as high as two lines of its title beside it. */
  number: { ...titles, fontSize: 78, lineHeight: 86, letterSpacing: -1 },
  part: { ...titles, fontSize: 34, lineHeight: 42, letterSpacing: -0.4 },
  /** The words that open a part. */
  lead: { fontSize: 20, lineHeight: 32 },
  step: { ...titles, fontSize: 27, lineHeight: 35, letterSpacing: -0.2 },
  words: { fontSize: 18, lineHeight: 30 },
  /** The one sentence to take along. */
  key: { ...titles, fontSize: 28, lineHeight: 40, letterSpacing: -0.2 },
  row: { fontSize: 17, lineHeight: 27 },
  remember: { ...titles, fontSize: 22, lineHeight: 32 },
  /** A question of the check, which one reads as one sentence. */
  question: { ...titles, fontSize: 24, lineHeight: 33, letterSpacing: -0.2 },
  small: { fontSize: 14, lineHeight: 20 },
});

/** The types that are titles, which break their lines so that each is about as long. */
export const titled = {
  title: true,
  part: true,
  step: true,
  key: true,
  remember: true,
  question: true,
} as const;
