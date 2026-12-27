// The film of an introduction on a long road in the scene: the learner's car is
// driven by the rules, and what each step is about lies on the road as a band
// of light, such as the gap that the car comes into, or has its name over it.
import { clamp, mix, RoadFilm, type FilmRoom } from '@teoriproffs/simulator';

import { partOfFilm, type Part } from '../fromAbove';

import { Band } from './band';
import type { DriveParts, Seen } from './drive';
import { Film } from './film';
import { FilmShots } from './film-shots';
import type { Label } from './labels';
import { RoadAct } from './road-drive';
import type { DriveOrders, StageProps } from './stage';

/** How far from the cars before it and behind it the band of a gap ends, in metres, and how fast it comes and goes. */
const gap = { room: 7, comes: 2.4 };
/** The words over the road stand so far ahead of the learner's car, in metres. */
const wordsAhead = 21;

/** A piece of the road that the film shows, and how much one sees of it. */
interface Light {
  readonly room: FilmRoom;
  readonly band: Band;
  shown: number;
}

export class RoadFilmAct extends RoadAct {
  private readonly lights: readonly Light[];
  private readonly shots: FilmShots;
  private lastAt = -1;

  constructor(props: StageProps, orders: DriveOrders, parts: DriveParts) {
    if (orders.film === undefined) throw new Error('A film has orders of its own.');
    super(props, orders, parts, new Film({ ...orders, film: orders.film }, parts.tell));
    this.shots = new FilmShots(this.film);
    this.lights = this.made.rooms.map((room) => ({
      room,
      band: new Band('#9af2b6', 0.55, {
        half: 1.45,
        strong: (share) => clamp(8.4 * Math.min(share, 1 - share), 0, 1),
      }),
      shown: 0,
    }));
    for (const { band } of this.lights) this.marks.add(band.object);
    this.light(0);
    this.part = this.around();
  }

  private get film(): Film {
    if (!(this.ride instanceof Film)) throw new Error('A film goes on here, and no drive.');
    return this.ride;
  }
  /** The film as it is made, with its whole drive. */
  private get made(): RoadFilm {
    const { film } = this.film;
    if (!(film instanceof RoadFilm)) throw new Error('This film is not about a long road.');
    return film;
  }

  /** The app has no controls over the scene, only its sheet. */
  override get under(): number {
    return 0;
  }

  protected override shot(at: number | undefined): Seen {
    return { ...super.shot(at), course: this.made.course };
  }

  /** The drive asks for it before the shots are there, and the film sets it once more then. */
  protected override around(): Part {
    const { at, aside = 0 } = this.now[0]!;
    const shots = this.shots as FilmShots | undefined;
    const { shows } = this.film;
    if (shows === 'driveInRing') throw new Error('This film is not about a long road.');
    return partOfFilm(shows, [at, aside], shots?.wide ?? 1);
  }

  get swing(): number {
    return this.shots.swing;
  }

  override play(seconds: number): boolean {
    const { film, props } = this;
    const goes = film.moves && !props.holds && !props.still;
    // While the film stands still, so do the lamps and the relay.
    super.play(goes ? seconds : 0);
    this.light(seconds);
    const moved = goes || film.at !== this.lastAt;
    this.lastAt = film.at;
    return moved;
  }

  /** Lays the light on the road, where the film has something to show there. */
  private light(seconds: number): void {
    const { at } = this.film;
    const { line } = this.drive.road;
    for (const light of this.lights) {
      const { room, band, shown } = light;
      const to = at >= room.from && at < room.until ? 1 : 0;
      light.shown = seconds === 0 ? to : mix(shown, to, 1 - Math.exp(-gap.comes * seconds));
      const { from, to: end } = room.at(at);
      const metres = end - from - 2 * gap.room;
      band.object.visible = light.shown > 0.02 && metres > 1;
      band.strength = light.shown;
      if (!band.object.visible) continue;
      const way = { length: line.length, at: (s: number) => line.at(s, room.aside(s)) };
      band.lay(way, from + gap.room, metres);
    }
  }

  override glance(): number {
    return this.shots.glance();
  }

  /** Who comes from behind is not what the film is about. */
  override get comes(): readonly never[] {
    return [];
  }

  override labels(): readonly Label[] {
    const { film, props, shots } = this;
    const marks = props.drive?.film?.marks;
    if (marks === undefined) return [];
    if (props.view === 'seat') return shots.nameOfLook(marks, props.still);
    const { names } = shots.now;
    if (names === undefined) return [];
    const strength = shots.strength(props.still);
    const label = { look: 'say', text: marks[names], strength } as const;
    if (names === 'slower' || names === 'faster' || names === 'joins') {
      const [who] = this.drive.about;
      return who === undefined ? [] : [{ of: who.id, ...label }];
    }
    const room = this.made.rooms.find(({ from, until }) => film.at >= from && film.at < until);
    if (room === undefined) return [];
    const { from, to } = room.at(film.at);
    const s =
      names === 'distance'
        ? (from + to) / 2
        : clamp(this.now[0]!.at + wordsAhead, from + gap.room, to - gap.room);
    const { x, y } = this.drive.road.line.at(s, room.aside(s));
    return [{ of: [x, y], ...label }];
  }
}
