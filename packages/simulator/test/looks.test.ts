// What the looks of a driver show, and which of them came before a turn
// (EP-024). The numbers are advice and no rule: no provision names a mirror or
// the blind spot.
import { describe, expect, it } from 'vitest';

import { chainOf, lookTargets, shows, type Look, type LookTarget } from '../src/index.ts';

/** A car that drives north, in the middle of the world. */
const car = { x: 0, y: 0, angle: Math.PI / 2 };
/** Which looks show a place, so many metres to the right of the car and ahead of it. */
const seenAt = (right: number, ahead: number): readonly LookTarget[] =>
  lookTargets.filter((target) => shows(target, car, [right, ahead]));

describe('what a look shows', () => {
  it('has a car right behind in the rear mirror, and in no other look', () => {
    expect(seenAt(0, -15)).toEqual(['mirror']);
    expect(seenAt(0, 20)).toEqual(['ahead']);
  });

  it('has a cyclist beside the road in the mirror on that side, until they come so near that only the shoulder shows them', () => {
    const way = Array.from({ length: 60 }, (_, index) => seenAt(3.2, -24 + index * 0.4));
    const only = (target: LookTarget) =>
      way.filter((seen) => seen.length === 1 && seen[0] === target).length;
    expect(way[0]).toContain('sideRight');
    // Here no mirror shows them, and that is why one looks over the shoulder.
    expect(only('blindRight')).toBeGreaterThan(5);
    expect(way.flat()).not.toContain('sideLeft');
    expect(way.flat()).not.toContain('blindLeft');
  });

  it('is the same on both sides, but for the road ahead, which the driver sees from the left seat', () => {
    const beside = (right: number, ahead: number) =>
      seenAt(right, ahead).filter((target) => target !== 'ahead');
    for (let ahead = -24; ahead < 24; ahead += 1.5) {
      const right = beside(4, ahead).map((target) => target.replace('Right', 'Left'));
      expect(beside(-4, ahead).sort()).toEqual(right.sort());
    }
  });
});

describe('the chain before a turn', () => {
  const looks: readonly Look[] = [
    { at: 'mirror', from: 2, until: 3 },
    { at: 'sideRight', from: 3.4, until: 4 },
    { at: 'blindRight', from: 4.5, until: 5.5 },
  ];
  const done = (chain: ReturnType<typeof chainOf>) =>
    chain.filter(({ at }) => at !== undefined).map(({ link }) => link);

  it('is whole when every look came before the turn signal, and that before the car moved', () => {
    const chain = chainOf({ side: 'right', signals: 6, moves: 9 }, looks);
    expect(done(chain)).toEqual(['mirror', 'side', 'blind', 'signal']);
    expect(chain.map(({ at }) => at)).toEqual([2, 3.4, 4.5, 6]);
  });

  it('leaves out a look that came after the turn signal, or long before', () => {
    expect(done(chainOf({ side: 'right', signals: 4.2, moves: 9 }, looks))).toEqual([
      'mirror',
      'side',
      'signal',
    ]);
    expect(done(chainOf({ side: 'right', signals: 15.2, moves: 16 }, looks))).toEqual([
      'blind',
      'signal',
    ]);
  });

  it('leaves out the looks to the other side, and a turn signal that never came or came too late', () => {
    expect(done(chainOf({ side: 'left', signals: 6, moves: 9 }, looks))).toEqual([
      'mirror',
      'signal',
    ]);
    expect(done(chainOf({ side: 'right', moves: 9 }, looks))).toEqual(['mirror', 'side', 'blind']);
    expect(done(chainOf({ side: 'right', signals: 9.5, moves: 9 }, looks))).not.toContain('signal');
  });
});
