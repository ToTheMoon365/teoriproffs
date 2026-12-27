// Who drives before whom where two roads cross or in a roundabout, worked out
// from the signs and the ways alone, by the rules of Trafikförordningen.
import { crossingOf, wayStart, type Crossing } from './crossing.ts';
import { trafikforordningen, type CitedProvision } from './provisions.ts';
import { roundaboutOf, slowlyIn, turnsOutAt, type Roundabout } from './roundabout.ts';
import {
  isRoundabout,
  learner,
  quarters,
  roads,
  turnOf,
  type OwnSign,
  type Place,
  type PrioritySign,
  type Road,
  type RoadUser,
  type RoundaboutPlace,
  type Signs,
  type Turn,
} from './scene.ts';
import { meetingOf, sizes, speedsAlong, type Meeting, type Mover } from './traffic.ts';
import { walkerLooks, type WalkerLooks } from './walkers.ts';

/** The rules by which one yields: in a crossing, in a roundabout, and to those who walk or cycle over a road. */
export const yieldRules = [
  'rightHand',
  'leftTurn',
  'giveWay',
  'stop',
  'roundabout',
  'walker',
  'cyclist',
] as const;
export type YieldRule = (typeof yieldRules)[number];

/** Where each rule stands. */
export const provisionOf: Readonly<Record<YieldRule, CitedProvision>> = {
  rightHand: trafikforordningen('3 kap. 18 §'),
  leftTurn: trafikforordningen('3 kap. 24 §'),
  giveWay: trafikforordningen('3 kap. 21 §'),
  stop: trafikforordningen('3 kap. 19 §'),
  roundabout: trafikforordningen('3 kap. 22 §'),
  walker: trafikforordningen('3 kap. 61 §'),
  cyclist: trafikforordningen('3 kap. 61 §'),
};

/** One road user has to let another one drive first. */
export interface Duty {
  /** The ID of who yields. */
  readonly who: string;
  /** The ID of who drives first. */
  readonly to: string;
  readonly by: YieldRule;
}

/** Why someone has its place in the order: whom it yields to, or why it yields to nobody. */
export type Reason =
  | { readonly kind: YieldRule; readonly to: string }
  | {
      readonly kind:
        | 'mainRoad'
        | 'inTheRing'
        | 'crossesNobody'
        | 'nobodyToTheRight'
        | 'walksOver'
        | 'cyclesOver';
    };

/** What the learner has to go by before the answer in a crossing. */
export interface Clues {
  readonly sign: PrioritySign | undefined;
  readonly turn: Turn;
  /** True when everyone drives straight on. */
  readonly allStraight: boolean;
  /** True when somebody walks or cycles over a road. */
  readonly over: boolean;
}

/** What the learner has to go by in a roundabout: the number of the road out, and whether they are in the ring. */
export interface RingClues {
  readonly exit: number;
  readonly inRing: boolean;
}

/** Someone at the start of a situation: at its line, or in the ring of a roundabout already. */
export interface Waiting extends Mover {
  readonly user: RoadUser;
  /** Where it waits for others, in metres along its way. For who is in a ring already, that lies behind. */
  readonly line: number;
  /** The turn signal that it shows, and from where to where on its way, in metres. */
  readonly shows: { readonly turn: Turn; readonly from: number; readonly to: number };
  /** Where it has come through the place, in metres along its way. */
  readonly through: number;
  /** What somebody who walks looks like. */
  readonly looks?: WalkerLooks;
}

/** What a situation that asks who drives first is made of. */
export interface Situation {
  readonly place: Place | RoundaboutPlace;
  readonly roadUsers: readonly RoadUser[];
}

/** The sign makes its road wait for a road that has no such sign. */
const waitingSigns: Readonly<Record<PrioritySign, YieldRule | undefined>> = {
  B1: 'giveWay',
  B2: 'stop',
  B4: undefined,
};

/**
 * Whether the signs make every road wait, as an all-way stop does. No provision
 * says who begins there, so there is no order to ask for.
 */
export function everyRoadWaits(signs: Signs): boolean {
  return roads.every((road) => {
    const sign = signs[road];
    return sign !== undefined && waitingSigns[sign] !== undefined;
  });
}

/** How far ahead who drives meets somebody who goes over the road on which they leave the crossing, in metres. */
const farther = 27;

/** The stretch of somebody's way where they meet another one, both from where they wait. */
export const meetingAt = (one: Waiting, other: Waiting): Meeting | undefined =>
  other.user.over === undefined ? meetingOf(one, other) : meetingOf(one, other, one.at, farther);

/** A situation that asks who drives first: everyone at the place, and what the rules say of them. */
export class RightOfWay {
  /** The roundabout where they meet, or undefined in a crossing. */
  readonly ring: Roundabout | undefined;
  readonly waiting: readonly Waiting[];
  readonly duties: readonly Duty[];
  /** An order that the rules allow, or undefined when they leave nobody to begin. */
  readonly order: readonly string[] | undefined;
  private readonly cross: Crossing | undefined;

  constructor({ place, roadUsers }: Situation) {
    if (isRoundabout(place)) {
      const ring = roundaboutOf(place);
      this.ring = ring;
      this.waiting = roadUsers.map((user) => atTheRing(ring, user));
    } else {
      const crossing = crossingOf(place);
      this.cross = crossing;
      this.waiting = roadUsers.map((user, index) =>
        user.over === undefined
          ? atTheLine(crossing, user)
          : atTheKerb(crossing, user, user.over, index),
      );
    }
    this.duties = this.waiting.flatMap((one) =>
      this.waiting.flatMap((other): Duty[] => {
        const by = one === other ? undefined : this.ruleFor(one.user, other.user);
        // Nobody yields to someone whose way is another one than theirs.
        return by === undefined || meetingAt(one, other) === undefined
          ? []
          : [{ who: one.id, to: other.id, by }];
      }),
    );
    this.order = this.solve();
  }

  /** The crossing where they meet. */
  get crossing(): Crossing {
    if (this.cross === undefined) throw new Error('The road users meet in a roundabout.');
    return this.cross;
  }

  /**
   * The sign that someone has before it where it drives in, and that decides
   * who drives first. Who is in the ring of a roundabout has left it behind,
   * and who walks over a road has that of the crossing there.
   */
  signFor({ from, inRing, over, kind }: RoadUser): OwnSign | undefined {
    if (over !== undefined) return kind === 'walker' ? 'B3' : undefined;
    if (this.ring === undefined) return this.signOn(from);
    return inRing === true ? undefined : 'B1';
  }

  /** How far someone has come on its way when it is out of the way of whoever waits for it, in metres. */
  clears({ who, to }: Duty): number {
    const [one, other] = [who, to].map((id) => this.waiting.find((mover) => mover.id === id));
    if (one === undefined || other === undefined) return 0;
    if (this.cross !== undefined && other.user.over === undefined) {
      return wayStart + this.cross.line;
    }
    return meetingAt(one, other)?.otherTo ?? 0;
  }

  /**
   * Two who wait to drive into a roundabout and whose ways meet there. The one
   * who comes into the ring first has the right of way, and no provision says
   * who that is, so there is no order to ask for.
   */
  undecided(): readonly [string, string] | undefined {
    if (this.ring === undefined) return undefined;
    const atLines = this.waiting.filter(({ user }) => user.inRing !== true);
    for (const [index, one] of atLines.entries()) {
      const other = atLines
        .slice(index + 1)
        .find((next) => meetingOf(one, next) !== undefined || meetingOf(next, one) !== undefined);
      if (other !== undefined) return [one.id, other.id];
    }
    return undefined;
  }

  /** The first in an order that drives before somebody it yields to, or undefined when the rules allow the order. */
  mistakeIn(order: readonly string[]): Duty | undefined {
    const right = this.order ?? order;
    for (const id of order) {
      const broken = this.duties
        .filter(({ who, to }) => who === id && order.indexOf(to) > order.indexOf(id))
        .sort((a, b) => right.indexOf(a.to) - right.indexOf(b.to));
      if (broken[0] !== undefined) return broken[0];
    }
    return undefined;
  }

  /** Two that may drive at the same time, because neither has to wait for the other. */
  atOnce(): readonly [string, string] | undefined {
    const waits = (one: string, other: string): boolean =>
      this.duties.some(({ who, to }) => who === one && (to === other || waits(to, other)));
    const ids = this.order ?? [];
    for (const [index, one] of ids.entries()) {
      const other = ids.slice(index + 1).find((id) => !waits(one, id) && !waits(id, one));
      if (other !== undefined) return [one, other];
    }
    return undefined;
  }

  /** Why someone has its place in an order that the rules allow. */
  reasonFor(id: string, order: readonly string[]): Reason {
    // Who has several to wait for waits longest for the last of them.
    const [last] = this.duties
      .filter(({ who }) => who === id)
      .sort((a, b) => order.indexOf(b.to) - order.indexOf(a.to));
    if (last !== undefined) return { kind: last.by, to: last.to };
    const { from, inRing, over, kind } = this.userOf(id);
    if (over !== undefined) return { kind: kind === 'walker' ? 'walksOver' : 'cyclesOver' };
    if (this.ring !== undefined) return { kind: inRing === true ? 'inTheRing' : 'crossesNobody' };
    if (this.signOn(from) === 'B4') return { kind: 'mainRoad' };
    const beside = this.waiting.some(
      ({ user }) => user.over === undefined && quarters(from, user.from) === 1,
    );
    return { kind: beside ? 'crossesNobody' : 'nobodyToTheRight' };
  }

  /** What the learner has to go by in a crossing: the sign on the own road, and where the ways go. */
  clues(): Clues {
    const you = this.userOf(learner);
    return {
      sign: this.signOn(you.from),
      turn: turnOf(you),
      allStraight: this.waiting.every(({ user }) => turnOf(user) === 'straight'),
      over: this.waiting.some(({ user }) => user.over !== undefined),
    };
  }

  /** What the learner has to go by in a roundabout, or undefined in a crossing. */
  ringClues(): RingClues | undefined {
    if (this.ring === undefined) return undefined;
    const { from, to, inRing } = this.userOf(learner);
    return { exit: this.ring.exits(from).indexOf(to) + 1, inRing: inRing === true };
  }

  private userOf(id: string): RoadUser {
    const user = this.waiting.find((mover) => mover.id === id)?.user;
    if (user === undefined) throw new Error(`Nobody in the scene has the ID ${id}.`);
    return user;
  }

  /** The sign on a road of a crossing. */
  private signOn(road: Road): PrioritySign | undefined {
    return this.cross?.signs[road];
  }

  /** The rule by which one yields to the other where their ways cross, or undefined when one drives first. */
  private ruleFor(one: RoadUser, other: RoadUser): YieldRule | undefined {
    // Whoever drives lets those pass who go over a road where one walks or cycles over it.
    if (one.over !== undefined) return undefined;
    if (other.over !== undefined) return other.kind === 'walker' ? 'walker' : 'cyclist';
    // Whoever drives into a roundabout yields to everyone who is in it.
    if (this.ring !== undefined) {
      return one.inRing !== true && other.inRing === true ? 'roundabout' : undefined;
    }
    const ruleOf = ({ from }: RoadUser): YieldRule | undefined => {
      const sign = this.signOn(from);
      return sign === undefined ? undefined : waitingSigns[sign];
    };
    const [own, theirs] = [ruleOf(one), ruleOf(other)];
    if (own !== undefined && theirs === undefined) return own;
    if (theirs !== undefined && own === undefined) return undefined;
    const from = quarters(one.from, other.from);
    if (from === 1) return 'rightHand';
    return from === 2 && turnOf(one) === 'left' && turnOf(other) !== 'left'
      ? 'leftTurn'
      : undefined;
  }

  private solve(): readonly string[] | undefined {
    const left = this.waiting.map(({ id }) => id);
    const order: string[] = [];
    while (left.length > 0) {
      const next = left.findIndex(
        (id) => !this.duties.some(({ who, to }) => who === id && left.includes(to)),
      );
      if (next < 0) return undefined;
      order.push(...left.splice(next, 1));
    }
    return order;
  }
}

/** How fast one drives on from a line, in m/s: 18 km/h for a cyclist, and 31 for the others. */
const topOf = ({ kind }: RoadUser): number => (kind === 'bike' ? 5 : 8.5);
/** How fast one goes over a road, in m/s: on foot, and on a bicycle. */
const topsOver = { walker: 1.45, bike: 3.4 };
/** How far behind a crossing, or on in a ring, everyone has come when a drive that is played ends, in metres. */
const goesOn = 16;
const goesRound = 14;

/** Someone who stands at the line of the crossing, ready to drive. */
function atTheLine(crossing: Crossing, user: RoadUser): Waiting {
  const size = sizes[user.kind];
  const way = crossing.way(user.from, user.to);
  const through = wayStart + crossing.line;
  const line = wayStart - crossing.line;
  return {
    id: user.id,
    kind: user.kind,
    user,
    size,
    way,
    allowed: speedsAlong(way, user.kind, topOf(user)),
    line,
    at: line - size.front,
    speed: 0,
    pull: 0,
    gone: false,
    // Whoever turns shows it already at the line, in good time (trafikförordningen 3 kap. 65 §).
    shows: { turn: turnOf(user), from: 0, to: through },
    through: through + goesOn,
  };
}

/** Someone at the kerb, ready to walk or to cycle over a road. The looks of those who walk change with the place. */
function atTheKerb(crossing: Crossing, user: RoadUser, over: Road, index: number): Waiting {
  const { id, kind, from, to } = user;
  const size = sizes[kind];
  const cycles = kind !== 'walker';
  const { way, line, through } = crossing.wayOver({ from, to, over, cycles });
  return {
    id,
    kind,
    user,
    size,
    way,
    allowed: speedsAlong(way, kind, cycles ? topsOver.bike : topsOver.walker),
    line,
    at: line - size.front,
    speed: 0,
    pull: 0,
    gone: false,
    shows: { turn: 'straight', from: 0, to: 0 },
    through: through + size.rear,
    ...(!cycles && { looks: walkerLooks[(crossing.turned + index) % walkerLooks.length]! }),
  };
}

/** Someone at the line of a roundabout, or on the way round in its ring. */
function atTheRing(ring: Roundabout, user: RoadUser): Waiting {
  const size = sizes[user.kind];
  const route = ring.route(user.from, user.to);
  const allowed = speedsAlong(route.way, user.kind, topOf(user), slowlyIn(route));
  const at = user.inRing === true ? route.enters : route.line - size.front;
  return {
    id: user.id,
    kind: user.kind,
    user,
    size,
    way: route.way,
    allowed,
    line: route.line,
    at,
    // Who is in the ring already drives on as it did.
    speed: user.inRing === true ? allowed[Math.round(at / route.way.step)]! : 0,
    pull: 0,
    gone: false,
    shows: { turn: 'right', ...turnsOutAt(ring, route) },
    through: Math.min(route.enters + goesRound, route.leaves + size.rear),
  };
}

/** Every order in which some road users can drive. */
export function ordersOf(ids: readonly string[]): string[][] {
  if (ids.length < 2) return [[...ids]];
  return ids.flatMap((first) =>
    ordersOf(ids.filter((id) => id !== first)).map((rest) => [first, ...rest]),
  );
}
