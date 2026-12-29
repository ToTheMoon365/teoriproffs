// The two lights of a take (D-242): the app's milk white by day, and a dark cabin at
// night, in which the lamps of the instrument glow.
import { colours } from '../../design/tokens';
import { bookColours } from '../bookColours';

export interface TakeLook {
  readonly ground: string;
  readonly title: string;
  readonly text: string;
  /** Small words, such as the names of the sources. */
  readonly quiet: string;
  /** What belongs to the book: the part, a number and the sections of the sources. */
  readonly ink: string;
  /** The line of the parts before one has read them, and after. */
  readonly track: string;
  readonly fill: string;
  /** The round of a number or a letter, and the one that the picture shows now. */
  readonly round: string;
  readonly roundInk: string;
}

export const day: TakeLook = {
  ground: colours.background,
  title: colours.text,
  text: colours.text,
  quiet: colours.mutedText,
  ink: bookColours.ink,
  track: 'rgba(70, 89, 26, 0.16)',
  fill: '#7fa03a',
  round: bookColours.pill,
  roundInk: bookColours.ink,
};

export const night: TakeLook = {
  ground: '#080d14',
  title: '#f5f8fc',
  text: '#d3deeb',
  quiet: '#a9b8ca',
  ink: '#c3de88',
  track: 'rgba(255, 255, 255, 0.2)',
  fill: '#c3de88',
  round: 'rgba(195, 222, 136, 0.16)',
  roundInk: '#c3de88',
};
