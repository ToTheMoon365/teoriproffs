// The replay of a drive in one take (chapters.ts): the learner's own turn, the
// same turn with somebody where they never looked, then time runs back before
// one's eyes, and the teacher drives it once more. When the whole chain is
// there, the day breaks.
import { chainOf, cyclist, mix, Replay, type Figure, type Moment } from '@teoriproffs/simulator';

import {
  chapters,
  looksOf,
  type Chapter,
  type ReplayOrders,
  type StoryOrders,
  type StoryState,
} from '../../driving/chapters';

import type { Label } from './labels';
import { between, placeOfCyclist, type Directed, type Director } from './replay';
import { nameOfLook, statesOf } from './replay-names';

/** How long the dark, a light and a name take to come and to go, in seconds. */
const fades = 0.7;
/** How much farther away the camera is while time runs back, where 1 is as usual. */
const rises = 0.6;
/** How long before the end the day breaks, and how long it takes, in seconds. */
const dawn = { before: 4.2, lasts: 2.6 };
/** When the name of the cyclist goes, before the two are so near each other that it would lie over them, in seconds of the drive. */
const near = { from: 9.9, to: 10.5 };

type Drives = Readonly<Record<Chapter['drive'], Replay>>;
/** They are worked out once, and every scene has the same ones. */
let made: Drives | undefined;
const drives = (): Drives =>
  (made ??= {
    yours: new Replay(looksOf.yours, { there: true, blind: true }),
    someone: new Replay(looksOf.yours, { there: true, blind: true }),
    teacher: new Replay(looksOf.teacher, { there: true }),
  });

export class Chapters implements Director {
  readonly movers: readonly Figure[];
  private orders: StoryOrders;
  private readonly tell: (state: StoryState) => void;
  private index: number;
  private into = 0;
  private jumped: number;
  /** Whether the learner has gone to another chapter since the last picture. */
  private leaps = false;
  private said = '';

  constructor(orders: StoryOrders, tell: (state: StoryState) => void) {
    this.orders = orders;
    this.tell = tell;
    this.index = orders.chapter;
    this.jumped = orders.jumps;
    this.movers = drives().yours.turn.movers;
  }

  follow(orders: ReplayOrders): void {
    if (orders.kind !== 'story') return;
    this.orders = orders;
    if (orders.jumps === this.jumped) return;
    this.jumped = orders.jumps;
    this.index = orders.chapter;
    this.into = 0;
    this.leaps = true;
  }

  private get over(): boolean {
    return this.index === chapters.length - 1 && this.into >= chapters.at(-1)!.lasts;
  }

  next(seconds: number): Directed {
    if (this.orders.plays && !this.over) {
      this.into += seconds;
      const { lasts } = chapters[this.index]!;
      if (this.into >= lasts && this.index < chapters.length - 1) {
        this.into -= lasts;
        this.index += 1;
      }
    }
    const { leaps } = this;
    this.leaps = false;
    return { ...this.shot(), leaps };
  }

  /** Which second of its drive a chapter shows. */
  private secondOf({ from, to, back = 0 }: Chapter, into: number): number {
    if (into >= back) return Math.min(to, from + into - back);
    const start = chapters[this.index - 1]?.to ?? from;
    return mix(start, from, between(0, back, into));
  }

  private shot(): Directed {
    const { index, into, orders, movers } = this;
    const chapter = chapters[index]!;
    const before = chapters[index - 1];
    const { id, back = 0, missed = [], lasts } = chapter;
    const rewinds = into < back;
    const at = this.secondOf(chapter, into);
    // While time runs back it is still the drive before.
    const drive = drives()[rewinds ? before!.drive : chapter.drive];
    const shot = drive.at(at);

    const there = id === 'someone' || id === 'teacher';
    const moments = shot.moments.map((moment, who): Moment =>
      movers[who]!.id === cyclist && !there ? { ...moment, gone: true } : moment,
    );
    const eased = between(0, Math.min(lasts, id === 'teacher' ? 3 : 2.6), into);
    const [x, y] = placeOfCyclist(movers, shot.moments);
    const breaks = lasts - dawn.before;
    const day = id === 'teacher' ? between(breaks, breaks + dawn.lasts, into) : 0;
    const strength = between(0, fades, into) * (1 - between(lasts - fades / 2, lasts, into));
    const light =
      id === 'someone' ? between(0.5, 1.6, into) : rewinds ? 1 - between(0, 0.5, into) : 0;
    const { turn, looks } = drive;
    const { signals, moves = Infinity } = turn;
    // When time runs back the chain begins anew.
    const chain = chainOf({ side: 'right', moves, signals }, looks);
    this.say(chain, rewinds ? 0 : at, turn);
    return {
      moments,
      seconds: at,
      // While time runs back one sees it from higher up, so that it goes calmly.
      far:
        mix(before?.far ?? 1.3, chapter.far, eased) +
        (rewinds ? rises * Math.sin((Math.PI * into) / back) : 0),
      turn: mix(before?.turn ?? 0, chapter.turn, eased),
      moves: orders.plays && !this.over,
      gaze: {
        look: rewinds ? 'ahead' : shot.look,
        dark: 1 - day,
        missed,
        says: missed.length > 0 ? strength : 0,
        spot: { x, y, strength: light },
      },
      labels: this.labels(chapter, moments[0]!, { strength, at, light, rewinds }),
    };
  }

  /** The names of the looks that never came, of the one that the teacher does now, and of the cyclist. */
  private labels(
    { id, missed = [] }: Chapter,
    car: Moment,
    {
      strength,
      at,
      light,
      rewinds,
    }: { strength: number; at: number; light: number; rewinds: boolean },
  ): readonly Label[] {
    const { names } = this.orders;
    const own = [this.movers[0]!, car] as const;
    if (id === 'missed') {
      return missed.flatMap((target) =>
        target === 'ahead' ? [] : [nameOfLook(target, names, own, strength)],
      );
    }
    if (id === 'someone') {
      const shown = light * (1 - between(near.from, near.to, at));
      return [{ of: cyclist, look: 'say', text: names.cyclist, strength: shown }];
    }
    if (id !== 'teacher' || rewinds) return [];
    const look = looksOf.teacher.find(({ from, until }) => at >= from && at < until + 0.5);
    if (look === undefined || look.at === 'ahead') return [];
    const comes = between(look.from, look.from + 0.25, at);
    const goes = between(look.until + 0.1, look.until + 0.5, at);
    return [nameOfLook(look.at, names, own, comes * (1 - goes))];
  }

  /** Tells the app where the replay is, when it has come to something new. */
  private say(
    chain: ReturnType<typeof chainOf>,
    now: number,
    turn: { signals: number | undefined; moves: number | undefined },
  ): void {
    const { jumped, index, over } = this;
    const state: StoryState = {
      kind: 'story',
      jumps: jumped,
      chapter: index,
      chain: statesOf(chain, now, turn),
      over,
    };
    const said = JSON.stringify(state);
    if (said === this.said) return;
    this.said = said;
    this.tell(state);
  }
}
