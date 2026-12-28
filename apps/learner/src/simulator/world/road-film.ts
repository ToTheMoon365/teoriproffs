// The film of an introduction on a long road in the scene: the learner's car is
// driven by the rules, and what each step is about lies on the road as a band
// of light, such as the gap that the car comes into, or has its name over it.
import {
  clamp,
  mix,
  RoadFilm,
  smooth,
  type FilmRoom,
  type RoadIntroduction,
} from '@teoriproffs/simulator';

import { partOfFilm, type Part } from '../fromAbove';
import type { NamedSign } from '../introduction';

import { Band } from './band';
import type { DriveParts, Seen } from './drive';
import type { Label } from './labels';
import { RoadAct } from './road-drive';
import type { DriveOrders, StageProps } from './stage';
import type { Ahead } from './upper-edge';

/** How far from the cars before it and behind it the band of a gap ends, in metres, and how fast it comes and goes. */
const gap = { room: 7, comes: 2.4 };
/** The words over the road stand so far ahead of the learner's car, in metres. They fade away when the car comes this near, unless they are that far beside it. */
const wordsAhead = 21;
const fades = { from: 13, gone: 6 };
/** The sign that a film begins with. Its name stands so high over the ground, over all of the sign, in metres. */
const signs: Readonly<Partial<Record<RoadIntroduction, NamedSign>>> = {
  slowForBend: 'A1',
  intoVillage: 'E5',
  stopForTrain: 'A35',
  lookForTrain: 'A36',
  brakeForDeer: 'A19',
  leaveMotorway: 'F4',
};
const overSign = { most: 3.1, F4: 5 };
/** That of a deer stands so high over it, as long as it is so near the middle of the road or on its way there, in metres. */
const overDeer = 2.8;
const isNearRoad = 13;
/** Names that stand over whom the drive is about, or over the first of them. */
const ofThem: readonly unknown[] = ['slower', 'faster', 'passes', 'joins', 'turns', 'queue'];
/** That of who comes towards fades away while they come beside the learner's car, between so many metres ahead. */
const comesBeside = [2, 9] as const;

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
    const { made } = this;
    const seen = super.shot(at);
    const [, ...others] = seen.moments;
    return {
      ...seen,
      moments: [made.youAt(at ?? made.drive.seconds), ...others],
      course: made.course,
    };
  }

  protected override around(): Part {
    return partOfFilm(this.made.introduction, this.place(), this.shots!.wide, this.lean());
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

  /** Whoever has a name in the scene is not told of at the edge of the picture too. */
  override get farAhead(): readonly Ahead[] {
    return this.shots!.now.names === 'first' ? [] : super.farAhead;
  }

  /** Who comes from behind is not what the film is about. */
  override get comes(): readonly never[] {
    return [];
  }

  protected override names(): readonly Label[] {
    const shots = this.shots!;
    const { film, now } = shots;
    const { names } = now;
    if (names === undefined) return [];
    const strength = shots.strength(this.props.still);
    if (names === 'sign') return this.nameOfSign(strength);
    const label = { look: 'say', text: film.marks[names], strength } as const;
    if (names === 'deer') {
      const { animals = [] } = this.beside;
      const runs = animals.filter(({ speed, d }) => speed > 0 && Math.abs(d) < isNearRoad);
      return runs.map(({ s, d }) => {
        const { x, y } = this.drive.road.line.at(s, d);
        return { of: [x, y, overDeer], ...label };
      });
    }
    if (names === 'first') {
      const { drive, now } = this;
      return drive.about.map((who) => {
        const index = drive.movers.indexOf(who);
        const ahead = this.along(index, now[index]!.at) - now[0]!.at;
        return { of: who.id, ...label, strength: strength * smooth(...comesBeside, ahead) };
      });
    }
    if (ofThem.includes(names)) {
      const [who] = this.drive.about;
      return who === undefined ? [] : [{ of: who.id, ...label }];
    }
    const room = this.made.rooms.find(({ from, until }) => film.at >= from && film.at < until);
    if (room === undefined) return [];
    const { from, to } = room.at(film.at);
    const { at, aside = 0 } = this.now[0]!;
    const isBetween = names === 'distance';
    const s = isBetween ? (from + to) / 2 : clamp(at + wordsAhead, from + gap.room, to - gap.room);
    const away = Math.max(s - at, Math.abs(room.aside(s) - aside));
    const seen = isBetween ? 1 : smooth(fades.gone, fades.from, away);
    if (seen === 0) return [];
    const { x, y } = this.drive.road.line.at(s, room.aside(s));
    return [{ of: [x, y], ...label, strength: strength * seen }];
  }

  /** The name of the sign ahead, until the car is past it. */
  private nameOfSign(strength: number): readonly Label[] {
    const { road } = this.drive;
    const { at } = this.now[0]!;
    const sign = signs[this.made.introduction];
    const post = road.posts.find(({ code, s }) => code === sign && s > at);
    if (sign === undefined || post === undefined) return [];
    const { x, y } = road.line.at(post.s, post.d);
    const text = this.shots!.film.marks[sign];
    const high = sign === 'F4' ? overSign.F4 : overSign.most;
    return [{ of: [x, y, high], look: 'say', text, strength }];
  }
}
