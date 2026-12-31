// Prov and the start of an exam have the same stopwatch in the same place
// (WP-258). What stands round it on Prov goes out under the finger, and the
// start, which comes over Prov at the same time, waits for that. So the one
// page takes over from the other with only the watch on it, and nobody sees it.

/** In ms: how long everything round the watch takes to go out. */
export const awayTime = 170;

let bareAt = 0;

/** What stands round the watch goes out from now on. */
export function clearsWatch(): void {
  bareAt = Date.now() + awayTime;
}

/** In ms: how long it is until only the watch is left. */
export const untilBare = (): number => Math.max(0, bareAt - Date.now());
