// The film of an introduction on a long road in the scene: the learner's car is
// driven by the rules, the gap that it comes into lies on the road as a band of
// light, and the picture shows what each step is about. The camera is always on
// its way, softly, so that the film is one take from its beginning to its end
// (SWR-APP-471).
import { clamp, learner, mix, smooth, type IntroductionStep } from '@teoriproffs/simulator';

import { partOfFilm, type Part } from '../fromAbove';
import { shotsOf, type Shot } from '../introduction';

import { Band } from './band';
import type { DriveParts, Seen } from './drive';
import { Film, type FilmOrders } from './film';
import type { Label } from './labels';
import { RoadAct } from './road-drive';
import type { DriveOrders, StageProps } from './stage';

/** What the eyes go to before the car comes over to another lane. */
interface Look {
  readonly at: keyof FilmOrders['marks'];
  /** From when, in seconds of the step, and how far the head turns to the left side and to the right one, in radians. */
  readonly from: number;
  readonly left: number;
  readonly right: number;
  /** Where its name stands in the car or beside it, on the left side: ahead, to the left and up, in metres. */
  readonly beside?: readonly [ahead: number, left: number, high: number];
}

/**
 * The eyes are in the mirror first, then in the one on the side, and then where
 * no mirror reaches (SWR-APP-465). So long before the end they set off back to
 * the road, in seconds.
 */
const looks: readonly Look[] = [
  { at: 'mirror', from: 0, left: 0, right: 0 },
  { at: 'side', from: 3.4, left: 0.72, right: 0.98, beside: [0.86, 1.02, 1.2] },
  { at: 'blind', from: 6.1, left: 1.22, right: 1.42, beside: [1.9, 5.6, 1.5] },
];
const backAgain = 1.9;
/** How long after the eyes have set off the name of what they go to comes, and how long it takes to come and to go, in seconds. In the mirror one is only when the camera is in the car. */
const named = { after: 0.9, inMirror: 1.8, fades: 0.35 };
/** How far from the cars before it and behind it the band of the gap ends, in metres, and how fast it comes and goes. */
const gap = { room: 7, comes: 2.4 };
/** The words over the gap stand so far ahead of the learner's car, in metres. */
const wordsAhead = 21;

/** How much one sees of something between two times, when it comes and goes softly. */
const seenFrom = (from: number, until: number, now: number): number =>
  smooth(from, from + named.fades, now) * (1 - smooth(until - named.fades, until, now));

/** Where something has come in a share of a step that goes on softly through the film. Each shot says where it is at the end of its step, or leaves it as it was. */
function goesOn(
  shots: readonly Shot[],
  what: 'wide' | 'swing',
  first: number,
  [step, share]: readonly [step: number, share: number],
): number {
  const endOf = (index: number): number =>
    index < 0 ? first : (shots[index]?.[what] ?? endOf(index - 1));
  return mix(endOf(step - 1), endOf(step), smooth(0, 1, share));
}

export class RoadFilmAct extends RoadAct {
  private readonly gap = new Band('#9af2b6', 0.55, {
    half: 1.45,
    strong: (share) => smooth(0, 0.12, share) * smooth(1, 0.88, share),
  });
  private shown = 0;
  private lastAt = -1;

  constructor(props: StageProps, orders: DriveOrders, parts: DriveParts) {
    if (orders.film === undefined) throw new Error('A film has orders of its own.');
    super(props, orders, parts, new Film({ ...orders, film: orders.film }, parts.tell));
    this.marks.add(this.gap.object);
    this.layGap(0);
  }

  private get film(): Film {
    if (!(this.ride instanceof Film)) throw new Error('A film goes on here, and no drive.');
    return this.ride;
  }
  private get step(): IntroductionStep {
    return this.film.film.steps[this.film.step]!.id;
  }
  /** How the scene shows each step. */
  private get shots(): readonly Shot[] {
    const { film, shows } = this.film;
    return film.steps.map(({ id }) => shotsOf[shows][id]);
  }

  /** The app has no controls over the scene, only its sheet. */
  override get under(): number {
    return 0;
  }

  protected override shot(at: number | undefined): Seen {
    return { ...super.shot(at), course: this.film.film.course };
  }

  /** Which step shows, and how much of it has gone. */
  private get where(): readonly [step: number, share: number] {
    const { step, into, lasts } = this.film;
    return [step, into / lasts[step]!];
  }

  protected override around(): Part {
    const { at, aside = 0 } = this.now[0]!;
    const wide = goesOn(this.shots, 'wide', 1, this.where);
    return partOfFilm(this.drive.road, [at, aside], wide);
  }

  get swing(): number {
    return goesOn(this.shots, 'swing', 0, this.where);
  }

  override play(seconds: number): boolean {
    const { film, props } = this;
    const goes = film.moves && !props.holds && !props.still;
    // While the film stands still, so do the lamps and the relay.
    super.play(goes ? seconds : 0);
    this.layGap(seconds);
    const moved = goes || film.at !== this.lastAt;
    this.lastAt = film.at;
    return moved;
  }

  /** Lays the gap on the road until the car is in it. */
  private layGap(seconds: number): void {
    const { film, gap: band, shown } = this;
    const [you] = this.now;
    const inIt = Math.abs(you!.aside ?? 0) < 1.2;
    const to = inIt ? 0 : 1;
    this.shown = seconds === 0 ? to : mix(shown, to, 1 - Math.exp(-gap.comes * seconds));
    band.object.visible = this.shown > 0.02;
    band.strength = this.shown;
    if (!band.object.visible) return;
    const { from, to: end } = film.film.gapAt(film.at);
    const { line } = this.drive.road;
    band.lay(
      { length: line.length, at: (s) => line.at(s, 0) },
      from + gap.room,
      end - from - 2 * gap.room,
    );
  }

  /** What the eyes go to now, and when they leave it, or undefined when they are on the road. */
  private get look(): { readonly to: Look; readonly until: number } | undefined {
    const { into, lasts, step } = this.film;
    const ends = lasts[step]! - backAgain;
    if (this.shots[step]!.over === undefined || into > ends) return undefined;
    const index = looks.filter(({ from }) => into >= from).length - 1;
    return { to: looks[index]!, until: looks[index + 1]?.from ?? ends };
  }

  override glance(): number {
    const { over } = this.shots[this.film.step]!;
    const { to } = this.look ?? {};
    if (over === undefined || to === undefined) return 0;
    return over === 'left' ? to.left : -to.right;
  }

  /** Who comes from behind is not what the film is about. */
  override get comes(): readonly never[] {
    return [];
  }

  override labels(): readonly Label[] {
    const { film, props } = this;
    const marks = props.drive?.film?.marks;
    if (marks === undefined) return [];
    if (props.view === 'seat') return this.nameOfLook(marks);
    if (this.step !== 'look') return [];
    const { from, to } = film.film.gapAt(film.at);
    const s = clamp(this.now[0]!.at + wordsAhead, from + gap.room, to - gap.room);
    const { x, y } = this.drive.road.line.at(s, 0);
    const strength = props.still ? 1 : seenFrom(0.3, film.lasts[film.step]!, film.into);
    return [{ of: [x, y], look: 'say', text: marks.gap, strength }];
  }

  /** The name of what the eyes go to, beside it. */
  private nameOfLook(marks: FilmOrders['marks']): readonly Label[] {
    const { film, look, props } = this;
    if (look === undefined) return [];
    const { at, from, beside } = look.to;
    const comes = from + (beside === undefined ? named.inMirror : named.after);
    const strength = props.still ? 1 : seenFrom(comes, look.until + named.fades / 2, film.into);
    const text = marks[at];
    if (beside === undefined) return [{ of: learner, look: 'mirror', text, strength }];
    const side = this.shots[film.step]!.over === 'left' ? 1 : -1;
    const [ahead, left, high] = beside;
    return [{ of: learner, look: 'say', text, strength, beside: [ahead, left * side, high] }];
  }
}
