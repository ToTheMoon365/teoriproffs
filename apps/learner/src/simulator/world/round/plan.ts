// The film of a round in one take (EP-024): it sees all of it from above, comes
// down to the car, flies along with it, and lets time stand still at each thing
// to look at. The way of the car and of the camera is worked out before the film
// begins, so that both can be made soft from one end to the other. Nothing here
// draws, so that a test can follow the whole film.
import type { FilmMet, FilmScene, FilmStop } from '../../../driving/film/scene';

import { Track } from './track';

/** What a camera sees: the middle on the ground, how far away it is, how steeply it looks down, and which way, in metres and radians. */
export interface Shot {
  readonly x: number;
  readonly y: number;
  readonly far: number;
  readonly down: number;
  readonly turn: number;
}
/** When what happens at a thing to look at, in seconds of the film. */
interface StopTimes {
  /** Which thing to look at it is. */
  readonly number: number;
  /** When the camera has come down to the car, and when time stands still. */
  readonly comes: number;
  readonly stands: number;
  /** When its later words come, while time stands still. */
  readonly later: readonly number[];
  /** When time goes on. In the film of one place it stands still to the end. */
  readonly goes?: number;
}
export interface Chapter {
  readonly stop?: StopTimes;
  readonly from: number;
  readonly until: number;
  /** Where one lands who goes to it: after the way there. */
  readonly lands: number;
  /** When each of its words comes, in seconds of the film. The first come with the chapter, while the car is on its way there. */
  readonly words: readonly number[];
}
export interface FilmNow {
  readonly shot: Shot;
  /** Where the car is on the track, in metres, and how fast it really went, in km/h. */
  readonly car: number;
  readonly speed: number;
  readonly chapter: number;
  /** Which of the words of the chapter one reads. */
  readonly words: number;
}

/** How often the film is worked out, in pictures a second. */
const rate = 30;
/** For how long each part of the film lasts, in seconds. */
export const lasts = {
  /** All of the round, before the camera comes down. */
  whole: 1.5,
  down: 2.9,
  /** The car comes on as fast as it did, until time slows down in so many seconds. */
  comes: 2.7,
  slows: 0.8,
  goesOn: 0.9,
  up: 3,
  home: 2.4,
  /** In the film of one place: the street from above, and the way down to the car. */
  above: 0.4,
  into: 2.5,
} as const;
/** For how long time stands still at each thing to look at, and when its later words come, in seconds after that. */
const stands: Readonly<
  Record<FilmStop['kind'], { readonly for: number; readonly words: readonly number[] }>
> = {
  couldNotStop: { for: 10.6, words: [2.7, 6.6] },
  fast: { for: 9.4, words: [3] },
  rolled: { for: 6.4, words: [2.4] },
  braked: { for: 6.6, words: [2.4] },
};
/** The camera beside a thing to look at: how far away it is, how steeply it looks down, and how far it goes round while time stands still. */
const beside = { far: 43, down: 0.5, round: 0.24, ahead: 10 };
/** The place from above, where the film of one place begins. */
const above = { far: 520, down: 1.3 };
/** While the car flies along its way: how high the camera goes for each metre of a second, and how steeply it looks down up there. */
const flight = { high: 1.25, down: 1.12, most: 2400, far: 500 };
/** For how long the camera takes to turn by a radian at the least, in seconds, so that nobody gets dizzy. */
const calmly = 1.9;
/** How far in time each part of the way of the camera is spread, in seconds. */
const spreads = { place: 0.42, far: 0.5, down: 0.6, turn: 0.75 };

export class Film {
  readonly track: Track;
  readonly chapters: readonly Chapter[];
  /** How long it is, in seconds. */
  readonly long: number;
  /** The parts of the film in which neither the car nor the camera is on its way, in seconds of the film. */
  readonly rests: readonly { readonly from: number; readonly until: number }[];
  /** When the car passes each place that they met, in seconds of the film. */
  readonly met: readonly (FilmMet & { readonly at: number })[];
  private readonly cars: Float32Array;
  private readonly speeds: Float32Array;
  private readonly shots: Readonly<Record<keyof Shot, Float32Array>>;

  /** `lens` has the tangents of half the angles that the free part of the picture has across and up. */
  constructor(scene: FilmScene, lens: { readonly across: number; readonly up: number }) {
    this.track = new Track(scene.ways);
    const made = this.film(scene, lens);
    this.chapters = made.chapters;
    this.cars = made.cars;
    this.speeds = made.speeds;
    this.shots = made.shots;
    this.long = (made.cars.length - 1) / rate;
    const stops = new Map(this.chapters.flatMap(({ stop }) => (stop ? [[stop.number, stop]] : [])));
    this.rests = [
      ...(scene.whole ? [{ from: 0, until: lasts.whole }] : []),
      ...[...stops.values()].map(({ stands: from, goes: until = this.long }) => ({ from, until })),
      ...(scene.whole ? [{ from: this.long - lasts.home, until: this.long }] : []),
    ];
    this.met = scene.met.map((one) => {
      const there = this.track.on(one.way, one.along);
      const picture = made.cars.findIndex((car) => car >= there);
      return { ...one, at: (picture < 0 ? made.cars.length : picture) / rate };
    });
  }

  at(second: number): FilmNow {
    const place = Math.min(Math.max(second, 0), this.long) * rate;
    const of = (list: Float32Array): number => between(list, place);
    const { x, y, far, down, turn } = this.shots;
    let chapter = this.chapters.findIndex(({ until }) => second < until);
    if (chapter < 0) chapter = this.chapters.length - 1;
    const words = this.chapters[chapter]!.words.filter((from) => second >= from).length;
    return {
      shot: { x: of(x), y: of(y), far: Math.exp(of(far)), down: of(down), turn: of(turn) },
      car: of(this.cars),
      speed: of(this.speeds),
      chapter,
      words: Math.max(0, words - 1),
    };
  }

  private film(
    { stops, whole: all }: FilmScene,
    lens: { readonly across: number; readonly up: number },
  ): {
    chapters: Chapter[];
    cars: Float32Array;
    speeds: Float32Array;
    shots: Record<keyof Shot, Float32Array>;
  } {
    const { track } = this;
    const cars: number[] = [];
    const speeds: number[] = [];
    const raw: Record<keyof Shot, number[]> = { x: [], y: [], far: [], down: [], turn: [] };
    const chapters: Chapter[] = [];
    const now = () => cars.length / rate;
    const add = (car: number, speed: number, shot: Shot) => {
      cars.push(car);
      speeds.push(speed);
      for (const key of ['x', 'y', 'down', 'turn'] as const) raw[key].push(shot[key]);
      raw.far.push(Math.log(shot.far));
    };
    const follow = (car: number): Shot => ({
      ...track.spot(car),
      far: beside.far,
      down: beside.down,
      turn: track.angle(car, 30),
    });

    const first = sorted(track, stops);
    const whole = wholeOf(track, lens);
    let [car, pace] = [0, 0];
    if (all) {
      for (let i = 0; i < lasts.whole * rate; i += 1) add(0, 0, whole);
      // Down to the car, which sets off on the way.
      const start = { ...follow(12), turn: near(track.angle(12, 60), whole.turn) };
      const dive = flightOf(whole, start);
      const sets = 26;
      const long = Math.max(lasts.down, Math.abs(start.turn - whole.turn) * calmly);
      const count = Math.round(long * rate);
      for (let i = 1; i <= count; i += 1) {
        const part = i / count;
        const gone = Math.max(0, (part - 0.45) / 0.55);
        car = sets * gone * gone;
        pace = (2 * sets * gone) / (0.55 * long);
        add(car, pace * 3.6, dive(eased(part)));
      }
      chapters.push({ from: 0, lands: 0, until: 0, words: [0] });
    } else {
      // Down to the place, while the car comes there as it did.
      const { there } = first[0]!;
      const comes = track.second(there) - lasts.comes;
      const way = track.angle(there, 14);
      const long = lasts.above + lasts.into;
      const land = track.at(comes);
      const dive = flightOf(
        { ...track.spot(there), ...above, turn: way },
        { ...follow(land), ...track.spot(land + beside.ahead), turn: way },
      );
      for (let i = 0; i <= long * rate; i += 1) {
        const second = comes - long + i / rate;
        car = track.at(second);
        const part = Math.max(0, (i / rate - lasts.above) / lasts.into);
        add(car, speedAt(track, second), dive(eased(part)));
      }
    }

    for (const { stop, number, there } of first) {
      const leaves = all ? now() : 0;
      closes(chapters, leaves);
      // On to a few seconds before it, and then as fast as the car really came.
      const moment = track.second(there);
      const begins = track.at(moment - lasts.comes);
      const speed = Math.max(track.at(moment - lasts.comes + 0.5) - begins, 0.4) / 0.5;
      if (begins > car + 25) {
        ({ car, pace } = this.flies(add, follow, { from: car, to: begins, pace, speed }));
      }
      const from = now();
      const comes = Math.max(car, begins);
      const second = Math.max(track.second(comes), moment - lasts.comes);
      const way = track.angle(there, 14);
      const middle = track.spot(there + beside.ahead);
      // Time slows down from its own pace until it stands still at the place.
      const own = moment - second;
      const until = own + lasts.slows / 2;
      const count = Math.round(until * rate);
      for (let i = 1; i <= count; i += 1) {
        const film = (i / count) * until;
        const slow = Math.max(0, film - (until - lasts.slows));
        const at = second + film - (slow * slow) / (2 * lasts.slows);
        car = i === count ? there : track.at(at);
        const spot = track.spot(car + beside.ahead);
        add(car, speedAt(track, at), { ...follow(car), ...spot, turn: way });
      }
      const still = now();
      const { for: long, words } = stands[stop.kind];
      const count2 = Math.round(long * rate);
      const read = speedAt(track, moment);
      for (let i = 1; i <= count2; i += 1) {
        const part = i / count2;
        add(car, read, {
          ...middle,
          far: beside.far * (1 - 0.12 * eased(part)),
          down: beside.down,
          turn: way + beside.round * eased(part),
        });
      }
      const times = { number, comes: from, stands: still, later: words.map((on) => still + on) };
      if (!all) {
        // Each of its words is a part of its own.
        const parts = [leaves, ...times.later];
        parts.forEach((begins, i) => {
          chapters.push({
            stop: times,
            from: begins,
            lands: begins,
            until: parts[i + 1] ?? now(),
            words: [begins],
          });
        });
        break;
      }
      // And then it goes on.
      const goes = now();
      const on = Math.round(lasts.goesOn * rate);
      for (let i = 1; i <= on; i += 1) {
        const film = i / rate;
        const at = moment + (film * film) / (2 * lasts.goesOn);
        car = Math.max(car, track.at(at));
        add(car, speedAt(track, at), { ...follow(car), ...track.spot(car + beside.ahead) });
      }
      pace = Math.max(track.at(moment + 1) - track.at(moment + 0.5), 0) / 0.5;
      chapters.push({
        stop: { ...times, goes },
        from: leaves,
        lands: from,
        until: 0,
        words: [leaves, from, ...times.later],
      });
    }
    if (all) this.goesHome(add, follow, { chapters, whole, car, pace, now, raw });

    const spread = (list: readonly number[], seconds: number) => softened(list, seconds * rate);
    return {
      chapters,
      cars: Float32Array.from(cars),
      speeds: Float32Array.from(speeds),
      shots: {
        x: spread(raw.x, spreads.place),
        y: spread(raw.y, spreads.place),
        far: spread(raw.far, spreads.far),
        down: spread(raw.down, spreads.down),
        turn: spread(unwound(raw.turn), spreads.turn),
      },
    };
  }

  /** Home, and up until one sees all of the round again. */
  private goesHome(
    add: (car: number, speed: number, shot: Shot) => void,
    follow: (car: number) => Shot,
    film: {
      readonly chapters: Chapter[];
      readonly whole: Shot;
      readonly car: number;
      readonly pace: number;
      readonly now: () => number;
      readonly raw: Readonly<Record<keyof Shot, readonly number[]>>;
    },
  ): void {
    const { track } = this;
    const { chapters, whole, car, pace, now, raw } = film;
    const leaves = now();
    closes(chapters, leaves);
    if (track.long > car + 25) {
      this.flies(add, follow, { from: car, to: track.long, pace, speed: 0 });
    }
    const from = now();
    const back = { ...whole, turn: near(whole.turn, raw.turn.at(-1)!) };
    const last = follow(track.long);
    const rise = flightOf({ ...last, turn: near(last.turn, back.turn) }, back);
    const long = Math.max(lasts.up, Math.abs(near(last.turn, back.turn) - back.turn) * calmly);
    const count = Math.round(long * rate);
    for (let i = 1; i <= count; i += 1) add(track.long, 0, rise(eased(i / count)));
    for (let i = 0; i < lasts.home * rate; i += 1) add(track.long, 0, back);
    chapters.push({ from: leaves, lands: from, until: now(), words: [leaves, from] });
  }

  /** The car flies along its way, faster than anybody drives, and the camera goes as high as it needs to follow. */
  private flies(
    add: (car: number, speed: number, shot: Shot) => void,
    follow: (car: number) => Shot,
    { from, to, pace, speed }: { from: number; to: number; pace: number; speed: number },
  ): { car: number; pace: number } {
    const { track } = this;
    const long = to - from;
    // On a long way the camera turns once, softly, and not with every bend of the road.
    const starts = track.angle(from, 30);
    const turns = near(track.angle(to, 30), starts) - starts;
    const isFar = long > flight.far;
    const seconds = Math.max(
      Math.min(Math.max(1.9 + long / 760, 2.4), 6.2),
      isFar ? Math.abs(turns) * calmly : 0,
    );
    const count = Math.round(seconds * rate);
    const at = (part: number): number => {
      const [two, three] = [part * part, part * part * part];
      // It takes over the pace that it comes with, and has that of the next part at its end.
      return (
        from +
        long * (three * (part * (6 * part - 15) + 10)) +
        pace * seconds * (part - two * part * (6 - part * (8 - 3 * part))) -
        speed * seconds * (three * (4 - part * (7 - 3 * part)))
      );
    };
    let car = from;
    for (let i = 1; i <= count; i += 1) {
      const part = i / count;
      const next = Math.min(Math.max(at(part), car), to);
      const flies = (next - car) * rate;
      car = next;
      const far = Math.min(Math.max(beside.far, flies * flight.high), flight.most);
      const high = Math.min(Math.max(Math.log(far / beside.far) / Math.log(12), 0), 1);
      add(car, speedAt(track, track.second(car)), {
        ...follow(car),
        far,
        down: beside.down + (flight.down - beside.down) * high,
        turn: isFar ? starts + turns * eased(part) : track.angle(car, 30 + flies * 0.9),
      });
    }
    return { car, pace: speed };
  }
}

/** Ends the last chapter where the next one begins. */
function closes(chapters: Chapter[], until: number): void {
  const last = chapters.pop();
  if (last !== undefined) chapters.push({ ...last, until });
}

/** The things to look at in the order that the car comes to them. */
function sorted(track: Track, stops: readonly FilmStop[]) {
  return stops
    .map((stop, number) => ({ stop, number, there: track.on(stop.way, stop.along) }))
    .sort((one, other) => one.there - other.there);
}

function speedAt(track: Track, second: number): number {
  return ((track.at(second + 0.25) - track.at(second - 0.25)) / 0.5) * 3.6;
}

/** All of the round from straight above, with the north up. */
function wholeOf(track: Track, lens: { readonly across: number; readonly up: number }): Shot {
  let [left, right, low, high] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let at = 0; at <= track.long; at += 10) {
    const { x, y } = track.spot(at);
    [left, right] = [Math.min(left, x), Math.max(right, x)];
    [low, high] = [Math.min(low, y), Math.max(high, y)];
  }
  const air = 0.8;
  return {
    x: (left + right) / 2,
    y: (low + high) / 2,
    far: Math.max(
      (right - left) / (2 * lens.across * air),
      (high - low) / (2 * lens.up * air),
      350,
    ),
    down: 1.55,
    turn: Math.PI / 2,
  };
}

/** The same angle, as near another one as it comes by whole turns. */
function near(angle: number, other: number): number {
  return angle - 2 * Math.PI * Math.round((angle - other) / (2 * Math.PI));
}

/** The angles of a list without the jumps from half a turn to the other. */
function unwound(angles: readonly number[]): number[] {
  let last = angles[0] ?? 0;
  return angles.map((angle) => (last = near(angle, last)));
}

const eased = (part: number): number => part * part * part * (part * (6 * part - 15) + 10);

/**
 * The way from one view to another that feels as fast all the way: it goes out,
 * over and in again (van Wijk and Nuij, Smooth and efficient zooming and
 * panning, 2003).
 */
function flightOf(from: Shot, to: Shot): (part: number) => Shot {
  const bent = 1.3;
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const away = Math.hypot(dx, dy);
  const rest = (part: number) => ({
    down: from.down + (to.down - from.down) * part,
    turn: from.turn + (to.turn - from.turn) * part,
  });
  if (away < 1) {
    const steps = Math.log(to.far / from.far);
    return (part) => ({
      x: from.x,
      y: from.y,
      far: from.far * Math.exp(steps * part),
      ...rest(part),
    });
  }
  const b = (w: number, sign: number): number =>
    (to.far ** 2 - from.far ** 2 + sign * bent ** 4 * away ** 2) / (2 * w * bent ** 2 * away);
  const r = (value: number): number => Math.log(Math.sqrt(value * value + 1) - value);
  const [begins, ends] = [r(b(from.far, 1)), r(b(to.far, -1))];
  const long = (ends - begins) / bent;
  return (part) => {
    const s = bent * part * long + begins;
    const over =
      (from.far / (bent ** 2 * away)) * (Math.cosh(begins) * Math.tanh(s) - Math.sinh(begins));
    return {
      x: from.x + over * dx,
      y: from.y + over * dy,
      far: (from.far * Math.cosh(begins)) / Math.cosh(s),
      ...rest(part),
    };
  };
}

/** Each number as the mean of those around it, those near it the most. The ends stay. */
function softened(list: readonly number[], pictures: number): Float32Array {
  const reach = Math.ceil(pictures * 2.4);
  const weights = Array.from({ length: 2 * reach + 1 }, (_, i) =>
    Math.exp(-0.5 * ((i - reach) / pictures) ** 2),
  );
  const last = list.length - 1;
  return Float32Array.from(list, (_, i) => {
    let [sum, all] = [0, 0];
    weights.forEach((weight, k) => {
      sum += weight * list[Math.min(Math.max(i + k - reach, 0), last)]!;
      all += weight;
    });
    return sum / all;
  });
}

/** The value of a list between two of its places, with a soft bend at each of them. */
function between(list: Float32Array, place: number): number {
  const last = list.length - 1;
  const i = Math.min(Math.floor(place), last);
  const part = place - i;
  const [a, b, c, d] = [
    list[Math.max(i - 1, 0)]!,
    list[i]!,
    list[Math.min(i + 1, last)]!,
    list[Math.min(i + 2, last)]!,
  ];
  return (
    b + 0.5 * part * (c - a + part * (2 * a - 5 * b + 4 * c - d + part * (3 * (b - c) + d - a)))
  );
}
