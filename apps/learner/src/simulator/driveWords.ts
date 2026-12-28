// What the app says in a drive: the teacher's lines (SWR-APP-420), what one can
// do in the list (SWR-APP-435), and what the teacher saw (SWR-APP-428). The
// engine says what it is, and the interface texts have the words. A car is
// called by its colour, because the learner sees many at a time (SWR-APP-424).
// A motorway has words of its own (roadWords.ts).
import type { SourceReference } from '@teoriproffs/content-schema';
import {
  asksFor,
  calledOf,
  colours,
  exitsFrom,
  learnersRoad,
  provisionOfRemark,
  type Called,
  type Choice,
  type Colour,
  type Decision,
  type Help,
  type Judged,
  type Line,
  type Road,
} from '@teoriproffs/simulator';
import type { TFunction } from 'i18next';

import type { Decided, Ending, ListChoice, SaidLine, Seen } from './ride';
import { exitName } from './situationWords';

const exits = exitsFrom(learnersRoad);
/** The learner's own road is the last one out, and has no number: one turns back there. */
const isOwn = (exit: number): boolean => exit === exits.length;

/** What someone in a drive is called at the start of a sentence, or inside one. */
export function nameOf(t: TFunction, who: string, form: 'names' | 'inside' = 'names'): string {
  const called = calledOf(who);
  const colour = colours.find((one) => one === called);
  return colour === undefined
    ? t(`simulator.${form}.${called as Exclude<Called, Colour>}`)
    : t(`simulator.driving.cars.${form}.${colour}`);
}

/** All that the app says in a drive. A drive in a roundabout and one on a road have words for what can happen in them. */
export interface TeachersWords {
  /** What the teacher asks for when the drive begins. */
  readonly asks: SaidLine;
  /** What the teacher says now. */
  line(line: SaidLine): string;
  /** Who comes where the learner has to decide, or what happens there. */
  decides(decided: Decided): string;
  /** What one can do there. */
  choice(choice: ListChoice, who?: string): string;
  /** What the teacher saw, in one sentence. */
  saw(seen: Seen, ending: Ending): string;
  /** The provision behind it. To take another way than the one that was asked for breaks none. */
  source(seen: Seen): SourceReference | undefined;
}

export class DriveWords implements TeachersWords {
  readonly asks: Line;
  private readonly t: TFunction;
  /** The number of the road that the teacher asks for. */
  private readonly exit: number;

  /** @param to The road that the teacher asks for. */
  constructor(t: TFunction, { to, help }: { readonly to: Road; readonly help: Help }) {
    this.t = t;
    this.exit = exits.indexOf(to) + 1;
    this.asks = asksFor(to, learnersRoad, help);
  }

  line({ says, who }: Line): string {
    const { t } = this;
    if (says === 'takeExit')
      return t('simulator.driving.says.takeExit', { exit: exitName(t, this.exit) });
    // Those who walk have no name in the words, because there can be more than one.
    if (who === undefined || says === 'letWalk') return t(`simulator.driving.says.${says}`);
    return t(`simulator.driving.says.${says}`, {
      who: nameOf(t, who, says === 'giveWay' ? 'inside' : 'names'),
    });
  }

  /** Who comes there, or which way it is when that is what there is to decide. */
  decides({ decides, who }: Decision): string {
    const { t, exit } = this;
    if (decides === 'signal') {
      return isOwn(exit)
        ? t('simulator.driving.decides.back')
        : t('simulator.driving.decides.exit', { exit: exitName(t, exit) });
    }
    if (decides === 'walks') return t('simulator.driving.decides.walks');
    return t(
      `simulator.driving.decides.${decides}`,
      who === undefined ? {} : { who: nameOf(t, who) },
    );
  }

  choice(choice: Choice, who?: string): string {
    const { t, exit } = this;
    if (choice === 'signalAfter') {
      return t('simulator.driving.choices.signalAfter', {
        exit: exitName(t, Math.max(1, exit - 1)),
      });
    }
    const bike = who !== undefined && calledOf(who) === 'bike';
    return t(`simulator.driving.choices.${choice}`, bike ? { context: 'bike' } : {});
  }

  saw({ subject, why, who }: Judged, { ring }: Ending): string {
    const { t } = this;
    const { took, laps, stoodFor } = ring ?? { took: 0, laps: 0, stoodFor: 0 };
    if (subject === 'exit') {
      if (why !== 'other') return t(`simulator.driving.saw.exit.${why}`);
      return isOwn(took)
        ? t('simulator.driving.saw.exit.back')
        : t('simulator.driving.saw.exit.other', { exit: exitName(t, took) });
    }
    if (subject === 'walkers') return t(`simulator.driving.saw.walkers.${why}`);
    const named = who === undefined ? {} : { who: nameOf(t, who) };
    switch (subject) {
      case 'yielding':
        return t(`simulator.driving.saw.yielding.${why}`, named);
      case 'signals':
        return why === 'forgot'
          ? t('simulator.driving.saw.signals.forgot', { count: laps })
          : t(`simulator.driving.saw.signals.${why}`);
      case 'flow':
        return why === 'stood'
          ? t('simulator.driving.saw.flow.stood', { count: stoodFor })
          : t(`simulator.driving.saw.flow.${why}`, named);
    }
  }

  source({ subject }: Judged): SourceReference | undefined {
    return subject === 'exit' ? undefined : provisionOfRemark[subject];
  }
}

/** How a drive went, as its heading says it (SWR-APP-429). */
export type Outcome = 'good' | 'help' | 'miss' | 'braked';

export function outcomeOf({ by, judged }: Ending): Outcome {
  if (by === 'stopped') return 'braked';
  if (judged.some(({ grade }) => grade === 'miss')) return 'miss';
  return judged.some(({ grade }) => grade === 'help') ? 'help' : 'good';
}

/**
 * What the page says of a drive: what was not so good, with the faults first,
 * and what went well. After the teacher's brake only the fault counts, because
 * the drive never came to the rest. That the learner drove out where the
 * teacher asked is seen, so it is not named (D-213).
 */
export function remarksOf({ by, judged }: Ending): { rest: Seen[]; well: Seen[] } {
  const miss = judged.filter(({ grade }) => grade === 'miss');
  if (by === 'stopped') return { rest: miss, well: [] };
  return {
    rest: [...miss, ...judged.filter(({ grade }) => grade === 'help')],
    well: judged.filter(({ subject, grade }) => grade === 'good' && subject !== 'exit'),
  };
}
