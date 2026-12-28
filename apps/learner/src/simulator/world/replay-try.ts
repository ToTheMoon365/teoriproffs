// The learner drives the turn of a replay once more with looks of their own
// (EP-024). The car goes by itself through the dark, and each look lights up
// what it shows. Whoever has looked everywhere sees the cyclist, the car lets
// them pass, and the day breaks. Otherwise time runs back to where one should
// have looked, and what the learner never looked at is lit in red there, with
// the cyclist in it.
import {
  mix,
  RightTurn,
  targetOf,
  type Figure,
  type LookTarget,
  type Moment,
  type ReplayShot,
} from '@teoriproffs/simulator';

import type { LinkState, ReplayOrders, TryOrders, TryState } from '../../driving/chapters';

import type { Label } from './labels';
import { between, placeOfCyclist, type Directed, type Director } from './replay';
import { nameOfLook, statesOf } from './replay-names';

/** How far before the turn it begins, in metres, so that there is time to look round. */
const begins = 84;
/** How far away the camera is, where 1 is as usual, and how far round, in radians: at first, before the turn, where the two nearly met, and where one should have looked. */
const views = {
  first: { far: 1.25, turn: 0 },
  drives: { far: 1, turn: 0 },
  meets: { far: 0.72, turn: 0.3 },
  explains: { far: 0.84, turn: 0.1 },
} as const;
/** After the end the picture stands for so long, then time runs back for so long, and then what one never looked at comes, in seconds. */
const after = { stands: 1.3, back: 1.5, comes: 0.8 } as const;
/** So long before the turn began time stands still then, in seconds. */
const early = 0.2;
/** Over how many metres after the turn the day breaks. */
const dawn = 11;

type Side = Exclude<LookTarget, 'ahead'>;

export class Try implements Director {
  readonly movers: readonly Figure[];
  private orders: TryOrders;
  private readonly tell: (state: TryState) => void;
  private readonly drive = new RightTurn({ there: true, before: begins, asks: true });
  /** What each picture of the drive showed, for the way back. */
  private readonly shots: ReplayShot[];
  /** For how long it has gone on, and for how long it is over, in seconds. */
  private gone = 0;
  private over = 0;
  /** What the learner looks at, and for how long, in seconds, so that its name comes softly. */
  private look: { at: LookTarget; for: number } = { at: 'ahead', for: 0 };
  private said = '';

  constructor(orders: TryOrders, tell: (state: TryState) => void) {
    this.orders = orders;
    this.tell = tell;
    this.movers = this.drive.movers;
    this.shots = [this.drive.shot()];
  }

  follow(orders: ReplayOrders): void {
    if (orders.kind === 'try') this.orders = orders;
  }

  next(seconds: number): Directed {
    const { drive, orders, shots } = this;
    const { plays, look, signals } = orders;
    this.look = { at: look, for: look === this.look.at ? this.look.for + seconds : 0 };
    if (plays && drive.ended === undefined) {
      if (signals) drive.signal();
      drive.advance(seconds, look);
      shots.push(drive.shot());
      this.gone += seconds;
    } else if (drive.ended !== undefined) this.over += seconds;
    return this.shot();
  }

  private shot(): Directed {
    const { drive, orders, movers, gone, over } = this;
    const { ended } = drive;
    // The words of the app wait for nothing, so what is done counts at once.
    const states = statesOf(drive.chain, Infinity, drive);
    const missed = this.missedOf(states);
    const explains = ended !== undefined && missed.length > 0;
    const back = explains ? between(after.stands, after.stands + after.back, over) : 0;
    const says = explains
      ? between(after.stands + after.back, after.stands + after.back + after.comes, over)
      : 0;
    const last = this.shots.at(-1)!;
    const should = Math.max(0, (drive.moves ?? last.seconds) - early);
    const { moments, seconds } = back === 0 ? last : this.shotAt(mix(last.seconds, should, back));
    const [x, y] = placeOfCyclist(movers, moments);

    const { first, drives, meets, explains: explained } = views;
    const comes = between(0, 4, gone);
    const near = ended === 'stopped' ? between(0, after.stands, over) : 0;
    const view = (part: 'far' | 'turn') =>
      mix(mix(mix(first[part], drives[part], comes), meets[part], near), explained[part], back);
    this.say(states, explains ? says > 0.5 : ended !== undefined);
    return {
      moments,
      seconds,
      far: view('far'),
      turn: view('turn'),
      moves: orders.plays && ended === undefined,
      gaze: {
        // Before it begins one can already look round, and see the light come.
        look: ended === undefined ? orders.look : 'ahead',
        dark: missed.length > 0 ? 1 : 1 - between(-2, dawn, drive.beyond),
        missed: explains ? missed : [],
        says,
        spot: { x, y, strength: Math.max(near, back) },
      },
      labels: this.labels(moments[0]!, explains ? missed : [], says),
    };
  }

  /** What the picture showed so many seconds into the drive. */
  private shotAt(seconds: number): ReplayShot {
    const { shots } = this;
    let index = shots.length - 1;
    while (index > 0 && shots[index]!.seconds > seconds) index -= 1;
    return shots[index]!;
  }

  private missedOf(states: readonly LinkState[]): readonly Side[] {
    return (['mirror', 'side', 'blind'] as const).flatMap((link, index) =>
      states[index] === 'done' ? [] : [targetOf(link, 'right') as Side],
    );
  }

  private labels(car: Moment, missed: readonly Side[], says: number): readonly Label[] {
    const { orders, look, movers, drive } = this;
    const own = [movers[0]!, car] as const;
    if (says > 0) return missed.map((target) => nameOfLook(target, orders.names, own, says));
    if (look.at === 'ahead' || drive.ended !== undefined) return [];
    return [nameOfLook(look.at, orders.names, own, between(0, 0.25, look.for))];
  }

  /** Tells the app what the learner has come to, when it is something new. */
  private say(chain: readonly LinkState[], over: boolean): void {
    const { drive, orders } = this;
    const { ended } = drive;
    const state: TryState = {
      kind: 'try',
      run: orders.run,
      chain,
      knows: drive.knows,
      ...(ended === undefined ? {} : { ended }),
      over,
    };
    const said = JSON.stringify(state);
    if (said === this.said) return;
    this.said = said;
    this.tell(state);
  }
}
