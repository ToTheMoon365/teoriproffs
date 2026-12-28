// Those who walk in the drives through a roundabout. In some drives somebody
// walks over the road where the learner drives in or out, just as the car comes
// (3 kap. 61 §), and in every drive a few walk along the pavements. Like the
// traffic they are the same each time for a seed, and others for another one.
import { random } from './random.ts';
import { exitsFrom, learnersRoad as own, type Road } from './scene.ts';
import type { Spot, WalkerLooks, WalkerPlan } from './walkers.ts';

/** Where somebody walks over the learner's road in a drive: on the way in, on the way out, or both. */
export const walkedWays = ['in', 'out', 'both'] as const;
export type WalkedWay = (typeof walkedWays)[number];

/** On the pavement of a road, over the road, and back on its other side. `from` is the side where they begin, 1 to the right of who drives in. */
export const overTheRoad = (road: Road, from: 1 | -1): readonly Spot[] =>
  (
    [
      [62, 6.5],
      [44, 6.5],
      [29, 7.7],
      [20.4, 7.7],
      [20.4, -7.7],
      [29, -7.7],
      [44, -6.5],
      [62, -6.5],
    ] as const
  ).map(([out, aside]): Spot => [road, out, aside * from]);

/** On the pavement of a road, round the corner and out along the next road. */
const roundTheCorner = (road: Road, next: Road): readonly Spot[] => [
  [road, 62, 6.5],
  [road, 44, 6.5],
  [road, 29, 7.7],
  [next, 29, -7.7],
  [next, 44, -6.5],
  [next, 62, -6.5],
];

/**
 * Where those who walk over the learner's road stand until the car comes, in metres before the kerb,
 * and how far the car then has left to where it stops for them. So the learner always has time to stop
 * softly, and the others who pass while they stand need not mind them. Whoever comes from the other side
 * has the island between the two ways to walk to first, so they begin earlier: on the way in they are on
 * the road when the drive begins.
 */
const near = { in: { from: 1.9, when: 34 }, out: { from: 3, when: 31 } } as const;
const far = { from: 3, when: 50 } as const;
/** So long ago they stepped out then, in seconds. */
const steppedOut = 1.1;
/** By the first road out the car is there so soon that they begin when it drives over the line. */
const atOnce = { from: 2.4, when: 21 } as const;

/** Who walks over the road: one or two of them, who go beside each other. */
const groups: readonly (readonly WalkerLooks[])[] = [
  ['woman', 'child'],
  ['man'],
  ['woman'],
  ['man', 'child'],
  ['woman', 'man'],
];

/** Everyone who walks in a drive in which the learner is to drive out by the road `to`. */
export function ringWalkers(
  { to, walks }: { readonly to: Road; readonly walks?: WalkedWay | undefined },
  seed: number,
): readonly WalkerPlan[] {
  const chance = random(seed * 6271 + 5);
  const plans: WalkerPlan[] = [];
  const add = (looks: WalkerLooks, plan: Omit<WalkerPlan, 'id' | 'looks'>): void => {
    plans.push({ id: `${looks}-${String(plans.length)}`, looks, ...plan });
  };
  const exits = exitsFrom(own);
  for (const way of ['in', 'out'] as const) {
    if (walks !== way && walks !== 'both') continue;
    const road = way === 'in' ? own : to;
    const first = way === 'out' && road === exits[0];
    // By the first two roads out there is no time to walk over the other half of the road first, and on the
    // learner's own road somebody who comes behind the learner is on that half.
    const beside = (way === 'out' && road !== exits[2]) || chance() < 0.6;
    const lane = way === 'in' ? 1 : -1;
    const from = beside ? lane : (-lane as 1 | -1);
    const comes = first ? atOnce : beside ? near[way] : far;
    const group = groups[Math.floor(chance() * groups.length)]!;
    const pace = 1.3 + 0.15 * chance();
    group.forEach((looks, index) => {
      add(looks, {
        goes: overTheRoad(road, from),
        over: { road, from },
        ...(way === 'in' && !beside
          ? { steps: 0.3 * index - steppedOut }
          : { comes: { way, when: comes.when, from: comes.from + 0.35 * index } }),
        pace,
        beside: 0.62 * index,
      });
    });
  }
  // Two more walk along the pavements, where they meet nobody who drives.
  const corners = exits.map((road, index) => [road, exits[(index + 1) % exits.length]!] as const);
  const begins = Math.floor(chance() * corners.length);
  for (const index of [0, 1]) {
    const [road, next] = corners[(begins + 2 * index) % corners.length]!;
    const goes = roundTheCorner(road, next);
    add(index === 0 ? 'man' : 'woman', {
      goes: chance() < 0.5 ? goes : [...goes].reverse(),
      at: 14 + 16 * chance(),
      pace: 1.2 + 0.25 * chance(),
    });
  }
  return plans;
}
