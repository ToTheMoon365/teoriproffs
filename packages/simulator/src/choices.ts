// The list in place of the pedal, for a learner who does not see the scene or
// feels sick when it moves (SYS-182, SYS-193). The drive stops where a driver has
// to decide something, and each choice is a way to drive on from there. The same
// traffic and the same teacher then say how it went.
import { exitsFrom, learnersRoad, type Road, type TrafficKind } from './scene.ts';
import type { WalkedWay } from './ring-walkers.ts';
import type { Manner } from './stand-in.ts';

/**
 * What there is to decide: when to show to the right, or whether to drive in when somebody comes,
 * when somebody turns out before one, or when nobody is near, or what to do when somebody walks over
 * the road.
 */
export type Decides = 'signal' | 'row' | 'leaving' | 'none' | 'walks';

/** What one can do there, by the names that the texts know it by. */
export type Choice =
  /** To drive in before the one who comes, to wait for room, or to drive in at once. */
  | 'before'
  | 'gap'
  | 'now'
  /** To wait although there is room. */
  | 'wait'
  /** To drive in and stop in the ring. */
  | 'stop'
  /** To show to the right before the roundabout, after the road before the one that was asked for, or not at all. */
  | 'signalBefore'
  | 'signalAfter'
  | 'noSignal'
  /** To let those who walk pass, to drive on before them, or to use the horn so that they wait. */
  | 'letWalk'
  | 'walkFirst'
  | 'horn';

/** How somebody drives who does it. */
export interface Choosable {
  readonly choice: Choice;
  readonly manner: Manner;
}

interface Asked {
  readonly to: Road;
  readonly traffic: TrafficKind;
  readonly walks?: WalkedWay | undefined;
}

const [first, second] = exitsFrom(learnersRoad);

/** What the learner has to decide in a drive. Whoever turns out at once has to show it before anything else. */
export function decidesIn({ to, traffic, walks }: Asked): Decides {
  if (walks !== undefined) return 'walks';
  return traffic === 'busy' || to === first ? 'signal' : traffic;
}

/** By the rules. */
const right: Manner = {};
/** So long that nobody can miss it. In the ring it is a mistake after 8 seconds, and at the line after 3. */
const stands = 9;
const waits = 5;

/**
 * Three things that a driver could do where the drive stops. The one without a
 * mistake is right, and it is not always in the same place.
 */
export function choicesIn(asked: Asked): readonly Choosable[] {
  const atOnce = asked.to === first;
  const stop: Choosable = { choice: 'stop', manner: { stops: stands } };
  switch (decidesIn(asked)) {
    case 'walks': {
      const lets: Choosable = { choice: 'letWalk', manner: right };
      const first: Choosable = { choice: 'walkFirst', manner: { hurries: true } };
      const horn: Choosable = { choice: 'horn', manner: { hurries: true } };
      return asked.walks === 'out' ? [lets, first, horn] : [first, lets, horn];
    }
    case 'signal':
      return [
        { choice: 'signalBefore', manner: atOnce ? right : { takes: first! } },
        { choice: 'signalAfter', manner: atOnce ? { takes: second! } : right },
        { choice: 'noSignal', manner: { forgets: 1 } },
      ];
    case 'row':
      return [
        { choice: 'before', manner: { blind: true } },
        { choice: 'gap', manner: right },
        stop,
      ];
    default:
      return [
        { choice: 'now', manner: right },
        { choice: 'wait', manner: { dreams: waits } },
        stop,
      ];
  }
}
