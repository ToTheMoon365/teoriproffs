// The boards beside the simulator's motorway. Their names fit the place: the
// exit goes to Ornäs and the motorway on to Falun, as the official picture of
// the board before an exit has it. What such a board says is up to where it
// stands (Vägmärkesförordningen 2 kap. 17 §), so they are laid out of pieces
// of the official pictures: the board and the arrow of their own sign, and
// whole words and figures of others. What one reaches by the motorway stands
// on green, and what one reaches by another road on blue (TSFS 2019:74, 7 kap.
// 2 §). A ground with the outline of the sign comes first, by which the world
// cuts it out. `sign-pictures.test.ts` holds the pictures in the app equal to
// these.
import { readFileSync } from 'node:fs';
import path from 'node:path';

const media = path.join(import.meta.dirname, '../../content/se-b/media');
/** The pieces of an official picture, in the order in which they are painted, from one to another. */
const pieces = (sign: string, first: number, last = first): string[] =>
  Array.from(
    readFileSync(path.join(media, `sign-${sign}-1.svg`), 'utf8').matchAll(/<path [^>]+>/g),
    ([piece]) => piece,
  ).slice(first, last + 1);

const short = (value: number): string => String(Math.round(value * 100) / 100);
/** Moves pieces to the right and down. Every point of an outline but its first one counts from the point before. */
const moved = (all: readonly string[], right: number, down: number): string[] =>
  all.map((piece) =>
    piece.replace(
      /M(-?[\d.]+) (-?[\d.]+)/,
      (_, x, y) => `M${short(Number(x) + right)} ${short(Number(y) + down)}`,
    ),
  );
/** Makes pieces so many times as large. */
const sized = (all: readonly string[], by: number): string[] =>
  all.map((piece) =>
    piece.replace(/d="[^"]+"/, (steps) =>
      steps.replace(/-?\d*\.?\d+/g, (value) => short(Number(value) * by)),
    ),
  );
/** Makes a board so much narrower: its two long edges, but not its corners. */
const narrower = (all: readonly string[], by: number): string[] =>
  all.map((piece) =>
    piece.replace(/h(-?[\d.]+)/g, (edge, value) => {
      const wide = Number(value);
      return Math.abs(wide) < by ? edge : `h${short(wide - Math.sign(wide) * by)}`;
    }),
  );
/** The colours of the official pictures: that of a public road, and that of a motorway. */
const [blue, green] = ['#005596', '#008065'];
/** What one reaches by a motorway. */
const byMotorway = (all: readonly string[]): string[] =>
  all.map((piece) => piece.replaceAll(blue, green));
/** The ground under a sign of more parts than one, by the steps of its outline. */
const ground = (steps: string): string[] => [`<path d="${steps}" fill="${blue}"/>`];
const picture = (wide: number, high: number, ...all: readonly string[][]): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${short(wide)} ${short(high)}">${all.flat().join('')}</svg>`;

/** The board where the exit begins is as much smaller as it needs to be for one name. */
const small = 0.72;
/** The board with the distances is so much narrower, because these names are shorter. */
const less = 235;
/** The board one kilometre before the exit is so much wider, because its distance has one more figure. */
const more = 44;

/** What the two boards before the exit have in common: the way on along road 50, and the one to Ornäs. */
const beforeExit = (wider = 0): string[] => [
  ...ground(
    `M0.5 0.5v345.8h${short(459.4 + wider)}v-200.3h${short(-124.5 - wider)}v-145.5h-334.9z`,
  ),
  ...[0, 2, 4].flatMap((first) => byMotorway(pieces('f4', first))),
  ...[1, 3, 5].flatMap((first) => narrower(pieces('f4', first), -wider)),
  // The number of the road stands on a plate of its own colour.
  ...pieces('f4', 6, 20),
  ...pieces('f4', 27, 28),
];

export const boards = {
  /** "Ornäs 500 m", as in the official picture. */
  'F4 500': picture(460.4, 346.8, beforeExit(), pieces('f4', 21, 26)),
  /** "Ornäs 1000 m". */
  'F4 1000': picture(
    460.4 + more,
    346.8,
    beforeExit(more),
    moved(pieces('f13', 17), -420.5, 232),
    moved(pieces('f4', 22, 23), -17.7, 0),
    moved(pieces('f4', 22, 23), 43, 0),
    moved(pieces('f4', 22, 23), 103.7, 0),
    moved(pieces('f4', 26), more, 0),
  ),
  /** "Ornäs" with the arrow of the exit. */
  F7: picture(
    663.9 * small,
    241.7 * small,
    sized([...pieces('f7', 0, 2), ...pieces('f7', 27)], small),
    moved(pieces('f4', 11, 20), -121.8, -127.2),
  ),
  /** "Mora 105" and "Falun 15". */
  F13: picture(
    742.2 - less,
    201.2,
    byMotorway([
      ...narrower(pieces('f13', 0, 2), less),
      ...moved(pieces('f7', 8, 14), -171.6, -15.4),
      ...moved(pieces('f13', 14, 17), -less, 0),
      ...moved(pieces('f1', 3, 8), -172, 70.6),
      ...moved(pieces('f13', 14), -less, 86.5),
      ...moved(pieces('f13', 17), 61.5 - less, 86.5),
    ]),
  ),
  X4: picture(362.8, 578.3, ground('M0 0v578.3h362.8v-578.3h-362.8z'), pieces('x4', 0, 6)),
} as const;
