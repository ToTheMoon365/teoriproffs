// The two lights of a chapter (D-242): the app's milk white by day, and a dark cabin at
// night, in which the lamps of the instrument glow. Dusk and dawn lie between them.
import { colours } from '../../design/tokens';
import { bookColours } from '../bookColours';

export interface Look {
  readonly ground: string;
  readonly title: string;
  readonly text: string;
  /** Small words, such as how long the chapter is. */
  readonly quiet: string;
  /** What belongs to the book, such as the number of a part. */
  readonly ink: string;
  /** The line of the parts before one has read them, and after. */
  readonly track: string;
  readonly fill: string;
  /** The stroke of the pen under the sentence to take along. */
  readonly pen: string;
  /** The line between rows. */
  readonly rule: string;
  /** The round of a letter, and the letter. */
  readonly round: string;
  readonly roundInk: string;
  /** The small box of the sources, also while one presses it. */
  readonly box: string;
  readonly boxPressed: string;
  /** The card of an advice: its ground and its word, and its lamp before and after it lights up. */
  readonly advice: {
    readonly ground: string;
    readonly label: string;
    readonly off: string;
    readonly on: string;
    readonly glow: string;
    readonly sign: string;
  };
}

export const day: Look = {
  ground: colours.background,
  title: colours.text,
  text: '#2b3749',
  quiet: colours.mutedText,
  ink: bookColours.ink,
  track: 'rgba(70, 89, 26, 0.16)',
  fill: '#7fa03a',
  pen: '#d5e89f',
  rule: 'rgba(70, 89, 26, 0.18)',
  round: bookColours.pill,
  roundInk: bookColours.ink,
  box: bookColours.tint,
  boxPressed: bookColours.pill,
  advice: {
    ground: '#fcefcd',
    label: '#7a5200',
    off: '#f3dfae',
    on: '#ffcf57',
    glow: 'rgba(255, 207, 87, 0.32)',
    sign: '#5c3d00',
  },
};

export const night: Look = {
  ground: '#080d14',
  title: '#f5f8fc',
  text: '#d3deeb',
  quiet: '#a9b8ca',
  ink: '#c3de88',
  track: 'rgba(255, 255, 255, 0.2)',
  fill: '#c3de88',
  pen: '#7a1f1c',
  rule: 'rgba(255, 255, 255, 0.12)',
  round: 'rgba(195, 222, 136, 0.16)',
  roundInk: '#c3de88',
  box: 'rgba(195, 222, 136, 0.13)',
  boxPressed: 'rgba(195, 222, 136, 0.24)',
  advice: {
    ground: '#1d1d1a',
    label: '#ffd266',
    off: '#3a3424',
    on: '#ffcf57',
    glow: 'rgba(255, 207, 87, 0.2)',
    sign: '#4a3200',
  },
};

/** The sky from the day to the night, from its top to its foot. Dawn is the same sky turned over. */
export const dusk: readonly (readonly [at: number, colour: string])[] = [
  [0, day.ground],
  [0.18, '#f8ead3'],
  [0.35, '#efc7a0'],
  [0.5, '#bd8d89'],
  [0.65, '#5f5b7a'],
  [0.8, '#212c47'],
  [0.92, '#0e1520'],
  [1, night.ground],
];
