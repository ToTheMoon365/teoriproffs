// The learner drives on a long road in the scene (SWR-APP-441 to SWR-APP-454).
import { clamp, learner, smooth, type RoadDrive } from '@teoriproffs/simulator';

import { partOnRoad, type Part } from '../fromAbove';

import { paintOf } from './actors';
import { DriveAct, type Seen, type Shown } from './drive';
import { nameOf, turnTo } from './film-shots';
import { haveJumped } from './jumps';
import type { Label } from './labels';
import type { Comes, Speed } from './lower-edge';
import { Spring } from './springs';

/** How much of its way the learner sees before the car: three seconds of it, which is also the distance to keep. */
const seen = { from: 0.6, least: 14, seconds: 2.7 };
/** Nobody is drawn who is farther away along the road than this, where they are a dot in the haze, in metres. */
const farthest = 420;
/** From how far behind somebody is told of who is outside the picture, in metres. */
const behind = 120;
/** How long it is between the axles of the learner's car, in metres, and how much more the wheel turns than on a real road, where one hardly sees it. A car on its way to the other lane bends by `most` at most. */
const steers = { axles: 2.7, more: 4, most: 0.01 };
/**
 * What the learner looks at between the tap and the arrow, and from which part
 * of that time on: the mirror over the road, the one on that side, and where
 * neither reaches (SWR-APP-452, D-225).
 */
const looksAt = { side: 0.1, blind: 0.34 };

export class RoadAct extends DriveAct<RoadDrive> {
  override get looksBack(): boolean {
    return true;
  }
  /** The highest speed that is allowed where the learner is, in km/h. */
  most = 0;
  /** How far to the left the car goes for each metre, which the wheel follows softly, however unevenly the pictures come. */
  private readonly aside = new Spring(7);

  protected shot(at: number | undefined): Seen {
    const { drive } = this;
    const { moments, most } = at === undefined ? drive.now() : drive.shotAt(at);
    this.most = most;
    const own = moments[0]!.at;
    return {
      moments: moments.map((moment, index) => {
        const away = this.along(index, moment.at) - own;
        return Math.abs(away) < farthest ? moment : { ...moment, gone: true };
      }),
      course: drive.path,
    };
  }

  /** How far along the line of the road somebody is. Those who come towards the learner count their metres from its other end. */
  private along(index: number, at: number): number {
    const { road, movers } = this.drive;
    return movers[index]!.lane.towards === true ? road.line.length - at : at;
  }

  protected around(): Part {
    const { at, aside = 0 } = this.now[0]!;
    return partOnRoad(this.drive.road, at, aside);
  }

  protected ahead(nose: number, speed: number): Shown {
    return { from: nose + seen.from, metres: seen.least + speed * seen.seconds };
  }

  /** The learner looks at the road, and round before an arrow comes on (glance). */
  protected looksAt(): undefined {
    return undefined;
  }

  override glance(): number {
    if (this.shots !== undefined) return super.glance();
    const { looks } = this.drive;
    if (!this.live || looks === undefined || looks.part < looksAt.side) return 0;
    return turnTo(looks.part < looksAt.blind ? 'side' : 'blind', looks.side);
  }

  /** Where no mirror reaches has its name while the learner looks there, from every view. */
  override labels(): readonly Label[] {
    const { looks } = this.drive;
    const { blind } = this.props.words;
    if (!this.live || looks === undefined || blind === undefined) return super.labels();
    const { side, part } = looks;
    if (part < looksAt.blind) return super.labels();
    const strength =
      smooth(looksAt.blind, looksAt.blind + 0.15, part) * (1 - smooth(0.88, 1, part));
    return [...super.labels(), nameOf('blind', side, { text: blind, strength })];
  }

  override play(seconds: number): boolean {
    const { now } = this;
    const moved = super.play(seconds);
    const { at, slant = 0 } = this.now[0]!;
    if (haveJumped(this, { now }, 0, seconds)) this.aside.rest(slant);
    else if (at !== now[0]!.at) this.aside.follow(seconds, slant);
    return moved;
  }

  steer(): number {
    const { at, speed } = this.now[0]!;
    const { bend } = this.drive.road.line.at(at);
    const over = clamp(this.aside.speed / Math.max(speed, 5), -steers.most, steers.most);
    return steers.axles * (bend + over) * steers.more;
  }

  /** The speed over the scene. From the driver's seat one reads it on the screen behind the wheel, and there are the mirrors. */
  get speed(): Speed | undefined {
    const { now, most, props } = this;
    return props.view === 'seat' ? undefined : { now: now[0]!.speed * 3.6, most };
  }

  /** The nearest one in each lane who comes from behind outside the picture, from the left. */
  get comes(): readonly Comes[] {
    const { now, drive, props } = this;
    if (props.view === 'seat') return [];
    const { road, movers } = drive;
    const { at } = now[0]!;
    const tail = at - movers[0]!.size.rear;
    const nearest = new Map<string, Comes & { readonly aside: number }>();
    movers.forEach((mover, index) => {
      const { at: there, aside = 0, gone } = now[index]!;
      const { id, lane, size } = mover;
      const metres = tail - there - size.front;
      const nearer = nearest.get(lane.id)?.metres ?? behind;
      if (id === learner || lane.towards === true || gone) return;
      if (metres < 0 || metres > nearer) return;
      const [front, beside] = [there + size.front, at].map((s) => road.line.at(s, aside));
      nearest.set(lane.id, {
        colour: paintOf(mover),
        metres,
        front: front!,
        beside: beside!,
        aside,
      });
    });
    return [...nearest.values()].sort((one, other) => other.aside - one.aside);
  }
}
