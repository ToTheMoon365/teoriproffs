// The learner drives on a long road in the scene (SWR-APP-441 to SWR-APP-454).
import { clamp, learner, type RoadDrive, type Turn } from '@teoriproffs/simulator';

import { partOnRoad, type Part } from '../fromAbove';

import { paintOf } from './actors';
import { DriveAct, type Seen, type Shown } from './drive';
import { haveJumped } from './jumps';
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
/** How far the head turns over the shoulder on the side of the arrow, in radians, and for how long at most, in seconds (SWR-APP-452). */
const shoulder = { turns: 0.62, longest: 3 };

export class RoadAct extends DriveAct<RoadDrive> {
  readonly looksBack = true;
  /** The highest speed that is allowed where the learner is, in km/h. */
  most = 0;
  /** How far to the left the car goes for each metre, which the wheel follows softly, however unevenly the pictures come. */
  private readonly aside = new Spring(7);
  /** The arrow for which the head turned last, and until when it looks there. */
  private looked: { readonly signal: Turn; until: number } = { signal: 'straight', until: 0 };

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

  /** The learner looks at the road, and over the shoulder before the car comes over (glance). */
  protected looksAt(): undefined {
    return undefined;
  }

  override glance(): number {
    if (this.shots !== undefined) return super.glance();
    const { signal } = this.now[0]!;
    const { seconds, movers } = this.drive;
    if (signal !== this.looked.signal) this.looked = { signal, until: seconds + shoulder.longest };
    // The car comes over now, and the eyes go back to the road.
    if (movers[0]!.change !== undefined) this.looked.until = 0;
    if (!this.live || signal === 'straight' || seconds > this.looked.until) return 0;
    return signal === 'left' ? shoulder.turns : -shoulder.turns;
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
