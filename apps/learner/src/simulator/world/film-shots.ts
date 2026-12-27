// What the picture of an introduction shows in each of its steps, whatever the
// place is: how far the camera has come, what the eyes go to, and the names of
// that. The camera is always on its way, softly, so that the film is one take
// from its beginning to its end (SWR-APP-471).
import { learner, mix, smooth } from '@teoriproffs/simulator';

import {
  backFrom,
  isInCar,
  longerIn,
  restsAt,
  shotOf,
  type EyesOn,
  type InCar,
  type Shot,
} from '../introduction';

import type { Film } from './film';
import type { Label } from './labels';

/**
 * How far the head turns to what the eyes go to, to the left side and to the
 * right one and in radians, and where its name stands in the car or beside it,
 * on the left side: ahead, to the left and up, in metres.
 */
const turns: Readonly<
  Record<
    EyesOn,
    {
      readonly left: number;
      readonly right: number;
      readonly beside?: readonly [ahead: number, left: number, high: number];
    }
  >
> = {
  mirror: { left: 0, right: 0 },
  side: { left: 0.72, right: 0.98, beside: [0.86, 1.02, 1.2] },
  blind: { left: 2.3, right: 2.25, beside: [-3.4, 3.8, 1.1] },
  ring: { left: 0.62, right: 0.62 },
  // To one of the sides, whichever side of the car the step is about.
  toLeft: { left: 0.82, right: -0.82 },
  toRight: { left: -0.82, right: 0.82 },
};
/** The turn of the head to something, to the left above zero. */
export const turnTo = (at: EyesOn, side: 'left' | 'right'): number =>
  side === 'right' ? -turns[at].right : turns[at].left;

/** The name of a part of the car that the eyes go to, where it is. The mirror hangs over the road. */
export function nameOf(
  at: InCar,
  side: 'left' | 'right',
  { text, strength }: Pick<Label, 'text' | 'strength'>,
): Label {
  const { beside } = turns[at];
  if (beside === undefined) return { of: learner, look: 'mirror', text, strength };
  const [ahead, left, high] = beside;
  const place = [ahead, side === 'right' ? -left : left, high] as const;
  return { of: learner, look: 'say', text, strength, beside: place };
}

/** How long after the eyes have set off the name of what they go to comes, and how long it takes to come and to go, in seconds. In the mirror one is only when the camera is in the car. */
const named = { after: 0.9, inMirror: 1.8, fades: 0.35 };

/** How much one sees of something between two times, when it comes and goes softly. */
const seenFrom = (from: number, until: number, now: number): number =>
  smooth(from, from + named.fades, now) * (1 - smooth(until - named.fades, until, now));

/** What the eyes go to, and from when until when, in seconds of the step. */
interface Look {
  readonly at: EyesOn;
  readonly from: number;
  readonly until: number;
}

export class FilmShots {
  readonly film: Film;
  private readonly shots: readonly Shot[];

  constructor(film: Film) {
    this.film = film;
    this.shots = film.film.steps.map(({ id }) => shotOf(film.shows, id));
  }

  /** How the scene shows the step that goes on now. */
  get now(): Shot {
    return this.shots[this.film.step]!;
  }

  /** Where something has come that goes on softly through the film. Each shot says where it is at the end of its step, or leaves it as it was. */
  private goesOn(what: 'wide' | 'swing', first: number): number {
    const { film, shots } = this;
    const { step, into, lasts } = film;
    const endOf = (index: number): number =>
      index < 0 ? first : (shots[index]?.[what] ?? endOf(index - 1));
    return mix(endOf(step - 1), endOf(step), smooth(0, 1, into / lasts[step]!));
  }

  /** How much is left of the wide picture from above with which the film begins, from 1 to 0. */
  get wide(): number {
    return this.goesOn('wide', 1);
  }
  /** How far the camera behind the car has gone round it, to its left side and in radians. */
  get swing(): number {
    return this.goesOn('swing', 0);
  }

  /** What the eyes go to now, or undefined when they are on the road. The last of it they leave in time to be back there. */
  private get look(): Look | undefined {
    const { step, into, lasts } = this.film;
    const { eyes = [] } = this.now;
    const last = eyes.at(-1);
    if (last === undefined) return undefined;
    const ends = lasts[step]! - backFrom[last];
    let from = longerIn(this.shots[step - 1]);
    if (into < from) return undefined;
    for (const [index, at] of eyes.entries()) {
      const until = index === eyes.length - 1 ? ends : from + restsAt[at];
      if (into < until) return { at, from, until };
      from = until;
    }
    return undefined;
  }

  /** What the eyes go to now, if they are not on the road. */
  get eyes(): EyesOn | undefined {
    return this.look?.at;
  }

  /** How far the head is turned to the left, in radians. */
  glance(): number {
    const { look, now } = this;
    return look === undefined ? 0 : turnTo(look.at, now.side ?? 'left');
  }

  /** How much one sees of a name that belongs to the whole step. */
  strength(still: boolean): number {
    const { step, into, lasts } = this.film;
    return still ? 1 : seenFrom(0.3, lasts[step]!, into);
  }

  /** The name of what the eyes go to, beside it. */
  nameOfLook(still: boolean): readonly Label[] {
    const { film, look, now } = this;
    if (look === undefined || !isInCar(look.at)) return [];
    const { at, from, until } = look;
    const comes = from + (at === 'mirror' ? named.inMirror : named.after);
    const strength = still ? 1 : seenFrom(comes, until + named.fades / 2, film.into);
    return [nameOf(at, now.side ?? 'left', { text: film.marks[at], strength })];
  }
}
