// The film of an introduction on a long road in the scene: the learner's car is
// driven by the rules, and what each step is about lies on the road as a band
// of light, such as the gap that the car comes into, or has its name over it.
import { clamp, mix, RoadFilm, type FilmRoom } from '@teoriproffs/simulator';

import { partOfFilm, type Part } from '../fromAbove';

import { Band } from './band';
import type { DriveParts, Seen } from './drive';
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

  constructor(props: StageProps, orders: DriveOrders, parts: DriveParts) {
    super(props, orders, parts);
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
  }

  /** The film as it is made, with its whole drive. */
  private get made(): RoadFilm {
    const made = this.shots?.film.film;
    if (!(made instanceof RoadFilm)) throw new Error('This film is not about a long road.');
    return made;
  }

  protected override shot(at: number | undefined): Seen {
    return { ...super.shot(at), course: this.made.course };
  }

  protected override around(): Part {
    const { at, aside = 0 } = this.now[0]!;
    return partOfFilm(this.made.introduction, [at, aside], this.shots!.wide);
  }

  override play(seconds: number): boolean {
    const moved = super.play(seconds);
    this.light(seconds);
    return moved;
  }

  /** Lays the light on the road, where the film has something to show there. */
  private light(seconds: number): void {
    const { at } = this.shots!.film;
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

  /** Who comes from behind is not what the film is about. */
  override get comes(): readonly never[] {
    return [];
  }

  protected override names(): readonly Label[] {
    const shots = this.shots!;
    const { film, now } = shots;
    const { names } = now;
    if (names === undefined || names === 'sign') return [];
    const strength = shots.strength(this.props.still);
    const label = { look: 'say', text: film.marks[names], strength } as const;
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
