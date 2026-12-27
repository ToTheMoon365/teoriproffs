// The line that a road follows. Everything on the road has its place by how far
// along the line it is, `s`, and how far to the left of it, `d`, in metres. So
// a car that keeps its lane goes along, and one that changes lanes goes aside.
import { clamp, mix } from '../geometry.ts';
import type { Place, Track } from '../way.ts';

/** What a road bends at places along it, in 1/m and above zero to the left. Between two places it changes evenly. */
export type Bends = readonly (readonly [s: number, bend: number])[];

/** The value at a place, evenly between the two places round it, and the same before the first and after the last. */
export function between(
  values: readonly (readonly [at: number, value: number])[],
  at: number,
): number {
  let before = values[0];
  if (before === undefined) return 0;
  for (const next of values) {
    if (at < next[0]) {
      return before === next
        ? next[1]
        : mix(before[1], next[1], (at - before[0]) / (next[0] - before[0]));
    }
    before = next;
  }
  return before[1];
}

export class Line implements Track {
  /** How long it is, in metres. */
  readonly length: number;
  private readonly bends: Bends;
  private readonly xs: number[] = [];
  private readonly ys: number[] = [];
  private readonly angles: number[] = [];

  /** It begins in the middle of the world and goes north. */
  constructor(length: number, bends: Bends) {
    this.length = Math.round(length);
    this.bends = bends;
    let [x, y, angle] = [0, 0, Math.PI / 2];
    for (let s = 0; s <= this.length; s += 1) {
      this.xs.push(x);
      this.ys.push(y);
      this.angles.push(angle);
      const next = angle + between(bends, s + 0.5);
      x += Math.cos((angle + next) / 2);
      y += Math.sin((angle + next) / 2);
      angle = next;
    }
  }

  /** The place so far along the line and so far to the left of it. Beyond its ends it goes straight on. */
  at(s: number, d = 0): Place {
    const { xs, ys, angles, length } = this;
    const index = clamp(Math.floor(s), 0, length - 1);
    const part = s - index;
    const angle = mix(angles[index]!, angles[index + 1]!, clamp(part, 0, 1));
    const beyond = s < 0 ? s : Math.max(0, s - length);
    const on = clamp(part, 0, 1);
    return {
      x: mix(xs[index]!, xs[index + 1]!, on) + Math.cos(angle) * beyond - Math.sin(angle) * d,
      y: mix(ys[index]!, ys[index + 1]!, on) + Math.sin(angle) * beyond + Math.cos(angle) * d,
      angle,
      bend: beyond === 0 ? between(this.bends, s) : 0,
    };
  }

  /** The same line for those who come the other way: it begins where this one ends. */
  back(): Track {
    return {
      length: this.length,
      at: (metres) => {
        const place = this.at(this.length - metres);
        return { ...place, angle: place.angle + Math.PI, bend: -place.bend };
      },
    };
  }
}
