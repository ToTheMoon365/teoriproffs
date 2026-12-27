// The learner drives on a long road in the scene (SWR-APP-441 to SWR-APP-454).
import { clamp, learner, type RoadDrive, type Turn } from '@teoriproffs/simulator';

import { partOnRoad, type Part } from '../fromAbove';

import { paintOf } from './actors';
import { DriveAct, type Seen, type Shown } from './drive';
import type { Beside } from './long-road';
import type { Comes, Speed } from './lower-edge';

/** How much of its way the learner sees before the car: three seconds of it, which is also the distance to keep. */
const seen = { from: 0.6, least: 14, seconds: 2.7 };
/** Nobody is drawn who is farther away along the road than this, where they are a dot in the haze, in metres. */
const farthest = 420;
/** From how far behind somebody is told of who is outside the picture, in metres. */
const behind = 120;
/** How long it is between the axles of the learner's car, in metres, and how much more the wheel turns than on a real road, where one hardly sees it. */
const steers = { axles: 2.7, more: 4 };
/** How far the head turns over the shoulder on the side of the arrow, in radians, and for how long at most, in seconds (SWR-APP-452). */
const shoulder = { turns: 0.62, longest: 3 };

export class RoadAct extends DriveAct<RoadDrive> {
  readonly looksBack = true;
  /** The highest speed that is allowed where the learner is, in km/h. */
  most = 0;
  /** The railway that the learner drives over, and the deer, in the drives that have them. */
  beside: Beside = {};
  /** How far to the left the car went for each metre in the picture before, where that was, and how much that way bent. */
  private last = { at: 0, slant: 0, bend: 0 };
  /** The arrow for which the head turned last, and until when it looks there. */
  private looked: { readonly signal: Turn; until: number } = { signal: 'straight', until: 0 };

  protected shot(at: number | undefined): Seen {
    const { drive } = this;
    const { moments, most, ...beside } = at === undefined ? drive.now() : drive.shotAt(at);
    this.most = most;
    this.beside = beside;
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

  glance(): number {
    const { signal } = this.now[0]!;
    const { seconds, movers } = this.drive;
    if (signal !== this.looked.signal) this.looked = { signal, until: seconds + shoulder.longest };
    // The car comes over now, and the eyes go back to the road.
    if (movers[0]!.change !== undefined) this.looked.until = 0;
    if (!this.live || signal === 'straight' || seconds > this.looked.until) return 0;
    return signal === 'left' ? shoulder.turns : -shoulder.turns;
  }

  steer(): number {
    const { at, slant = 0 } = this.now[0]!;
    const { last } = this;
    const metres = at - last.at;
    if (metres > 0.05) {
      const bend = clamp((slant - last.slant) / metres, -0.01, 0.01);
      this.last = { at, slant, bend: last.bend + (bend - last.bend) * 0.2 };
    }
    const { bend } = this.drive.road.line.at(at);
    return steers.axles * (bend + this.last.bend) * steers.more;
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
