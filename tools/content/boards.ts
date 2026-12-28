// The boards beside the simulator's roads. Their names fit the place: the
// motorway goes on to Falun with an exit to Ornäs, as the official picture of
// the board before an exit has it, and the roundabout has the way to Falun
// too. What such a board says is up to where it stands (Vägmärkesförordningen
// 2 kap. 17 §), so they are laid out of pieces of the official pictures: the
// board and the arrow of their own sign, and words, letters and figures of
// others. What one reaches by the motorway stands on green, and what one
// reaches by another road on blue (TSFS 2019:74, 7 kap. 2 §). A ground with the outline of the sign comes first, by which the world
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

/** The colours of what is written on a board, and of what is behind it. */
interface Colours {
  readonly ink: string;
  readonly ground: string;
}
const [white, black] = ['#ffffff', '#000000'];
/** Along a public road and to it, and to places in the town (Vägmärkesförordningen 2 kap. 14 §). */
const publicRoad: Colours = { ink: white, ground: blue };
const inTown: Colours = { ink: black, ground: white };
/** Paints pieces anew: what is written in their own ink, and all else as the ground. */
const painted = (all: readonly string[], ink: string, colours: Colours): string[] =>
  all.map((piece) =>
    piece.replace(
      /fill="([^"]+)"/,
      (_, fill) => `fill="${fill === ink ? colours.ink : colours.ground}"`,
    ),
  );

/** How high the capital letters are in the pictures that lend their letters, and what they are written in. */
const writing = {
  f1: { high: 48.2, ink: white },
  f6: { high: 48.2, ink: white },
  f11: { high: 46.9, ink: black },
  f13: { high: 48.2, ink: white },
  j3: { high: 45.3, ink: black },
  t13: { high: 45.4, ink: black },
  t14: { high: 96.4, ink: white },
  t3: { high: 93.8, ink: black },
} as const;
/** Where a letter is in an official picture: the sign, the line that it stands on, and its pieces. */
type Letter = readonly [sign: keyof typeof writing, foot: number, ...pieces: readonly number[]];
const capitals: Readonly<Record<string, Letter>> = {
  A: ['f1', 97.4, 4, 5],
  B: ['f6', 242.4, 29, 30, 31],
  C: ['f13', 81.5, 7],
  E: ['f1', 290.1, 14],
  F: ['f1', 97.4, 3],
  G: ['f1', 290.1, 22],
  H: ['f13', 81.5, 9],
  L: ['f1', 97.4, 6],
  M: ['f13', 81.5, 13],
  N: ['f1', 97.4, 8],
  O: ['f13', 81.5, 5, 6],
  R: ['f6', 387.6, 45, 46],
  T: ['f13', 81.5, 4],
  U: ['f1', 97.4, 7],
  Ä: ['f6', 96.9, 19, 20, 21, 22],
};
const ofStreets: Readonly<Record<string, Letter>> = {
  S: ['t3', 137.9, 3],
  a: ['j3', 103.7, 17, 24],
  g: ['f11', 69.4, 10, 15],
  l: ['t13', 66.7, 4],
  n: ['f11', 69.4, 12],
  o: ['t14', 292.5, 5, 22],
  t: ['t14', 292.5, 4],
};

/** How far a piece reaches to the left and to the right. */
function edgesOf(piece: string): number[] {
  let x = 0;
  const edges: number[] = [];
  const [, outline = ''] = piece.split('"');
  for (const [, step, numbers = ''] of outline.matchAll(/([Mlhvc])([^Mlhvcz]+)/g)) {
    const by = Array.from(numbers.matchAll(/-?\d*\.?\d+/g), Number);
    const [a = 0, , , , e = 0] = by;
    // A bend of a letter reaches at most a hair farther than its ends.
    if (step === 'M') x = a;
    else if (step === 'c') x += e;
    else if (step !== 'v') x += a;
    edges.push(x);
  }
  return edges;
}

/** How a word stands on its board: where it begins, its line, how high its capitals are and how far apart its letters. */
interface Line {
  readonly left: number;
  readonly foot: number;
  readonly high: number;
  readonly apart: number;
}
/** Sets a word in official letters, and tells where it ends. */
function word(
  text: string,
  letters: Readonly<Record<string, Letter>>,
  { left, foot, high, apart }: Line,
  colours: Colours,
): { readonly written: string[]; readonly right: number } {
  let at = left;
  const written: string[] = [];
  for (const letter of text) {
    const found = letters[letter];
    if (found === undefined) throw new Error(`No official picture has the letter ${letter}`);
    const [sign, own, ...numbers] = found;
    const { high: tall, ink } = writing[sign];
    const shape = numbers.flatMap((number) => pieces(sign, number));
    const edges = shape.flatMap(edgesOf);
    const [from, to] = [Math.min(...edges), Math.max(...edges)];
    const by = high / tall;
    const set = moved(sized(moved(shape, -from, -own), by), at, foot);
    written.push(...painted(set, ink, colours));
    at += (to - from) * by + apart;
  }
  return { written, right: at - apart };
}

/** A direction sign: the official one, as much shorter as its name asks for. */
function pointer(name: string, colours: Colours): string {
  const line = { left: 34.2, foot: 92.3, high: 48.2, apart: 19.5 };
  const { written, right } = word(name, capitals, line, colours);
  const shorter = 591.4 - right;
  const board = painted(moved(narrower(pieces('f5', 0, 2), shorter), -shorter, 0), white, colours);
  return picture(693.2 - shorter, 125.1, board, written);
}

/** The sign with the name of a street, as much shorter as its name asks for. */
function street(name: string): string {
  const line = { left: 30.8, foot: 69.4, high: 46.9, apart: 9.1 };
  const { written, right } = word(name, ofStreets, line, inTown);
  const shorter = 364.2 - right;
  return picture(394.57 - shorter, 102.99, narrower(pieces('f11', 0, 2), shorter), written);
}

/**
 * The direction signs of the roundabout and the names of the streets. In a town
 * the ground is white, and blue along the public road through it (TSFS 2019:74,
 * 7 kap. 1 §).
 */
export const townBoards = {
  'F5 Centrum': pointer('CENTRUM', inTown),
  'F5 Falun': pointer('FALUN', publicRoad),
  'F5 Hamnen': pointer('HAMNEN', inTown),
  'F5 Borlänge': pointer('BORLÄNGE', publicRoad),
  'F11 Solgatan': street('Solgatan'),
  'F11 Hemvägen': picture(394.57, 102.99, pieces('f11', 0, 16)),
} as const;
