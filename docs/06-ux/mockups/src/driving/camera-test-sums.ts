// What the phone saw in the camera test, worked out from its numbers alone. It
// draws nothing and needs no camera, so that a computer can work the same
// numbers out again in another way.

/** Where the test asks one to look, each side as the driver has it. */
export const places = [
  'ahead',
  'mirror',
  'sideLeft',
  'sideRight',
  'blindLeft',
  'blindRight',
] as const;
export type Place = (typeof places)[number];
/** What tells where somebody looks: how the head is turned, or the head and the eyes in it. */
export type By = 'head' | 'eyes';

/** What each picture of the camera leaves behind. Without a face it is only the time. */
export const columns = [
  // Milliseconds since the camera opened.
  'at',
  // The head: to its own right, up and over to its own right, in degrees, and where it is before the camera, in centimetres.
  ...['yaw', 'pitch', 'roll', 'x', 'y', 'z'],
  // Each eye, from 0 to 1: away from the nose, towards it, up, down and shut.
  ...['rightOut', 'rightIn', 'rightUp', 'rightDown', 'rightShut'],
  ...['leftOut', 'leftIn', 'leftUp', 'leftDown', 'leftShut'],
  // The iris between the corners of each eye, as a share of their distance: to the head's right, and up.
  ...['irisRightAside', 'irisRightUp', 'irisLeftAside', 'irisLeftUp'],
] as const;
export type Row = readonly number[];

/** A time in which somebody was asked to look somewhere, in milliseconds. */
export interface Span {
  readonly from: number;
  readonly until: number;
}
export interface Asked extends Span {
  readonly place: Place;
  /** Whether the head was to stay still. */
  readonly still: boolean;
}
/** Where a look went: to the right and up from the road, in degrees, and how gone the face was in it, from 0 to 1. */
export interface Look {
  readonly aside: number;
  readonly up: number;
  readonly gone: number;
}

/** How far the eyes are turned when their number is 1, in degrees. gainOf corrects it for each driver. */
const eyesTurn = { aside: 45, up: 30 };
/** An eye that is shut more than this tells nothing. */
const shut = 0.45;
/** Seen from the side the eyes tell less and less: all until the first turn from the camera, and nothing from the second, in degrees. */
const seenEyes = { all: 40, none: 60 };
/** How far off a look may be from the ones that are known before it counts as far, in degrees, and what a lost face weighs. */
const spread = { aside: 8, up: 12, gone: 2.5 };
/** A look in a stream of pictures counts when it has stayed this long, and is over when the eyes have been back this long, in milliseconds. */
const stays = 150;
const back = 250;
/** The road is where one looks the most in this time, within so many degrees. */
const before = 12_000;
const onRoad = 5;
/** Nobody looks somewhere sooner than this after the voice began, in milliseconds. */
const reacts = 250;

const middle = (all: readonly number[]): number => {
  const sorted = [...all].sort((one, other) => one - other);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

interface Way {
  readonly at: number;
  readonly aside: number;
  readonly up: number;
  readonly gone: boolean;
}

/** Where the head points in each picture, and the eyes too when they count. */
export function waysOf(rows: readonly Row[], by: By, gain = 1): readonly Way[] {
  const ways: Way[] = [];
  let eyes = { aside: 0, up: 0 };
  let last = { aside: 0, up: 0 };
  for (const row of rows) {
    const [at = 0, yaw, pitch = 0] = row;
    if (yaw === undefined) {
      ways.push({ at, ...last, gone: true });
      continue;
    }
    const [rightOut = 0, rightIn = 0, rightUp = 0, rightDown = 0, rightShut = 0] = row.slice(7);
    const [leftOut = 0, leftIn = 0, leftUp = 0, leftDown = 0, leftShut = 0] = row.slice(12);
    // A blink says nothing about where the eyes look, so what they did before it holds.
    if (by === 'eyes' && Math.max(rightShut, leftShut) < shut) {
      const told = (seenEyes.none - Math.abs(yaw)) / (seenEyes.none - seenEyes.all);
      const share = Math.min(1, Math.max(0, told)) * gain;
      eyes = {
        aside: ((rightOut - rightIn + leftIn - leftOut) / 2) * eyesTurn.aside * share,
        up: ((rightUp - rightDown + leftUp - leftDown) / 2) * eyesTurn.up * share,
      };
    }
    last = { aside: yaw + eyes.aside, up: pitch + eyes.up };
    ways.push({ at, ...last, gone: false });
  }
  return ways;
}

const between = (ways: readonly Way[], { from, until }: Span): readonly Way[] =>
  ways.filter(({ at }) => at >= from && at <= until);

/** Where the road is: the way that one looked the most in the time before, because a driver mostly looks ahead. */
function roadAt(ways: readonly Way[], from: number): { aside: number; up: number } {
  const seen = between(ways, { from: from - before, until: from }).filter(({ gone }, index) => !gone && index % 4 === 0);
  let best: readonly Way[] = seen;
  let most = 0;
  for (const way of seen) {
    const near = seen.filter(({ aside, up }) => Math.hypot(aside - way.aside, up - way.up) < onRoad);
    if (near.length > most) [best, most] = [near, near.length];
  }
  return { aside: middle(best.map(({ aside }) => aside)), up: middle(best.map(({ up }) => up)) };
}

/** Each picture with the two before it and the two after it, so that one bad picture changes nothing. */
function calm(ways: readonly Way[], road: { aside: number; up: number }): readonly (Look & { at: number })[] {
  return ways.map(({ at }, index) => {
    const near = ways.slice(Math.max(0, index - 2), index + 3);
    const gone = near.filter((way) => way.gone).length / Math.max(1, near.length);
    // A head that turned away until its face was lost has turned further since.
    const further = 1 + gone * 0.5;
    return {
      at,
      aside: (middle(near.map(({ aside }) => aside)) - road.aside) * further,
      up: middle(near.map(({ up }) => up)) - road.up,
      gone,
    };
  });
}

/** A face that is gone for so long is gone, however well one saw it before and after, in milliseconds. */
const lost = 700;
/** The longest time in which the face was gone, in milliseconds. */
function goneIn(ways: readonly Way[], span: Span): number {
  let longest = 0;
  let since: number | undefined;
  for (const { at, gone } of between(ways, span)) {
    if (!gone) since = undefined;
    else longest = Math.max(longest, at - (since ??= at));
  }
  return longest;
}

/** The farthest that somebody looked from the road in a time. What is left of the look before it does not count. */
export function lookIn(ways: readonly Way[], span: Span): Look {
  const looks = calm(between(ways, span), roadAt(ways, span.from));
  const first = looks.findIndex(({ at, aside, up }) => at > span.from + reacts && Math.hypot(aside, up) < onRoad * 2);
  const { aside, up } = looks.slice(Math.max(0, first)).reduce<Pick<Look, 'aside' | 'up'>>(
    (far, look) => (Math.hypot(look.aside, look.up) > Math.hypot(far.aside, far.up) ? look : far),
    { aside: 0, up: 0 },
  );
  return { aside, up, gone: Math.min(1, goneIn(ways, span) / lost) };
}

/**
 * How much farther the eyes of this driver turn than their number says. The gaze
 * to a mirror is the same with the head and without it, so what the head does
 * less the eyes do more.
 */
export function gainOf(rows: readonly Row[], asked: readonly Asked[]): number {
  const [head, both] = [waysOf(rows, 'head'), waysOf(rows, 'eyes')];
  // The line through nought that fits the places best.
  let [less, more] = [0, 0];
  for (const place of places) {
    const mean = (still: boolean) => {
      const looks = asked.filter((one) => one.place === place && one.still === still);
      const sum = looks.map((one) => [lookIn(head, one).aside, lookIn(both, one).aside] as const);
      const turned = sum.reduce((all, [one]) => all + one, 0) / looks.length;
      return { turned, eyes: sum.reduce((all, [, one]) => all + one, 0) / looks.length - turned };
    };
    const [free, still] = [mean(false), mean(true)];
    const eyes = still.eyes - free.eyes;
    if (place === 'ahead' || !Number.isFinite(eyes)) continue;
    less += (free.turned - still.turned) * eyes;
    more += eyes * eyes;
  }
  return more === 0 ? 1 : Math.min(2.5, Math.max(0.3, less / more));
}

/** How the looks at each place are, as the middle of the ones that were asked for. */
export type Known = Readonly<Partial<Record<Place, Look>>>;
export function knownFrom(ways: readonly Way[], asked: readonly Asked[]): Known {
  const known: Partial<Record<Place, Look>> = { ahead: { aside: 0, up: 0, gone: 0 } };
  for (const place of places) {
    const looks = asked.filter((one) => one.place === place).map((one) => lookIn(ways, one));
    if (place === 'ahead' || looks.length === 0) continue;
    const mean = (key: keyof Look) => looks.reduce((sum, look) => sum + look[key], 0) / looks.length;
    known[place] = { aside: mean('aside'), up: mean('up'), gone: mean('gone') };
  }
  return known;
}

/** Which of the known places a look is nearest to. */
export function placeOf(look: Look, known: Known): Place {
  let best: { place: Place; far: number } = { place: 'ahead', far: Infinity };
  for (const place of places) {
    const one = known[place];
    if (one === undefined) continue;
    const far = Math.hypot(
      (look.aside - one.aside) / spread.aside,
      (look.up - one.up) / spread.up,
      (look.gone - one.gone) * spread.gone,
    );
    if (far < best.far) best = { place, far };
  }
  return best.place;
}

/** Whoever turns the head so far from the road, in degrees, or whose face is gone so long, in milliseconds, looks over a shoulder. */
const shoulder = { turned: 50, gone: 900 };
/**
 * Whether somebody looked over a shoulder, by one simple rule that learns
 * nothing about the driver: the head, or a face that is gone.
 */
export function isOverShoulder(rows: readonly Row[], span: Span): boolean {
  const ways = between(waysOf(rows, 'head'), { from: span.from - before, until: span.until });
  return Math.abs(lookIn(ways, span).aside) > shoulder.turned || goneIn(ways, span) > shoulder.gone;
}

/** How often each place was seen when each was asked for. */
export type Table = Readonly<Record<Place, Readonly<Record<Place, number>>>>;
export function tableOf(ways: readonly Way[], asked: readonly Asked[], known: Known): Table {
  const none = (): Record<Place, number> =>
    ({ ahead: 0, mirror: 0, sideLeft: 0, sideRight: 0, blindLeft: 0, blindRight: 0 });
  const table: Record<Place, Record<Place, number>> = {
    ahead: none(), mirror: none(), sideLeft: none(), sideRight: none(), blindLeft: none(), blindRight: none(),
  };
  for (const one of asked) table[one.place][placeOf(lookIn(ways, one), known)] += 1;
  return table;
}

/** The looks that the phone believes in while somebody only looks at the road, with the second in which each begins. */
export function looksIn(ways: readonly Way[], span: Span, known: Known): readonly { readonly place: Place; readonly at: number }[] {
  const near = between(ways, { from: span.from - before, until: span.until });
  const all = between(near, { from: span.from - 200, until: span.until });
  const looks: { place: Place; at: number }[] = [];
  let next: { place: Place; since: number } = { place: 'ahead', since: span.from };
  let now: Place = 'ahead';
  let road = roadAt(near, span.from);
  let found = span.from;
  for (let index = 2; index < all.length - 2; index += 1) {
    const { at } = all[index] ?? { at: 0 };
    if (at < span.from) continue;
    if (at - found > 500) [road, found] = [roadAt(near, at), at];
    const [, , look] = calm(all.slice(index - 2, index + 3), road);
    if (look === undefined) continue;
    const place = placeOf(look, known);
    if (place !== next.place) next = { place, since: at };
    const long = at - next.since;
    if (next.place === now || long < (next.place === 'ahead' ? back : stays)) continue;
    now = next.place;
    if (now !== 'ahead') looks.push({ place: now, at: (next.since - span.from) / 1000 });
  }
  return looks;
}
