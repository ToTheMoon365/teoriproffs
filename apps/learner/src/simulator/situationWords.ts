// What the app says of a right-of-way situation: what the learner has to go by,
// why an order is wrong, and why each one has its place in the right order
// (SWR-APP-365, SWR-APP-367). The rules give the facts, and the interface texts
// give a whole sentence for each, because the languages build theirs in
// different ways: the learner is you, and a cyclist is a person.
import type { SourceReference } from '@teoriproffs/content-schema';
import {
  learner,
  provisionOf,
  turnOf,
  type Duty,
  type RightOfWay,
  type Road,
  type RoadUser,
  type RoadUserKind,
  type YieldRule,
} from '@teoriproffs/simulator';
import type { TFunction } from 'i18next';

import type { LabelWords } from './world/labels';

/** Everyone but the learner. The content has no other car (SWR-CMS-067). */
type Other = Exclude<RoadUserKind, 'car'>;

/** The roads out of a roundabout by their number, which is as far as one counts. The last one is the learner's own. */
const exitNames = {
  1: 'simulator.exits.first',
  2: 'simulator.exits.second',
  3: 'simulator.exits.third',
} as const;

/** The number of a road out in words, such as the second. */
export const exitName = (t: TFunction, exit: number): string =>
  t(exitNames[exit as keyof typeof exitNames]);

/** What the app asks of a situation, and what the learner does: who drives first, or who is first where somebody walks. */
export function asks(
  t: TFunction,
  { roadUsers }: { readonly roadUsers: readonly Pick<RoadUser, 'kind'>[] },
): { readonly question: string; readonly instruction: string } {
  const context = roadUsers.some(({ kind }) => kind === 'walker') ? 'walker' : undefined;
  return {
    question: t('simulator.question', { context }),
    instruction: t('simulator.instruction', { context }),
  };
}

/** Which sentence fits: of a cyclist, whom some languages speak of in another way than of a vehicle, or of a vehicle. */
const contextOf = (kind: RoadUserKind): 'bike' | undefined => (kind === 'bike' ? kind : undefined);

export class SituationWords {
  private readonly t: TFunction;
  private readonly task: RightOfWay;

  constructor(t: TFunction, task: RightOfWay) {
    this.t = t;
    this.task = task;
  }

  private user(id: string): RoadUser {
    const user = this.task.waiting.find((mover) => mover.id === id)?.user;
    if (user === undefined) throw new Error(`Nobody in the situation has the ID ${id}.`);
    return user;
  }

  private kindOf(id: string): RoadUserKind {
    return this.user(id).kind;
  }

  /** What someone is called at the start of a sentence, or alone. */
  name(id: string): string {
    if (id === learner) return this.t('simulator.names.you');
    return this.t(`simulator.names.${this.kindOf(id) as Other}`);
  }

  /** What someone is called inside a sentence. */
  private inside(id: string): string {
    return this.t(`simulator.inside.${this.kindOf(id) as Other}`);
  }

  /**
   * What the learner has to go by before the answer: the sign on the own road,
   * or that there is none, and the way. In a roundabout all roads have the same
   * signs, so there it is the road out, and whether the learner is in it (SWR-APP-406).
   */
  clue(): string {
    const { t, task } = this;
    const ring = task.ringClues();
    if (ring !== undefined) {
      const where = ring.inRing ? 'inside' : 'before';
      return ring.exit in exitNames
        ? t(`simulator.ringClues.${where}.exit`, { exit: exitName(t, ring.exit) })
        : t(`simulator.ringClues.${where}.back`);
    }
    const { sign, turn, allStraight, over } = task.clues();
    if (sign === undefined && over) return t(`simulator.clues.over.${turn}`);
    if (sign === undefined && allStraight) return t('simulator.clues.allStraight');
    return t(`simulator.clues.${sign ?? 'none'}.${turn}`);
  }

  /** What it asks, and what the learner does. */
  asks(): ReturnType<typeof asks> {
    return asks(this.t, { roadUsers: this.task.waiting });
  }

  /** Where someone comes from and goes, for the list (SWR-APP-370). */
  way(user: RoadUser): string {
    const { t, task } = this;
    if (user.over !== undefined) {
      return t(`simulator.waysOver.${user.kind === 'walker' ? 'walker' : 'bike'}.${user.over}`);
    }
    if (task.ring === undefined) return t(`simulator.ways.${user.from}.${turnOf(user)}`);
    if (user.id === learner)
      return t(`simulator.ringWays.you.${user.inRing === true ? 'inside' : 'waits'}`);
    const from = user.from as Exclude<Road, 'south'>;
    if (user.inRing !== true) return t(`simulator.ringWays.${from}.waits`);
    // The roads out come in their order, so whoever takes one after the learner's drives past it.
    const exits = task.ring.exits(user.from);
    const passes = exits.indexOf(user.to) > exits.indexOf('south');
    return t(`simulator.ringWays.${from}.${passes ? 'passes' : 'leaves'}`);
  }

  /** Whether someone drives on a main road, as its sign says. */
  private onMainRoad(id: string): boolean {
    return this.task.signFor(this.user(id)) === 'B4';
  }

  /** Why the one who drove too early had to wait: the duty, and who drives first. */
  mistake({ who, to, by }: Duty): string {
    const { t } = this;
    if (by === 'walker' || by === 'cyclist') {
      return who === learner
        ? t(`simulator.mistakes.${by}.you`)
        : t(`simulator.mistakes.${by}.other`, { who: this.name(who) });
    }
    if (by === 'giveWay' || by === 'stop') {
      const why = this.onMainRoad(to) ? 'mainRoad' : 'first';
      const first =
        to === learner
          ? t(`simulator.mistakes.${why}.you`)
          : t(`simulator.mistakes.${why}.other`, {
              context: contextOf(this.kindOf(to)),
              to: this.name(to),
            });
      return `${this.alone(who, by)} ${first}`;
    }
    // The sentence is about the one who turns to the left, and otherwise about the one who drives first.
    const turns = by === 'leftTurn';
    if (who === learner) {
      return t(`simulator.mistakes.${by}.you`, {
        context: contextOf(this.kindOf(to)),
        to: turns ? this.inside(to) : this.name(to),
      });
    }
    const name = turns ? this.name(who) : this.inside(who);
    if (to === learner) {
      return t(`simulator.mistakes.${by}.forYou`, {
        context: contextOf(this.kindOf(who)),
        who: name,
      });
    }
    return t(`simulator.mistakes.${by}.others`, {
      context: contextOf(this.kindOf(turns ? who : to)),
      who: name,
      to: turns ? this.inside(to) : this.name(to),
    });
  }

  /** A sentence about someone that names nobody else. */
  private alone(
    id: string,
    kind:
      | 'giveWay'
      | 'stop'
      | 'leftTurn'
      | 'mainRoad'
      | 'crossesNobody'
      | 'nobodyToTheRight'
      | 'inTheRing',
  ): string {
    return id === learner
      ? this.t(`simulator.reasons.${kind}.you`)
      : this.t(`simulator.reasons.${kind}.other`, {
          context: contextOf(this.kindOf(id)),
          who: this.name(id),
        });
  }

  /** Why someone has its place in the right order, in one short sentence. */
  reason(id: string, order: readonly string[]): string {
    const reason = this.task.reasonFor(id, order);
    if (reason.kind === 'walksOver' || reason.kind === 'cyclesOver') {
      return this.t(`simulator.reasons.${reason.kind}`, { who: this.name(id) });
    }
    if (reason.kind === 'walker' || reason.kind === 'cyclist') {
      const to = this.inside(reason.to);
      return id === learner
        ? this.t(`simulator.reasons.${reason.kind}.you`, { to })
        : this.t(`simulator.reasons.${reason.kind}.others`, { who: this.name(id), to });
    }
    if (reason.kind !== 'rightHand' && reason.kind !== 'roundabout') {
      return this.alone(id, reason.kind);
    }
    const { t } = this;
    const { kind, to } = reason;
    if (id === learner) return t(`simulator.reasons.${kind}.you`, { to: this.inside(to) });
    const context = contextOf(this.kindOf(id));
    return to === learner
      ? t(`simulator.reasons.${kind}.forYou`, { context, who: this.name(id) })
      : t(`simulator.reasons.${kind}.others`, {
          context,
          who: this.name(id),
          to: this.inside(to),
        });
  }

  /** Which two may drive at the same time, when the rules let two (SWR-APP-368). */
  atOnce(): string | undefined {
    const pair = this.task.atOnce();
    if (pair === undefined) return undefined;
    const others = pair.filter((id) => id !== learner);
    const [one, other] = others;
    if (one === undefined) return undefined;
    const context = others.some((id) => this.kindOf(id) === 'walker') ? 'walker' : undefined;
    return other === undefined
      ? this.t('simulator.atOnce.you', { context, other: this.inside(one) })
      : this.t('simulator.atOnce.others', {
          context,
          one: this.name(one),
          other: this.inside(other),
        });
  }

  /** The words that stand over the scene. `mistake` is the one that the order has, if any. */
  labels(mistake: Duty | undefined): LabelWords {
    const { t, task } = this;
    const others = task.waiting.filter(({ id }) => id !== learner);
    const first = t(
      mistake !== undefined && this.onMainRoad(mistake.to)
        ? 'simulator.marks.mainRoad'
        : 'simulator.marks.first',
    );
    const words: Record<YieldRule, string> = {
      rightHand: t('simulator.marks.rightHand'),
      leftTurn: t('simulator.marks.leftTurn'),
      giveWay: first,
      stop: first,
      roundabout: t('simulator.marks.roundabout'),
      walker: t('simulator.marks.walker'),
      cyclist: t('simulator.marks.cyclist'),
    };
    return {
      you: t('simulator.names.you'),
      names: Object.fromEntries(others.map(({ id }) => [id, this.name(id)])),
      first: words,
      youWait: t('simulator.marks.youWait'),
      waits: t('simulator.marks.waits'),
    };
  }
}

/** The provisions of some rules, each once and in the order of the statute. */
export function sourcesOf(rules: readonly YieldRule[]): SourceReference[] {
  return [...new Set(rules)]
    .map((rule) => provisionOf[rule])
    .sort((a, b) => a.section.localeCompare(b.section, 'sv', { numeric: true }));
}

/** Two sections as one reads them: 3 kap. 19 § och 24 §, because both stand in the same chapter. */
export function sectionsText(sections: readonly string[], and: string): string {
  const chapter = sections[0]?.split('. ')[0];
  return sections
    .map((section, index) => {
      const [own, rest] = section.split('. ');
      return index > 0 && own === chapter && rest !== undefined ? rest : section;
    })
    .join(` ${and} `);
}
