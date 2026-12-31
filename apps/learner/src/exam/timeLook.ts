// The colours of the time of an exam (C16, SWR-APP-250). It begins green, goes
// over yellow and orange as a traffic light does, and ends in a strong red, as
// the PO asked on 2027-01-01. The digits stay black until three tenths of the
// time are left, and then go straight to red. The shares follow the exam's own
// time, so that a short exam and one with extended time change at the same
// pace.
import { colours } from '../design/tokens';
import { mixColours } from '../home/parts';

interface TimeLook {
  /** The digits, at 4.5 to 1 or more on the ground. */
  ink: string;
  /** What shows how much is left, such as the disc of the watch. */
  mark: string;
  /** What has gone. */
  track: string;
  ground: string;
}

/** The colour at a share of the time left, from all of it to none. The steps between them are clear, with nothing brown on the way. */
const marks: readonly (readonly [left: number, colour: string])[] = [
  [1, '#12a862'],
  [0.72, '#5dbb3a'],
  [0.5, '#f0c419'],
  [0.3, '#f78a1d'],
  [0.14, '#ea3a24'],
  [0, '#d90f1e'],
];

/** The share of the time left at which the digits start to redden, and the one at which they are a deep red. */
const redFrom = 0.3;
const deepAt = 0.2;

interface Digits {
  ink: string;
  ground: string;
}
const black: Digits = { ink: colours.text, ground: colours.surface };
/** A deep red, whose hue leans to crimson, because a dark red that leans to orange looks brown. */
const deepRed: Digits = { ink: '#8c1526', ground: '#fdf4f3' };
/** The clearest red that is still easy to read. */
const red: Digits = { ink: '#d3161f', ground: '#fde8e6' };

function markAt(share: number): string {
  const under = marks.findIndex(([left]) => left <= share);
  const [left, colour] = marks[under] ?? [0, red.ink];
  const [more, over] = marks[under - 1] ?? [left, colour];
  return more === left ? colour : mixColours(colour, over, (share - left) / (more - left));
}

/** The digits at `at`, from 0 to 1, on the way from one look to another. */
const between = (from: Digits, to: Digits, at: number): Digits => ({
  ink: mixColours(from.ink, to.ink, at),
  ground: mixColours(from.ground, to.ground, at),
});

/** The colours of the time with a share of it left, from 1 to 0. */
export function timeLook(share: number): TimeLook {
  const mark = markAt(share);
  const digits =
    share >= redFrom
      ? black
      : share >= deepAt
        ? between(black, deepRed, (redFrom - share) / (redFrom - deepAt))
        : between(deepRed, red, (deepAt - share) / deepAt);
  return { ...digits, mark, track: mixColours(mark, '#ffffff', 0.76) };
}
