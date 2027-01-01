// Prov, the start of an exam and its result have the same stopwatch in the
// same place (WP-258). What stands round it on Prov goes out under the finger,
// and the page that comes over Prov at the same time waits for that. So the one
// page takes over from the other with only the watch on it, and nobody sees it.
import { native } from '../../part/motion';

/** In ms: how long everything round the watch takes to go out. */
export const awayTime = 170;

/**
 * How much shows of what the dial of Prov says. It goes out before an exam. A
 * result has the same score in the same place, so it puts that there again,
 * under itself, before it goes.
 */
export const dialOfProv = native(1);

let bareAt = 0;

/** What stands round the watch goes out from now on. */
export function clearsWatch(): void {
  bareAt = Date.now() + awayTime;
}

/** In ms: how long it is until only the watch is left. */
export const untilBare = (): number => Math.max(0, bareAt - Date.now());
