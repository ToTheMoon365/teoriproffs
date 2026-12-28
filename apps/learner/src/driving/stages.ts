// The order in which one learns to drive, under the replay on the page of
// Övningskörning (EP-024, WP-128): six stages from an empty car park to a
// slippery road, with the 30 moments that the two of them practise. The basics
// come first and the dangerous last (D-230). Transportstyrelsen gives the same
// advice: no traffic before the learner handles the car, and no darkness and no
// slippery road before the learner is ready for them. How far the learner has
// come is made up.
import country from '../../assets/driving/stage-country.webp';
import dark from '../../assets/driving/stage-dark.webp';
import ice from '../../assets/driving/stage-ice.webp';
import manoeuvre from '../../assets/driving/stage-manoeuvre.webp';
import motorway from '../../assets/driving/stage-motorway.webp';
import town from '../../assets/driving/stage-town.webp';
import { meaningColours } from '../design/tokens';

export const stages = [
  {
    id: 'manoeuvre',
    picture: manoeuvre,
    moments: ['seat', 'start', 'crawl', 'brake', 'hill', 'park'],
  },
  {
    id: 'town',
    picture: town,
    moments: [
      'place',
      'fromRight',
      'yield',
      'mainRoad',
      'turn',
      'people',
      'ring',
      'lights',
      'lanes',
    ],
  },
  {
    id: 'country',
    picture: country,
    moments: ['speed', 'slow', 'rail', 'left', 'overtake'],
  },
  { id: 'motorway', picture: motorway, moments: ['on', 'off', 'apart', 'overtakeFast'] },
  { id: 'dark', picture: dark, moments: ['beams', 'meet', 'wild'] },
  { id: 'ice', picture: ice, moments: ['course', 'stop', 'bends'] },
] as const;

export type Stage = (typeof stages)[number];
export type MomentId = Stage['moments'][number];

/** How the learner drove a moment, as each of the two says it, from the least to the most alone. */
export const grades = ['helped', 'reminded', 'alone'] as const;
export type Grade = (typeof grades)[number];

/**
 * How a moment stands: new, as it went the last time, alone once, or done. It is
 * done when both have said alone after two drives. The phone never decides it.
 */
export type Stand = 'new' | 'helped' | 'reminded' | 'once' | 'done';

/** How much of its symbol each one fills, as a ring fills (C33), and in which colour. */
export const standLooks: Readonly<Record<Stand, { fill: number; colour: string }>> = {
  new: { fill: 0, colour: meaningColours.quiet.mark },
  helped: { fill: 0.25, colour: meaningColours.gap.mark },
  reminded: { fill: 0.5, colour: meaningColours.gap.mark },
  once: { fill: 0.75, colour: meaningColours.good.mark },
  done: { fill: 1, colour: meaningColours.good.mark },
};

/** How a moment stands after a drive, on which the two may see it differently. The lower of their answers counts. */
export function standAfter(before: Stand, mine: Grade, theirs: Grade): Stand {
  const lower = grades[Math.min(grades.indexOf(mine), grades.indexOf(theirs))] ?? 'helped';
  if (lower !== 'alone') return lower;
  return before === 'once' || before === 'done' ? 'done' : 'once';
}

export const stageOf = (moment: MomentId): Stage =>
  stages.find(({ moments }) => (moments as readonly MomentId[]).includes(moment)) ?? stages[0];

/** The exercise in the simulator that shows a moment, for the moments that have one today. */
export const exercises: Readonly<Partial<Record<MomentId, string>>> = {
  fromRight: 'no-signs',
  yield: 'give-way',
  mainRoad: 'main-road',
  turn: 'right-turn',
  people: 'walkers',
  ring: 'one-lane',
  speed: 'bend',
  slow: 'slow-vehicles',
  rail: 'railway',
  left: 'country-left-turn',
  overtake: 'overtaking',
  on: 'joining',
  off: 'leaving',
  apart: 'distance',
  overtakeFast: 'changing-lanes',
  wild: 'animals',
};
