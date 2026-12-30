// Where a driver shows the turn signal on a way (EP-024): in good time before a
// change of lanes, a turn, a slip road or the way out of a roundabout, and no
// longer than it takes (3 kap. 65 § trafikförordningen). No phone knows whether
// they signalled. This is how the car of the film shows that it is done.
import { stepAt, type Way } from './match.ts';
import type { Roads } from './pack.ts';
import type { Place } from './places.ts';

export interface Signal {
  /** Which of the ways it is on, and from where to where the lamps blink, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly to: number;
  readonly side: 'left' | 'right';
}

/** The law says "in good time" and gives no figure. Here it is so far before each of them, and the car is through so far after it, in metres. */
const metres = {
  before: { lanes: 70, turn: 45 },
  after: { turn: 12, ring: 10, slip: 35 },
  /** A signal comes on only when the car is past the crossroads before, or it would mislead the others. */
  past: 4,
} as const;
/** A road that lies so near the way straight ahead goes on where the learner turns off, in radians. */
const ahead = 0.5;

/** A place where a signal may belong, and from where to where, if it has one. */
interface Shown {
  readonly at: Pick<Place, 'way' | 'from' | 'to'>;
  readonly signal?: Pick<Signal, 'from' | 'to' | 'side'>;
}

/** Where on each way the turn signal is on, in the order of the drive. The film may also show the car going over to another lane where no place is, and that is signalled too. */
export function signalsOf(
  roads: Roads,
  ways: readonly Way[],
  places: readonly Place[],
  moves: readonly Signal[] = [],
): readonly Signal[] {
  return ways.flatMap((way, index) => {
    let past = -Infinity;
    const shown = [
      ...places.filter((place) => place.way === index).map((place) => shownAt(roads, way, place)),
      ...moves.filter((move) => move.way === index).map((move) => changes(move, move.side)),
    ];
    const all: Signal[] = [];
    for (const { at, signal } of shown
      .filter((one) => one !== undefined)
      .sort((one, other) => one.at.from - other.at.from)) {
      if (signal !== undefined) {
        // Two of them may lie so near each other that the second comes at once.
        const from = Math.min(Math.max(signal.from, past), Math.max(at.from, signal.from));
        const last = all.at(-1);
        if (last?.side === signal.side && from <= last.to) {
          all[all.length - 1] = { ...last, to: Math.max(last.to, signal.to) };
        } else all.push({ way: index, ...signal, from });
      }
      past = Math.max(past, at.to + metres.past);
    }
    return all;
  });
}

const changes = ({ way, from, to }: Shown['at'], side: Signal['side']): Shown => ({
  at: { way, from, to },
  signal: { from: from - metres.before.lanes, to, side },
});

function shownAt(roads: Roads, way: Way, place: Place): Shown | undefined {
  const { from, to } = place;
  const { before, after } = metres;
  switch (place.kind) {
    case 'changesLane':
      return changes(place, place.side);
    case 'joins':
    case 'leaves': {
      const side = place.kind === 'joins' ? 'left' : 'right';
      const over = place.lane?.over;
      if (over !== undefined) return changes({ ...place, from: over.from, to: over.to }, side);
      // Nobody goes over to the side where the lane that leads on goes on with the road.
      if (place.kind === 'joins' && place.lane !== undefined) return { at: place };
      return {
        at: place,
        signal: { from: from - before.lanes, to: to + after.slip, side },
      };
    }
    case 'ring': {
      // Whoever leaves at the first road to the right shows it before the roundabout already.
      const isFirst = place.exit === 1 && place.turn === 'right';
      const begins = isFirst ? from - before.turn : passedIn(roads, way, place);
      return { at: place, signal: { from: begins, to: to + after.ring, side: 'right' } };
    }
    case 'crossroads': {
      if (place.turn === 'straight' || onlyBends(roads, way, place)) return { at: place };
      const side = place.turn === 'right' ? 'right' : 'left';
      return { at: place, signal: { from: from - before.turn, to: to + after.turn, side } };
    }
    default:
      return undefined;
  }
}

/** Where in a roundabout the car has passed the last road out before its own. A small one has no roads on the map, and there it is the middle. */
function passedIn(roads: Roads, way: Way, { from, to, size }: Place & { kind: 'ring' }): number {
  if (size === 'small') return (from + to) / 2;
  return way.steps.reduce((last, step, i) => {
    const ends = way.starts[i + 1] ?? 0;
    const isOut = roads
      .arms(roads.step(step).to)
      .some(({ road, out }) => out && roads.roads[road]?.ring === false);
    return ends > from && ends < to && isOut ? ends + metres.past : last;
  }, from);
}

/** Whether the learner only follows a street that bends, while another one meets it there. */
function onlyBends(
  roads: Roads,
  way: Way,
  { from, to, arms }: Place & { kind: 'crossroads' },
): boolean {
  const [here, next] = [from - 1, to + 1].map((along) => roads.roadOf(stepAt(way, along)).name);
  return (
    here !== undefined &&
    here !== '' &&
    here === next &&
    !arms.some((angle) => Math.abs(angle) < ahead)
  );
}
