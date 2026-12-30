// How the car turned by what the phone felt (EP-024), held against the road and
// against the headings of its places, which are some degrees wrong as in a town.
import { describe, expect, it } from 'vitest';

import { turningOf, type Felt, type Heading } from '../src/route/turning.ts';
import { must } from './must.ts';

const degree = Math.PI / 180;
const lasts = 300;
/** Which way a road goes that winds to and fro, in radians. */
const bearing = (at: number) => 0.6 * Math.sin(at / 25);

/** The same numbers around zero for each seed, as one can expect them of a normal error of 1. */
function errors(seed: number): () => number {
  let state = seed;
  const next = () => {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    return state / 2 ** 31;
  };
  return () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
}

/** A drive of five minutes, with how wrong the road and the headings are at a moment, in degrees. */
function headings(road: () => number, phone: () => number): readonly Heading[] {
  return Array.from({ length: lasts }, (_, at) => ({
    at,
    speed: 14,
    road: bearing(at) + road() * degree,
    phone: bearing(at) + phone() * degree,
  }));
}

/** What a phone feels five times a second, when it says so much a second without a turn and lies so wrong in the car. */
function feeling(zero: number, sways: (at: number) => number = () => 0): readonly Felt[] {
  const turned = (at: number) => bearing(at) + sways(at) * degree;
  return Array.from({ length: 5 * lasts }, (_, i) => ({
    at: i / 5,
    turned: turned(i / 5) - turned((i - 1) / 5) + zero / 5,
  }));
}

/** How far it is from the truth how the car turned from one moment to another, in degrees. */
function wrongOver(turning: ReturnType<typeof turningOf>, from: number, to: number): number {
  const says = must(must(turning)(to)) - must(must(turning)(from));
  return Math.abs(says - (bearing(to) - bearing(from))) / degree;
}

describe('TC-APP-456 how the car turned', () => {
  it('knows it over four minutes, although a turn of a few seconds says little of where the zero is', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const error = errors(seed);
      const both = headings(
        () => 2 * error(),
        () => 2 * error(),
      );
      expect(wrongOver(turningOf(both, feeling(0.02)), 20, 260)).toBeLessThan(6);
    }
  });

  it('believes the phone where only one of the road and the headings agrees with it', () => {
    const astray = errors(7);
    const [fine, poor] = [() => 0, () => 15 * astray()];
    for (const both of [headings(fine, poor), headings(poor, fine)]) {
      expect(wrongOver(turningOf(both, feeling(-0.01)), 20, 260)).toBeLessThan(6);
    }
  });

  it('does not believe a phone that sways some degrees in a hand', () => {
    const inHand = feeling(0, (at) => 6 * Math.sin(at / 1.3));
    const fine = () => 0;
    expect(turningOf(headings(fine, fine), inHand)).toBeUndefined();
  });
});
