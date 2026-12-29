// The fingers on the map while the film moves it (EP-024). The film puts the map
// at every picture, and at each of them the library's own hands let go. So as
// soon as a finger lies on the map, the film holds still, until the finger has
// taken the map away from the car or is gone. Two fingers bring the film nearer
// or farther away, and the car stays where it is in the picture.
import type { Map as MapView } from 'maplibre-gl';

interface Film {
  /** Whether the film moves the map now. */
  readonly moves: () => boolean;
  /** A finger lies on the map, or no longer. */
  readonly holds: (on: boolean) => void;
  /** Nearer by so many steps of the zoom, or farther away. */
  readonly nears: (by: number) => void;
}

/** Two taps so near each other, in milliseconds and in dp, are one wish to come nearer. */
const twice = { within: 320, near: 32 };

/** Whether two fingers have the film now. */
export function handsOn(map: MapView, film: Film): () => boolean {
  const box = map.getCanvasContainer();
  let apart: number | undefined;
  let tapped = { at: 0, x: 0, y: 0 };
  box.addEventListener(
    'touchstart',
    ({ touches, timeStamp }) => {
      if (!film.moves()) return;
      const [one, other] = touches;
      if (one === undefined) return;
      if (other !== undefined) {
        apart = far(one, other);
        map.stop();
        film.holds(false);
        return;
      }
      film.holds(true);
      const { clientX: x, clientY: y } = one;
      const isAgain = Math.hypot(x - tapped.x, y - tapped.y) < twice.near;
      if (isAgain && timeStamp - tapped.at < twice.within) film.nears(1);
      tapped = { at: timeStamp, x, y };
    },
    { passive: true },
  );
  box.addEventListener(
    'touchmove',
    ({ touches: [one, other] }) => {
      if (apart === undefined || one === undefined || other === undefined) return;
      const now = far(one, other);
      film.nears(Math.log2(now / apart));
      apart = now;
    },
    { passive: true },
  );
  for (const event of ['touchend', 'touchcancel'] as const) {
    box.addEventListener(event, ({ touches }) => {
      if (touches.length < 2) apart = undefined;
      if (touches.length === 0) film.holds(false);
    });
  }
  // A mouse holds it in the same way.
  box.addEventListener('mousedown', () => {
    if (film.moves()) film.holds(true);
  });
  window.addEventListener('mouseup', () => {
    film.holds(false);
  });
  return () => apart !== undefined;
}

const far = (one: Touch, other: Touch) =>
  Math.max(Math.hypot(one.clientX - other.clientX, one.clientY - other.clientY), 1);
