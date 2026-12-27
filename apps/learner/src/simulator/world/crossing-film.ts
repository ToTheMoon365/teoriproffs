// The film of an introduction to a crossing in the scene (SWR-APP-478): the
// learner's car is driven there by the rules. The way of whoever drives first
// lies on the road in blue, and a yellow line shows where the learner waits, as
// they do after a mistake in the order (marks.ts).
import {
  clamp,
  CrossingFilm,
  crossingOf,
  learner,
  learnersRoad,
  mix,
  poseOf,
  smooth,
  type CrossingDrive,
} from '@teoriproffs/simulator';

import { partOfCrossingFilm, type Part } from '../fromAbove';

import { Band } from './band';
import { DriveAct, type DriveParts, type Seen, type Shown } from './drive';
import type { Label } from './labels';
import { firstLook, waitingLine } from './marks';
import type { DriveOrders, StageProps } from './stage';

/** How much of its way the learner sees before the car: some metres, and more the faster it goes. */
const seen = { from: 0.35, least: 13, more: 1.3 };
/** How much of the way of whoever drives first lies on the road at most, and how far past the place where the two ways meet, in metres. */
const first = { most: 30, past: 7 };
/** How long what lies on the road takes to come and to go, in seconds of the drive. */
const comes = 0.8;
/** From how far to a side the eyes follow somebody, and how far the head turns after them at most, in radians. */
const follows = { from: 0.2, until: 1.3, most: 0.86 };
/** How far to the side of the middle of the car somebody who walks has gone past it, in metres. */
const gonePast = 1.9;

export class CrossingFilmAct extends DriveAct<CrossingDrive> {
  private readonly bands: readonly Band[];
  private readonly line: ReturnType<typeof waitingLine>;

  constructor(props: StageProps, orders: DriveOrders, parts: DriveParts) {
    super(props, orders, parts);
    this.bands = this.drive.first.map(() => new Band(...firstLook));
    this.line = waitingLine({ way: this.drive.movers[0]!.way, line: this.drive.waitsAt });
    this.marks.add(this.line.object, ...this.bands.map(({ object }) => object));
    this.light();
  }

  /** The film as it is made, with its whole drive. */
  private get made(): CrossingFilm {
    const made = this.shots?.film.film;
    if (!(made instanceof CrossingFilm)) throw new Error('This film is not about a crossing.');
    return made;
  }
  /** Whether the learner stands still in it, to let somebody drive first or at a stop sign. */
  private get waits(): boolean {
    return this.made.goes > 0;
  }
  /** Where in its drive the film is, in seconds. */
  private get at(): number {
    return this.shots!.film.at;
  }

  protected shot(at = 0): Seen {
    return { ...this.drive.shotAt(at), course: this.drive.course };
  }

  protected around(): Part {
    return partOfCrossingFilm(this.made.introduction, this.shots!.wide);
  }

  /** The way before the car ends at its line until it is free, and then it comes on from there. */
  protected ahead(nose: number, speed: number): Shown {
    const from = nose + seen.from;
    const metres = seen.least + speed * seen.more;
    const { goes } = this.made;
    if (!this.waits) return { from, metres };
    const toLine = clamp(this.drive.waitsAt - from, 0.01, metres);
    return { from, metres: mix(toLine, metres, smooth(goes - comes / 2, goes + comes, this.at)) };
  }

  protected looksAt(): undefined {
    return undefined;
  }

  override play(seconds: number): boolean {
    const moved = super.play(seconds);
    this.light();
    return moved;
  }

  /** Lays on the road who drives first, and where the learner waits, from the second step on. */
  private light(): void {
    const { at, drive, now, line, bands } = this;
    const { goes, steps } = this.made;
    const from = steps[1]!.from;
    const shown = smooth(from, from + comes, at);
    line.strength = this.waits ? shown * (1 - smooth(goes, goes + comes, at)) : 0;
    drive.first.forEach(({ other, meets }, index) => {
      const nose = now[drive.movers.indexOf(other)]!.at + other.size.front;
      const metres = clamp(meets.otherTo + first.past - nose, 0, first.most);
      const band = bands[index]!;
      band.strength = shown * smooth(0, first.past, metres);
      band.lay(other.way, nose + seen.from, metres);
    });
  }

  /** Where somebody comes from the side, the eyes follow the nearest one there, and so they do those who walk over the road. */
  override glance(): number {
    const turns = super.glance();
    const { shots, drive, now } = this;
    const eyes = shots!.eyes;
    if (eyes === 'walks') return this.afterWalkers();
    if (eyes !== 'toLeft' && eyes !== 'toRight') return turns;
    const [you, ...others] = drive.movers.map((mover, index) =>
      poseOf(mover, now[index]!.at, now[index]),
    );
    const seenThere = others
      .map(({ x, y }) => ({
        far: Math.hypot(x - you!.x, y - you!.y),
        turns: Math.atan2(y - you!.y, x - you!.x) - you!.angle,
      }))
      .filter((one) => {
        const aside = one.turns * Math.sign(turns);
        return aside > follows.from && aside < follows.until;
      })
      .sort((one, other) => one.far - other.far);
    return clamp(seenThere[0]?.turns ?? turns, -follows.most, follows.most);
  }

  /** How far the head turns after the first of those who walk over the road and have not gone past the car yet, in radians. */
  private afterWalkers(): number {
    const { drive, now, walkers, walked } = this;
    const { x, y, angle } = poseOf(drive.movers[0]!, now[0]!.at, now[0]);
    const all = walked
      .filter((_, index) => walkers[index]!.over !== undefined)
      .map((one) => {
        const to = Math.atan2(one.y - y, one.x - x) - angle;
        const aside = Math.hypot(one.x - x, one.y - y) * Math.sin(to);
        return { to, past: aside * Math.sign(Math.sin(one.angle - angle)) > gonePast };
      });
    const to = (all.find(({ past }) => !past) ?? all.at(-1))?.to ?? 0;
    return clamp(Math.atan2(Math.sin(to), Math.cos(to)), -follows.most, follows.most);
  }

  protected override names(): readonly Label[] {
    const { drive, now } = this;
    const shots = this.shots!;
    const { names } = shots.now;
    const { marks } = shots.film;
    const strength = shots.strength(this.props.still);
    const say = (of: Label['of'], text: string): Label => ({ of, look: 'say', text, strength });
    switch (names) {
      case 'sign': {
        // Where nothing says who drives first it is the sign of the crossing for those who walk.
        const { signs, post, walkPosts } = crossingOf(drive.place);
        const sign = signs[learnersRoad] ?? 'B3';
        const at = sign === 'B3' ? walkPosts[0]!.at : post(learnersRoad).at;
        return [{ ...say(at, marks[sign]), sign }];
      }
      case 'cyclist':
        return drive.movers
          .filter(({ kind }) => kind === 'bike')
          .map(({ id }) => say(id, marks.cyclist));
      case 'first':
        // Whoever has gone by has no name any more.
        return drive.first
          .filter(({ other, meets }) => {
            const { at } = now[drive.movers.indexOf(other)]!;
            return at - other.size.rear < meets.otherTo;
          })
          .map(({ other }) => say(other.id, marks.first));
      case 'waits':
        return drive.duties
          .filter(({ to }) => to === learner)
          .map(({ who }) => say(who, marks.waits));
      case 'walks':
        return this.whoWalks();
      default:
        return [];
    }
  }
}
