// How a text breaks into lines. Android's own way evens out the lines of a
// paragraph and leaves room at the end of each, so a question broke off in
// the middle of the row (the PO, 2026-12-22). A question fills each line
// before it breaks, as iOS does (D-181).

/** Fills each line of a question before the text breaks to the next. */
export const fullLines = { textBreakStrategy: 'simple', lineBreakStrategyIOS: 'none' } as const;

/**
 * Keeps together what one reads as one: a number with what it counts, a date,
 * a section of a law, "km/h", a number of a picture or a letter such as in
 * "klass I" with the word before it, and any other word of one letter with
 * the word after it. So no line begins with "km/h", "kilo", "oktober" or
 * "(1)", and none ends with "i".
 */
export function keptTogether(text: string): string {
  return text
    .replace(/(\p{Ll}) (?=(?:\p{Lu}|I{2,3})(?![\p{L}\d]))/gu, '$1\u00a0')
    .replace(/(?<![\p{L}\d\u00a0])(\d+(?:[.,]\d+)*|\p{L}) (?=[\p{L}\d§%°])/gu, '$1\u00a0')
    .replace(/ (?=\(\d+\))/gu, '\u00a0')
    .replace(/km\/h/gu, 'km/\u2060h');
}
