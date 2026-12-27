// The film of an introduction on a long road in the scene: the learner's car is
// driven by the rules, the gap that it comes into lies on the road as a band of
// light, and the picture shows what each step is about.
import { clamp, mix, smooth, type IntroductionStep } from '@teoriproffs/simulator';

import { partOfFilm, type Part } from '../fromAbove';

import { Band } from './band';
import type { DriveParts, Seen } from './drive';
import { Film } from './film';
import type { Label } from './labels';
import { RoadAct } from './road-drive';
import type { DriveOrders, StageProps } from './stage';

/** At first one sees the slip road and the motorway beside it, and with the second step the picture comes to the car, in so many seconds. */
const comesNear = 2;
/** Where the head turns in the step over the shoulder, and from when, in seconds: the eyes are in the mirror first, then in the one on the side, and then where no mirror reaches. So long before the end they are on the road again. */
const looks = [
  { from: 2.7, turns: 0.72 },
  { from: 4.3, turns: 1.22 },
];
const backAgain = 0.9;
/** How far from the cars before it and behind it the band of the gap ends, in metres, and how fast it comes and goes. */
const gap = { room: 7, comes: 2.4 };
/** The words over the gap stand so far ahead of the learner's car, in metres. */
const wordsAhead = 21;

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

  /** The app has no controls over the scene, only its sheet. */
  override get under(): number {
    return 0;
  }

  protected override shot(at: number | undefined): Seen {
    return { ...super.shot(at), course: this.film.film.course };
  }

  protected override around(): Part {
    const { at, aside = 0 } = this.now[0]!;
    const { film } = this;
    const [, next = 0] = film.starts;
    const wide =
      1 - smooth(next - 0.3, next - 0.3 + comesNear, film.starts[film.step]! + film.into);
    return partOfFilm(this.drive.road, [at, aside], wide);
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

  override glance(): number {
    const { film, step } = this;
    if (step !== 'shoulder') return 0;
    const { into, lasts } = film;
    if (into > lasts[film.step]! - backAgain) return 0;
    return looks.filter(({ from }) => into > from).at(-1)?.turns ?? 0;
  }

  /** Who comes from behind is not what the film is about. */
  override get comes(): readonly never[] {
    return [];
  }

  override labels(): readonly Label[] {
    const { step, film, props } = this;
    if (props.drive?.film === undefined || props.view === 'seat' || step !== 'look') return [];
    const [you] = this.now;
    const { from, to } = film.film.gapAt(film.at);
    const s = clamp(you!.at + wordsAhead, from + gap.room, to - gap.room);
    const { x, y } = this.drive.road.line.at(s, 0);
    return [{ of: [x, y], look: 'say', text: props.drive.film.gap }];
  }
}
