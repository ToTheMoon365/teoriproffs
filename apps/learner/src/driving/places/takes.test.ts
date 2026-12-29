// A take of a place teaches with everything that one sees in it, so it is held to
// what the words beside it teach: a moment for each step, the looks before the
// signal (D-225), and nobody who drives into anybody.
import { describe, expect, test } from '@jest/globals';

import { must } from '../../test/must';
import { stepsAt } from '../route/knowHow';
import { met } from '../route/signs';

import { filmsAt, grounds, spriteOf, type Moves } from './film';

const takes = met.flatMap((kind) => {
  const film = filmsAt[kind];
  return film === undefined ? [] : [{ kind, film }];
});

describe.each(takes)('TC-APP-435 the take of $kind', ({ kind, film }) => {
  const me = must(film.movers.at(-1));
  const everybody = [...film.movers, ...(film.people ?? [])];

  test('has a ground and a moment for each step of the words', () => {
    expect(grounds[kind]).toBeDefined();
    expect(film.starts).toHaveLength(stepsAt[kind].length);
    expect(film.starts[0]).toBe(0);
    expect([...film.starts, film.time]).toEqual(rising([...film.starts, film.time]));
  });

  test('knows where everybody is at each of its moments', () => {
    for (const { at, x, y, turn } of everybody) {
      expect(at).toEqual(rising(at));
      expect([x.length, y.length, turn.length]).toEqual([at.length, at.length, at.length]);
    }
    expect([me.at[0], me.at.at(-1)]).toEqual([0, film.time]);
  });

  test('shows the looks before it signals', () => {
    for (const way of ['left', 'right'] as const) {
      const first = me[way]?.[0];
      if (first === undefined) continue;
      const seen = film.looks.filter(({ until }) => until <= first).map(({ to }) => to);
      expect(seen).toEqual(expect.arrayContaining(['rear', `${way}Mirror`]));
    }
  });

  test('has nobody who runs into anybody', () => {
    for (let moment = 0; moment <= film.time; moment += 100) {
      const rooms = [
        ...film.movers.map((mover) => roomOf(mover, moment, sizeOf(spriteOf(mover.is).box))),
        ...(film.people ?? []).map((person) => roomOf(person, moment, [8, 10])),
      ];
      const own = must(rooms[film.movers.length - 1]);
      const met = rooms.filter((room) => room !== own && touch(room, own));
      expect({ moment, met }).toEqual({ moment, met: [] });
    }
  });
});

const rising = (values: readonly number[]) =>
  [...new Set(values)].sort((one, other) => one - other);

type Point = readonly [number, number];
/** How long and wide somebody is, without the air round the picture. */
const sizeOf = ([, , width = 0, height = 0]: readonly number[]): Point => [width - 5, height - 5.6];

/** The corners of somebody at a moment. */
function roomOf({ at, x, y, turn }: Moves, moment: number, [long, wide]: Point): readonly Point[] {
  const next = Math.min(
    Math.max(
      at.findIndex((one) => one >= moment),
      1,
    ),
    at.length - 1,
  );
  const [from, to] = [must(at[next - 1]), must(at[next])];
  const share = Math.min(Math.max((moment - from) / (to - from), 0), 1);
  const now = (values: readonly number[]) =>
    must(values[next - 1]) + share * (must(values[next]) - must(values[next - 1]));
  const angle = (now(turn) * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return (
    [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ] as const
  ).map(([along, across]) => {
    const [a, b] = [(along * long) / 2, (across * wide) / 2];
    return [now(x) + a * cos - b * sin, now(y) + a * sin + b * cos];
  });
}

/** Two rooms touch when no side of either has them on its two sides. */
const touch = (one: readonly Point[], other: readonly Point[]): boolean =>
  ![one, other].some((room) =>
    room.some((corner, i) => {
      const next = must(room[(i + 1) % room.length]);
      const side: Point = [next[1] - corner[1], corner[0] - next[0]];
      const far = (points: readonly Point[]) => points.map(([x, y]) => x * side[0] + y * side[1]);
      const [a, b] = [far(one), far(other)];
      return Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a);
    }),
  );
