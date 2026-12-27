// The film of the introduction to roundabouts in the scene: the learner's car
// is driven by the rules, and the eyes go to those who are in the ring.
import type { Track } from '@teoriproffs/simulator';

import { partOfRingFilm, type Part } from '../fromAbove';

import { RingAct, type DriveParts } from './drive';
import { Film } from './film';
import { FilmShots } from './film-shots';
import type { Label } from './labels';
import type { DriveOrders, StageProps } from './stage';

export class RingFilmAct extends RingAct {
  private readonly shots: FilmShots;
  private lastAt = -1;

  constructor(props: StageProps, orders: DriveOrders, parts: DriveParts) {
    if (orders.film === undefined) throw new Error('A film has orders of its own.');
    super(props, orders, parts, new Film({ ...orders, film: orders.film }, parts.tell));
    this.shots = new FilmShots(this.film);
    this.part = this.around();
  }

  private get film(): Film {
    if (!(this.ride instanceof Film)) throw new Error('A film goes on here, and no drive.');
    return this.ride;
  }

  /** The way that the car takes at this moment of the film. */
  override get way(): Track {
    return this.course;
  }

  /** The app has no controls over the scene, only its sheet. */
  override get under(): number {
    return 0;
  }

  /** The drive asks for it before the shots are there, and the film sets it once more then. */
  protected override around(): Part {
    const { at, speed } = this.now[0]!;
    const shots = this.shots as FilmShots | undefined;
    return partOfRingFilm(this.course, at, speed, shots?.wide ?? 1);
  }

  get swing(): number {
    return this.shots.swing;
  }

  override play(seconds: number): boolean {
    const { film, props } = this;
    const goes = film.moves && !props.holds && !props.still;
    super.play(goes ? seconds : 0);
    const moved = goes || film.at !== this.lastAt;
    this.lastAt = film.at;
    return moved;
  }

  /** The film turns the head (glance), and nobody else does. */
  protected override looksAt(): undefined {
    return undefined;
  }

  glance(): number {
    return this.shots.glance();
  }

  override labels(): readonly Label[] {
    const { props, shots } = this;
    const marks = props.drive?.film?.marks;
    if (marks === undefined || props.view !== 'seat') return [];
    return shots.nameOfLook(marks, props.still);
  }
}
