// A turn to the right, driven again with the looks of the learner (EP-024). By
// trafikförordningen, chapter 3, section 26, one turns only when that does not
// put those at risk who drive in the same direction, and by section 61 one
// lets those pass who cycle over the road that one turns into.
import { describe, expect, it } from 'vitest';

import { cyclist, poseOf, Replay, replayPlace, crossingOf, type Look } from '../src/index.ts';
import { must } from './must.ts';

const all: readonly Look[] = [
  { at: 'mirror', from: 2.4, until: 3.3 },
  { at: 'sideRight', from: 3.7, until: 4.6 },
  { at: 'blindRight', from: 4.9, until: 5.9 },
  { at: 'blindRight', from: 8.5, until: 9.5 },
];
const mirrorOnly: readonly Look[] = [{ at: 'mirror', from: 3, until: 4 }];

/** The least between the middles of the two, and who was first where their ways meet. */
function meeting(replay: Replay) {
  const [car, bike] = replay.turn.movers;
  const { passage, half } = crossingOf(replayPlace);
  const over = (from: number, to: number, now: number) => now > from && now < to;
  let least = Infinity;
  let first: string | undefined;
  for (const { moments } of replay.shots) {
    const own = poseOf(must(car), must(moments[0]).at);
    const other = poseOf(must(bike), must(moments[1]).at);
    least = Math.min(least, Math.hypot(own.x - other.x, own.y - other.y));
    if (over(passage.from, passage.to, own.x)) first ??= 'car';
    if (over(passage.from, passage.to, other.x) && Math.abs(other.y) < half) first ??= cyclist;
  }
  return { least, first };
}

describe('the replay of a turn to the right', () => {
  it('lets the cyclist go first when the learner looked, and turns after them', () => {
    const replay = new Replay(all, { there: true });
    expect(replay.turn.ended).toBe('turned');
    const { least, first } = meeting(replay);
    expect(first).toBe(cyclist);
    expect(least).toBeGreaterThan(2.5);
    // The arrow comes after the last of the three looks, and the turn after the arrow.
    const { signals, moves } = replay.turn;
    expect(must(signals)).toBeGreaterThan(5.85);
    expect(must(moves)).toBeGreaterThan(must(signals) + 2);
  });

  it('stops before the two meet when the eyes never came to the side where the cyclist is', () => {
    const replay = new Replay(mirrorOnly, { there: true });
    expect(replay.turn.ended).toBe('stopped');
    expect(replay.shots.some(({ found }) => found)).toBe(false);
    expect(meeting(replay).least).toBeGreaterThan(1.2);
    expect(replay.turn.chain.filter(({ at }) => at === undefined).map(({ link }) => link)).toEqual([
      'side',
      'blind',
    ]);
  });

  it('turns without a stop when nobody is there, whatever the learner looked at', () => {
    const alone = new Replay(mirrorOnly, { there: false });
    expect(alone.turn.ended).toBe('turned');
    // The same drive with somebody there goes on as it did, because the car never knew.
    const blind = new Replay(all, { there: true, blind: true });
    const without = new Replay(all, { there: false });
    for (const second of [2, 5, 8, 10]) {
      expect(must(blind.at(second).moments[0]).at).toBeCloseTo(
        must(without.at(second).moments[0]).at,
        6,
      );
    }
  });

  it('has nobody jump between two pictures', () => {
    const replay = new Replay(all, { there: true });
    for (let now = 0; now < replay.seconds - 0.05; now += 0.05) {
      const [before, after] = [replay.at(now), replay.at(now + 0.05)];
      for (const [who, { at }] of before.moments.entries()) {
        const moved = must(after.moments[who]).at - at;
        expect(moved).toBeGreaterThanOrEqual(0);
        expect(moved).toBeLessThan(0.05 * 8);
      }
    }
  });
});
