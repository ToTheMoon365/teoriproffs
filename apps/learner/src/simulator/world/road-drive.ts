// The learner drives on a long road in the scene (SWR-APP-441 to SWR-APP-454).
import { clamp, learner, noticeAt, type RoadDrive, type Turn } from '@teoriproffs/simulator';

import { nameOfSign } from '../countrySigns';
import { leanFor, partOnRoad, type Part } from '../fromAbove';

import { paintOf } from './actors';
import { LookForTrain, whoIsAhead } from './country/ahead';
import { DriveAct, type Seen, type Shown } from './drive';
import type { Beside } from './long-road';
import type { Comes, Speed } from './lower-edge';
import { Spring } from './springs';
import type { Ahead } from './upper-edge';

/** How much of its way the learner sees before the car: three seconds of it, which is also the distance to keep. */
const seen = { from: 0.6, least: 14, seconds: 2.7 };
/**
 * Nobody is drawn who is farther away along the road than this, where they are
 * a dot in the haze, in metres. On a country road one drives past somebody in
 * the lane of those who come towards, and has to see them in time.
 */
const farthest = { motorway: 420, countryRoad: 640 };
/** From how far behind somebody is told of who is outside the picture, in metres. */
const behind = 120;
/** How long it is between the axles of the learner's car, in metres, and how much more the wheel turns than on a real road, where one hardly sees it. */
const steers = { axles: 2.7, more: 4 };
/** How far the head turns over the shoulder on the side of the arrow, in radians, and for how long at most, in seconds (SWR-APP-452). */
const shoulder = { turns: 0.62, longest: 3 };

/** How fast the view from above leans forward, and after how long it does so at once, in seconds, as when one looks at another moment. */
const leaning = { beat: 1.9, jumps: 0.4 };
/** An animal has crossed the road when it is so far from its middle, in metres. */
const crossed = 9;

/** How far along the road the last thing is that one waits for there: a train or red lights, and the animals that are still to cross. */
function waitedFor({ rails, animals = [] }: Beside): number {
  const closed = rails !== undefined && (rails.red || rails.train !== undefined);
  const comes = animals.filter(({ d, looks }) => d * looks < crossed).map(({ s }) => s);
  return Math.max(-Infinity, ...(closed ? [rails.at] : []), ...comes);
}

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
  private readonly tracks = new LookForTrain();
  /** When the picture is, in seconds into the drive, and how far the view from above leans forward there. The first picture asks for them before this class has any. */
  private time?: number;
  private leans?: { readonly spring: Spring; time: number };

  protected shot(at: number | undefined): Seen {
    const { drive } = this;
    const { moments, most, ...beside } = at === undefined ? drive.now() : drive.shotAt(at);
    this.time = at ?? drive.seconds;
    this.most = most;
    this.beside = beside;
    const own = moments[0]!.at;
    return {
      moments: moments.map((moment, index) => {
        const away = this.along(index, moment.at) - own;
        const most = farthest[drive.road.kind];
        return Math.abs(away) < most ? moment : { ...moment, gone: true };
      }),
      course: drive.path,
    };
  }

  /** How far along the line of the road somebody is. Those who come towards the learner count their metres from its other end. */
  private along(index: number, at: number): number {
    const { road, movers } = this.drive;
    return movers[index]!.lane.towards === true ? road.line.length - at : at;
  }

  /** Where the front of the learner's car is, in metres along the road. */
  private get nose(): number {
    return this.now[0]!.at + this.drive.movers[0]!.size.front;
  }

  protected around(): Part {
    const { road } = this.drive;
    const { at, aside = 0 } = this.now[0]!;
    return partOnRoad(road, at, aside, road.kind === 'countryRoad' ? this.lean() : 0);
  }

  /** How far the view from above leans forward: by the speed, and as long as one waits for something ahead. It goes over softly. */
  private lean(): number {
    const { now, beside, time = 0 } = this;
    const { at, speed } = now[0]!;
    const to = leanFor(speed, waitedFor(beside) - at);
    const leans = (this.leans ??= { spring: new Spring(leaning.beat), time: -Infinity });
    const passed = time - leans.time;
    leans.time = time;
    if (passed < 0 || passed > leaning.jumps) leans.spring.rest(to);
    else leans.spring.step(passed, to);
    return clamp(leans.spring.at, 0, 1);
  }

  protected ahead(nose: number, speed: number): Shown {
    return { from: nose + seen.from, metres: seen.least + speed * seen.seconds };
  }

  /** The learner looks at the road, over the shoulder before the car comes over, and to both sides before the rails (glance). */
  protected looksAt(): undefined {
    return undefined;
  }

  glance(): number {
    const { signal, speed } = this.now[0]!;
    const { seconds, movers, road } = this.drive;
    const train = this.live ? this.tracks.glance(road, { nose: this.nose, speed, seconds }) : 0;
    if (train !== 0) return train;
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
    const { now, most, props, drive, beside } = this;
    if (props.view === 'seat') return undefined;
    const { at, speed } = now[0]!;
    const notice = noticeAt(drive.road, at);
    return {
      now: speed * 3.6,
      most,
      ...(notice !== undefined && {
        signs: notice.signs.map(nameOfSign),
        red: beside.rails?.red === true,
      }),
    };
  }

  /** Who is ahead outside the picture on a country road. From the driver's seat one sees them. */
  get farAhead(): readonly Ahead[] {
    const { drive, props, now, beside, nose } = this;
    if (drive.road.kind !== 'countryRoad' || props.view === 'seat') return [];
    return whoIsAhead({ drive, now, beside, nose }, props.view);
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
