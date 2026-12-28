// The drives with one goal each that the sketch of Övningskörning can prepare
// (EP-024, WP-128): what the learner does and what the one beside them does,
// step by step. Each step names the provision that it rests on. A step without
// one is advice, and the page says so (D-230). The steps of the two in traffic
// are those of the simulator's own films (packages/simulator/src/introductions.ts).
import oneLane from '../../assets/situations/se-b-situation-one-lane-1.webp';
import rightTurn from '../../assets/situations/se-b-situation-right-turn-1.webp';

import { stages, type MomentId } from './stages';

const trafikforordningen = { name: 'Trafikförordningen', number: '1998:1276' } as const;
const korkortsforordningen = { name: 'Körkortsförordningen', number: '1998:980' } as const;

/** The provisions that a step rests on. None means that it is advice. */
export type Law = readonly {
  readonly name: string;
  readonly number: string;
  readonly section: string;
}[];
const rules = (...sections: readonly string[]): Law =>
  sections.map((section) => ({ ...trafikforordningen, section }));
/** Who has the supervision counts as the driver, and says stop in time. */
const supervises: Law = [{ ...korkortsforordningen, section: '4 kap. 7 §' }];
const advice: Law = [];

/** Who one is in the car: the learner who drives, or the supervisor beside them. */
export const seats = ['you', 'them'] as const;
export type Seat = (typeof seats)[number];

/** Where the words of a step are, and what they rest on from each of the two seats. */
const step = <const Words extends string>(words: Words, you: Law, them: Law) => ({
  words,
  law: { you, them },
});

export const passes = [
  {
    moment: 'seat',
    picture: stages[0].picture,
    replay: false,
    steps: [
      step('driving.passes.seat.round', advice, advice),
      step('driving.passes.seat.chair', advice, advice),
      step('driving.passes.seat.mirrors', advice, advice),
      step('driving.passes.seat.belt', rules('4 kap. 10 §'), rules('4 kap. 10 §')),
    ],
  },
  {
    moment: 'turn',
    picture: rightTurn,
    replay: true,
    steps: [
      step('driving.passes.turn.look', rules('3 kap. 26 §'), advice),
      step('driving.passes.turn.signal', rules('3 kap. 26 §', '3 kap. 65 §'), rules('3 kap. 65 §')),
      step('driving.passes.turn.walks', rules('3 kap. 61 §'), supervises),
      step('driving.passes.turn.go', rules('3 kap. 26 §'), rules('3 kap. 26 §')),
    ],
  },
  {
    moment: 'ring',
    picture: oneLane,
    replay: false,
    steps: [
      step('driving.passes.ring.slow', rules('3 kap. 22 §'), advice),
      step('driving.passes.ring.wait', rules('3 kap. 22 §'), supervises),
      step('driving.passes.ring.in', rules('3 kap. 43 §'), rules('3 kap. 43 §')),
      step('driving.passes.ring.signal', rules('3 kap. 65 §'), rules('3 kap. 65 §')),
      step('driving.passes.ring.walks', rules('3 kap. 61 §'), rules('3 kap. 61 §')),
    ],
  },
] as const satisfies readonly {
  readonly moment: MomentId;
  /** The moment as a small world, as the simulator has it. */
  readonly picture: (typeof stages)[0]['picture'];
  /** Whether the sketch has a replay of it. */
  readonly replay: boolean;
  readonly steps: readonly ReturnType<typeof step>[];
}[];

export type Pass = (typeof passes)[number];

export const passOn = (moment: Pass['moment']): Pass =>
  passes.find((pass) => pass.moment === moment) ?? passes[0];
