// Which things of a long row are there at all (WP-258). The phone takes a while
// to put one up, so those that show are always there, and the next ones are put
// up one by one while nothing moves, so that they are ready when a finger comes.
import { useEffect, useRef, useState } from 'react';

/** In ms: how long nothing has moved when one more is put up, and how much longer after a finger, whose spring is still on its last points. */
const rest = 110;
const comesToRest = 200;
/** In ms: how long a row still moves after another thing has come to the front. */
const moves = 480;

/** The first and the last thing of a part of a row. */
export interface Near {
  from: number;
  to: number;
}

interface NearRequest {
  /** The thing in front as the page opens, and the part of the row that a thing belongs to, in which a finger stays. */
  start: number;
  partOf: (place: number) => Near;
  /** How many on each side of the one in front show, and how many are ready. */
  shows: number;
  ready: number;
  /** Whether they may be put up now. */
  rests: boolean;
}

export function useNear({ start, partOf, shows, ready, rests }: NearRequest) {
  const around = (place: number, beside: number): Near => {
    const { from, to } = partOf(place);
    return { from: Math.max(from, place - beside), to: Math.min(to, place + beside) };
  };
  const [there, setThere] = useState(() => around(start, shows));
  const [front, setFront] = useState(start);
  const moved = useRef(0);
  const wanted = around(front, ready);

  useEffect(() => {
    if (!rests || (there.from === wanted.from && there.to === wanted.to)) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const wait = (long: number) => {
      timer = setTimeout(() => {
        const left = rest - (Date.now() - moved.current);
        if (left > 0) {
          wait(left);
          return;
        }
        // One more after the front first, and then one before it. Those far behind go at once.
        setThere({
          from:
            there.from > wanted.from && there.to >= wanted.to
              ? there.from - 1
              : Math.max(there.from, wanted.from),
          to: there.to < wanted.to ? there.to + 1 : wanted.to,
        });
      }, long);
    };
    wait(rest);
    return () => {
      clearTimeout(timer);
    };
  }, [rests, there, wanted.from, wanted.to]);

  const part = partOf(front);
  return {
    /** The first and the last thing that are there, all of them in the part of the one in front. */
    there: { from: Math.max(there.from, part.from), to: Math.min(there.to, part.to) },
    /** Another thing is the nearest to the front now, while the row still moves. */
    passes: (now: number) => {
      moved.current = Date.now() + moves;
      const next = around(now, shows);
      setFront(now);
      setThere((range) =>
        range.from <= next.from && range.to >= next.to
          ? range
          : next.from > range.to + 1 || next.to < range.from - 1
            ? next
            : { from: Math.min(range.from, next.from), to: Math.max(range.to, next.to) },
      );
    },
    /** The row has come to rest. */
    settles: () => {
      moved.current = Date.now() + comesToRest;
    },
    /** A finger takes the row. */
    touches: () => {
      moved.current = Date.now() + 60_000;
    },
  };
}
