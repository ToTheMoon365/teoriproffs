// Passes on what a finger says (EP-024): the first word at once, and then no more
// often than the page can draw. The last word always comes through, also when the
// finger lies still and says nothing more.
export interface Evenly {
  readonly says: (value: number, tells: (value: number) => void) => void;
  /** The finger is gone, and nobody waits for its last word any longer. */
  readonly ends: () => void;
}

/** So many milliseconds are between two words at least. */
export function evenly(every: number): Evenly {
  let last: (() => void) | undefined;
  let waits: ReturnType<typeof setTimeout> | undefined;
  const passes = () => {
    waits = undefined;
    if (last === undefined) return;
    const tells = last;
    last = undefined;
    tells();
    waits = setTimeout(passes, every);
  };
  return {
    says: (value, tells) => {
      last = () => {
        tells(value);
      };
      if (waits === undefined) passes();
    },
    ends: () => {
      clearTimeout(waits);
      passes();
      clearTimeout(waits);
      waits = undefined;
    },
  };
}
