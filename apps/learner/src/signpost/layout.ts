// Where everything stands on the Home with the signpost (WP-258): six direction
// signs on one post, one for each part of the app, the greeting over them and
// what to do today under them. The pictures and their numbers come from the
// sketch, which is drawn for a phone of 393 by 852 dp. On another phone the
// signs keep their shape and grow with its width, and the post stretches a
// little, so that the signs share the room between the greeting and the foot.
import type { Part } from '../home/parts';
import { directionOf, type Language } from '../i18n/languages';

import { eyes, seen } from './turning';

/** A place on the screen, in dp from its upper left corner. */
export interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Point {
  x: number;
  y: number;
}

/** The parts of the app that have a sign, from the top of the post. */
export const signs = [
  'book',
  'signs',
  'practice',
  'exam',
  'sim',
  'drive',
] as const satisfies Part[];
export type Sign = (typeof signs)[number];

/**
 * A sign as the sketch has it from straight in front: its picture with its
 * lower edge, its face, and the middle of its coloured square. Each one has a
 * direction of its own, in degrees, as on a post by the road: its right end is
 * farther away from the learner when this is over 0, and its left end when it
 * is under.
 */
interface Drawn {
  picture: Place;
  face: Place;
  square: Point;
  direction: number;
}

const place = (x: number, y: number, width: number, height: number): Place => ({
  x,
  y,
  width,
  height,
});

/** How high the face of every sign is. */
const faceHigh = 51.16;
/** What a sign has in every language: how far down its picture begins and how high that is, where its face begins, the middle of its square, and its direction. */
const rows: Readonly<
  Record<Sign, { picture: number; high: number; face: number; square: number; direction: number }>
> = {
  book: { picture: 138, high: 56, face: 138.85, square: 164.42, direction: 9 },
  signs: { picture: 224, high: 55, face: 224.79, square: 250.37, direction: -12 },
  practice: { picture: 310, high: 55, face: 310.73, square: 336.31, direction: -7 },
  exam: { picture: 395, high: 55, face: 396.68, square: 422.26, direction: -8 },
  sim: { picture: 481, high: 55, face: 482.62, square: 508.2, direction: 14 },
  drive: { picture: 567, high: 54, face: 568.57, square: 594.14, direction: 9 },
};
/** A sign is as long as its word in the language: where its picture begins and how long that is, the same for its face, and the middle of its square. */
const lengths: Readonly<
  Record<Language, Readonly<Record<Sign, readonly [number, number, number, number, number]>>>
> = {
  sv: {
    book: [54, 326, 55.39, 323.23, 84.29],
    signs: [25, 287, 25.9, 284.33, 281.33],
    practice: [107, 223, 108.66, 219.61, 137.56],
    exam: [85, 187, 86, 184.17, 241.26],
    sim: [88, 270, 89.75, 266.88, 118.65],
    drive: [17, 299, 18.58, 296.53, 286.21],
  },
  en: {
    book: [109, 218, 110.12, 215.94, 139.03],
    signs: [25, 286, 26.5, 283.33, 280.93],
    practice: [98, 245, 99.56, 242.34, 128.47],
    exam: [84, 188, 85.71, 184.66, 241.46],
    sim: [88, 270, 89.75, 266.88, 118.65],
    drive: [59, 230, 60.4, 226.83, 258.33],
  },
  ar: {
    book: [85, 278, 86.18, 275.81, 115.08],
    signs: [42, 258, 43.33, 255.29, 269.71],
    practice: [121, 187, 122.87, 184.08, 151.77],
    exam: [87, 183, 88.24, 180.43, 239.77],
    sim: [118, 196, 119.18, 193.31, 148.08],
    drive: [13, 314, 14.38, 310.83, 296.3],
  },
  so: {
    book: [94, 256, 95.28, 253.04, 124.19],
    signs: [13, 325, 14.38, 322.47, 307.95],
    practice: [121, 187, 122.87, 184.06, 151.78],
    exam: [47, 249, 48.6, 246.5, 266.19],
    sim: [88, 270, 89.75, 266.88, 118.65],
    drive: [51, 243, 52.13, 240.62, 263.85],
  },
};

function drawnIn(language: Language, sign: Sign): Drawn {
  const { picture, high, face, square, direction } = rows[sign];
  const [pictureFrom, pictureLong, faceFrom, faceLong, squareAt] = lengths[language][sign];
  return {
    picture: place(pictureFrom, picture, pictureLong, high),
    face: place(faceFrom, face, faceLong, faceHigh),
    square: { x: squareAt, y: square },
    direction,
  };
}

/** The post, whose picture goes out in the ground at its lower end. */
const drawnPost = place(184, 117, 25, 583);
/** The width of the phone of the sketch, and the middle of the post on it. */
const drawnWidth = 393;
const drawnMiddle = 196.5;

const middleOf = ({ x, width }: Place) => x + width / 2;

/** From the phone's upper bar down to the post, and from the post down to its lower bar, in dp of the sketch. */
const head = { over: 6, height: 48, under: 10 } as const;
const foot = { over: 2, height: 58, under: 18 } as const;
/**
 * The signpost stands a step away from the learner, so that Home is calm to
 * meet: this large against the sketch, with this share of the room that it
 * leaves over it. On a small phone it comes closer, so that a finger still
 * finds a sign of the least height, in dp.
 */
const away = { size: 0.88, over: 0.46, least: 44 } as const;
/** The coloured square of a sign and the picture of the thing on it, in dp of the sketch. */
export const drawnTile = { half: 18.98, thing: 38.72 } as const;
/** How far over and under a sign it still takes the touch, in dp of the sketch. */
export const signSlop = 10;
/** How little and how much the post may stretch. A phone that is lower still has smaller signs. */
const stretch = { least: 0.92, most: 1.08 } as const;
/** The most that the signs grow, as on a tablet. */
const mostScale = 1.6;

/** The round of the gear, and the room at its side. */
const gear = { size: 48, side: 14 } as const;
/** The round button of the plan, the button of the next step, and the room at their sides and between them. */
const buttons = { side: 20, between: 14 } as const;

/** Where a sign stands. */
export interface SignPlace {
  /** Where it is seen as it stands still, which takes the touch. */
  face: Place;
  /** What lies under it from its one end to the other, though it leans: its card comes out from there. */
  under: Place;
  /** What it turns round, from the upper left corner of its face: the middle of the post at the height of the eyes. */
  pivot: Point;
  /** Its picture from straight in front and the middle of its coloured square, from the pivot. */
  picture: Place;
  square: Point;
  /** Where the middle of that square is seen on the screen, how large it is there, and how much narrower, since the sign leans. */
  tile: Point & { large: number; wide: number };
  /** Its own direction, in radians. */
  direction: number;
  /** The way that it points: 1 to the right and -1 to the left. */
  side: 1 | -1;
}

interface Layout {
  /** The size of everything against the sketch, and that of the signs and their post. */
  scale: number;
  signScale: number;
  post: Place;
  signs: Readonly<Record<Sign, SignPlace>>;
  /** How far down the screen the eyes are that see the signs. */
  eyes: number;
  /** The row of the greeting, and the gear at its end, which opens the settings. */
  head: Place;
  gear: Place;
  /** From the gear to the end of that row. */
  gearSide: number;
  plan: Place;
  start: Place;
}

/**
 * Where everything stands on a screen, between the bars of the phone. In a
 * language that reads from the right the buttons change sides, while the signs
 * point as they do by the road.
 */
export function layoutOf(
  screen: { width: number; height: number },
  bars: { top: number; bottom: number },
  language: Language,
): Layout {
  const fixed = head.over + head.height + head.under + foot.over + foot.height + foot.under;
  const room = screen.height - bars.top - bars.bottom;
  const scale = Math.min(
    mostScale,
    screen.width / drawnWidth,
    room / (fixed + drawnPost.height * stretch.least),
  );
  const left = (screen.width - drawnWidth * scale) / 2;
  const headTop = bars.top + head.over * scale;
  const footTop = screen.height - bars.bottom - (foot.under + foot.height) * scale;
  const from = headTop + (head.height + head.under) * scale;
  const length = footTop - foot.over * scale - from;
  const taller = Math.min(
    stretch.most,
    Math.max(stretch.least, length / (drawnPost.height * scale)),
  );
  const size = scale * Math.min(1, Math.max(away.size, away.least / (faceHigh * scale)));
  const postHeight = drawnPost.height * size * taller;
  const postTop = from + Math.max(0, length - postHeight) * away.over;
  const down = (y: number) => postTop + (y - drawnPost.y) * size * taller;
  const across = (x: number) => screen.width / 2 + (x - drawnMiddle) * size;
  const eyesAt = down(eyes.y);

  const signPlace = (sign: Sign): SignPlace => {
    const { face, picture, square, direction: degrees } = drawnIn(language, sign);
    const direction = (degrees * Math.PI) / 180;
    // The post may stretch, but a sign keeps its shape round its middle.
    const middle = face.y + face.height / 2;
    const fromPivot = ({ x, y }: Point): Point => ({
      x: (x - drawnMiddle) * size,
      y: down(middle) - eyesAt + (y - middle) * size,
    });
    const upper = fromPivot(face);
    const left = seen(upper.x, direction, size);
    const right = seen(upper.x + face.width * size, direction, size);
    const large = (left.large + right.large) / 2;
    const middleOfTile = fromPivot(square);
    const tile = seen(middleOfTile.x, direction, size);
    // How far its ends are over and under its middle.
    const lean = (Math.abs(left.large - right.large) / 2) * Math.abs(upper.y);
    const at = place(
      screen.width / 2 + left.x,
      eyesAt + upper.y * large,
      right.x - left.x,
      face.height * size * large,
    );
    return {
      face: at,
      under: { ...at, y: at.y + lean, height: at.height - 2 * lean },
      pivot: { x: screen.width / 2 - at.x, y: eyesAt - at.y },
      picture: {
        ...fromPivot(picture),
        width: picture.width * size,
        height: picture.height * size,
      },
      square: middleOfTile,
      tile: {
        x: screen.width / 2 + tile.x,
        y: eyesAt + middleOfTile.y * tile.large,
        large: tile.large,
        wide: (seen(middleOfTile.x + 1, direction, size).x - tile.x) / tile.large,
      },
      direction,
      side: square.x < middleOf(face) ? 1 : -1,
    };
  };

  const button = foot.height * scale;
  const side = left + buttons.side * scale;
  const start = side + button + buttons.between * scale;
  const onItsSide = (at: Place): Place =>
    directionOf(language) === 'rtl' ? { ...at, x: screen.width - at.x - at.width } : at;
  return {
    scale,
    signScale: size,
    post: place(across(drawnPost.x), postTop, drawnPost.width * size, postHeight),
    signs: {
      book: signPlace('book'),
      signs: signPlace('signs'),
      practice: signPlace('practice'),
      exam: signPlace('exam'),
      sim: signPlace('sim'),
      drive: signPlace('drive'),
    },
    eyes: eyesAt,
    head: place(left, headTop, drawnWidth * scale, head.height * scale),
    gear: onItsSide(
      place(
        left + (drawnWidth - gear.side - gear.size) * scale,
        headTop + ((head.height - gear.size) / 2) * scale,
        gear.size * scale,
        gear.size * scale,
      ),
    ),
    gearSide: gear.side * scale,
    plan: onItsSide(place(side, footTop, button, button)),
    start: onItsSide(place(start, footTop, screen.width - side - start, button)),
  };
}
