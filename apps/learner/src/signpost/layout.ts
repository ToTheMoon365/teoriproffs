// Where everything stands on the Home with the signpost (WP-258): six direction
// signs on one post, one for each part of the app, the greeting over them and
// what to do today under them. The pictures and their numbers come from the
// sketch, which is drawn for a phone of 393 by 852 dp. On another phone the
// signs keep their shape and grow with its width, and the post stretches a
// little, so that the signs share the room between the greeting and the foot.
import type { Part } from '../home/parts';

/** A place on the screen, in dp from its upper left corner. */
export interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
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

/** A sign as the sketch has it: its picture with the shadow of its edge, its face, and the middle of its coloured square. */
interface Drawn {
  picture: Place;
  face: Place;
  square: { x: number; y: number };
}

const place = (x: number, y: number, width: number, height: number): Place => ({
  x,
  y,
  width,
  height,
});

const drawn: Readonly<Record<Sign, Drawn>> = {
  book: {
    picture: place(27, 113, 353, 90),
    face: place(28.28, 122.78, 350.06, 68.51),
    square: { x: 68.03, y: 150.56 },
  },
  signs: {
    picture: place(13, 218, 353, 86),
    face: place(14.66, 226.06, 350.06, 68.51),
    square: { x: 324.97, y: 255.24 },
  },
  practice: {
    picture: place(27, 324, 353, 80),
    face: place(28.26, 329.31, 350.65, 68.52),
    square: { x: 67.83, y: 360.63 },
  },
  exam: {
    picture: place(13, 428, 353, 78),
    face: place(14.66, 432.61, 350.06, 68.51),
    square: { x: 324.97, y: 464.61 },
  },
  sim: {
    picture: place(27, 533, 353, 73),
    face: place(28.26, 535.87, 350.65, 68.52),
    square: { x: 67.83, y: 569.46 },
  },
  drive: {
    picture: place(13, 638, 353, 72),
    face: place(14.09, 639.16, 350.65, 68.52),
    square: { x: 325.17, y: 673.87 },
  },
};

/** The post, whose picture goes out in the ground at its lower end. */
const drawnPost = place(184, 101, 25, 647);
/** The width of the phone of the sketch, and the middle of the post on it. */
const drawnWidth = 393;
const drawnMiddle = 196.5;

/** From the phone's upper bar down to the post, and from the post down to its lower bar, in dp of the sketch. */
const head = { over: 6, height: 48, under: 10 } as const;
const foot = { over: 2, height: 58, under: 18 } as const;
/**
 * The signpost stands a step away from the learner, so that Home is calm to
 * meet: this large against the sketch, with this share of the room that it
 * leaves over it. On a small phone it comes closer, so that a finger still
 * finds a sign of the least height, in dp.
 */
const away = { size: 0.78, over: 0.46, least: 46 } as const;
/** How little and how much the post may stretch. A phone that is lower still has smaller signs. */
const stretch = { least: 0.92, most: 1.14 } as const;
/** The most that the signs grow, as on a tablet. */
const mostScale = 1.6;

/** The round button of the plan, the button of the next step, and the room at their sides and between them. */
const buttons = { side: 20, between: 14 } as const;

/** Where a sign stands: its face takes the touch, and its picture and its square stand from the upper left corner of the face. */
export interface SignPlace {
  face: Place;
  picture: Place;
  square: { x: number; y: number };
  /** The middle of the post, which the sign turns round, from the left edge of its face. */
  post: number;
  /** The way that it points: 1 to the right and -1 to the left. */
  side: 1 | -1;
}

interface Layout {
  /** The size of everything against the sketch, and that of the signs and their post. */
  scale: number;
  signScale: number;
  post: Place;
  signs: Readonly<Record<Sign, SignPlace>>;
  /** The row of the greeting and the settings. */
  head: Place;
  plan: Place;
  start: Place;
}

/** Where everything stands on a screen, between the bars of the phone. */
export function layoutOf(
  screen: { width: number; height: number },
  bars: { top: number; bottom: number },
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
  const size =
    scale * Math.min(1, Math.max(away.size, away.least / (drawn.book.face.height * scale)));
  const postHeight = drawnPost.height * size * taller;
  const postTop = from + Math.max(0, length - postHeight) * away.over;
  const down = (y: number) => postTop + (y - drawnPost.y) * size * taller;
  const across = (x: number) => screen.width / 2 + (x - drawnMiddle) * size;

  const signPlace = (sign: Sign): SignPlace => {
    const { face, picture, square } = drawn[sign];
    const middle = down(face.y + face.height / 2);
    return {
      face: place(
        across(face.x),
        middle - (face.height * size) / 2,
        face.width * size,
        face.height * size,
      ),
      picture: place(
        (picture.x - face.x) * size,
        (picture.y - face.y) * size,
        picture.width * size,
        picture.height * size,
      ),
      square: { x: (square.x - face.x) * size, y: (square.y - face.y) * size },
      post: (drawnMiddle - face.x) * size,
      side: square.x < drawnMiddle ? 1 : -1,
    };
  };

  const button = foot.height * scale;
  const side = left + buttons.side * scale;
  const start = side + button + buttons.between * scale;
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
    head: place(left, headTop, drawnWidth * scale, head.height * scale),
    plan: place(side, footTop, button, button),
    start: place(start, footTop, screen.width - side - start, button),
  };
}
